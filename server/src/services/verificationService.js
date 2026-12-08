import { FieldValue } from '../config/firebaseAdmin.js';
import firestoreService, { COLLECTIONS } from './firestoreService.js';
import {
  evaluateVerificationAnswers,
  generateVerificationQuestions,
} from './aiService.js';
import { createAndSendNotification } from './notificationService.js';
import AppError from '../utils/AppError.js';
import { serializeItem, toIsoString } from '../utils/itemMapper.js';

const DEFAULT_MAX_ATTEMPTS = 3;
const AI_PASS_THRESHOLD = 70;

function serializeChallengeForUser(doc, requesterUid) {
  if (!doc) {
    return null;
  }

  const isOwner = doc.ownerUid === requesterUid;
  const questions = Array.isArray(doc.questions)
    ? doc.questions.map((q) => ({
        questionId: q.questionId,
        prompt: q.prompt,
        ...(isOwner ? { expectedAnswer: q.expectedAnswer } : {}),
      }))
    : [];

  return {
    id: doc.id,
    matchRequestId: doc.matchRequestId,
    lostItemId: doc.lostItemId,
    foundItemId: doc.foundItemId,
    ownerUid: doc.ownerUid,
    claimantUid: doc.claimantUid,
    viewerRole: isOwner ? 'owner' : 'claimant',
    status: doc.status || 'awaiting_answers',
    ownerDecision: doc.ownerDecision || 'pending',
    ownerNote: doc.ownerNote || '',
    attemptsUsed: doc.attemptsUsed || 0,
    maxAttempts: doc.maxAttempts || DEFAULT_MAX_ATTEMPTS,
    confidenceScore: doc.confidenceScore ?? null,
    aiProvider: doc.aiProvider || 'deterministic-fallback',
    questions,
    submissions: Array.isArray(doc.submissions) ? doc.submissions : [],
    decidedAt: toIsoString(doc.decidedAt),
    createdAt: toIsoString(doc.createdAt),
    updatedAt: toIsoString(doc.updatedAt),
  };
}

function normalizeAnswersPayload(questions, rawAnswers) {
  if (!Array.isArray(rawAnswers) || rawAnswers.length === 0) {
    throw new AppError('Answers must be provided as a non-empty array.', 400);
  }

  const submittedById = new Map();
  for (const entry of rawAnswers) {
    const qId = String(entry?.questionId || '').trim();
    const response = String(entry?.response || '').trim();
    if (qId) {
      submittedById.set(qId, response);
    }
  }

  const normalized = [];
  for (const q of questions) {
    const response = submittedById.get(q.questionId) || '';
    if (response.length < 2 || response.length > 1000) {
      throw new AppError(
        `Each verification answer must be between 2 and 1000 characters (missing/invalid for ${q.questionId}).`,
        400
      );
    }
    normalized.push({ questionId: q.questionId, response });
  }

  return normalized;
}

function areAnswersIdentical(prevAnswers = [], nextAnswers = []) {
  if (prevAnswers.length !== nextAnswers.length) {
    return false;
  }
  const prevMap = new Map(
    prevAnswers.map((a) => [a.questionId, String(a.response || '').trim().toLowerCase()])
  );
  return nextAnswers.every(
    (a) => prevMap.get(a.questionId) === String(a.response || '').trim().toLowerCase()
  );
}

/**
 * Initiates a blind ownership verification challenge for a match.
 * Strictly restricted to the Lost item owner (`match.lostUserUid`).
 */
export async function initiateChallenge(matchId, requesterUid) {
  if (!matchId || typeof matchId !== 'string') {
    throw new AppError('Valid matchId is required.', 400);
  }

  const match = await firestoreService.getDocumentById(COLLECTIONS.MATCH_REQUESTS, matchId);
  if (!match) {
    throw new AppError('Match record not found.', 404);
  }

  if (match.lostUserUid !== requesterUid) {
    throw new AppError(
      'Only the Lost item owner can initiate an ownership verification challenge.',
      403
    );
  }

  const existing = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  if (existing) {
    return serializeChallengeForUser(existing, requesterUid);
  }

  const rawLostItem = await firestoreService.getDocumentById(
    COLLECTIONS.LOST_ITEMS,
    match.lostItemId
  );
  const lostItem = rawLostItem
    ? serializeItem(rawLostItem, 'lost')
    : match.lostItemSnapshot;

  if (!lostItem) {
    throw new AppError('Original Lost item report could not be found.', 404);
  }

  const foundItem = match.foundItemSnapshot || null;
  const generated = await generateVerificationQuestions(lostItem, foundItem);

  const challengeRecord = {
    matchRequestId: matchId,
    lostItemId: match.lostItemId,
    foundItemId: match.foundItemId,
    ownerUid: match.lostUserUid,
    claimantUid: match.foundUserUid,
    questions: generated.questions,
    submissions: [],
    attemptsUsed: 0,
    maxAttempts: DEFAULT_MAX_ATTEMPTS,
    confidenceScore: null,
    status: 'awaiting_answers',
    ownerDecision: 'pending',
    ownerNote: '',
    aiProvider: generated.usedGemini ? 'gemini' : 'deterministic-fallback',
    decidedAt: null,
  };

  await firestoreService.createDocument(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    challengeRecord,
    matchId
  );

  await firestoreService.updateDocument(COLLECTIONS.MATCH_REQUESTS, matchId, {
    status: 'verification_pending',
    verificationStatus: 'awaiting_answers',
  });

  try {
    await createAndSendNotification({
      recipientUid: match.foundUserUid,
      type: 'verification_required',
      title: 'Ownership Verification Requested',
      message: `The owner of "${lostItem.title}" opened an ownership verification challenge. Open the Verification Room to answer the questions.`,
      relatedItemId: match.foundItemId,
      relatedMatchId: matchId,
    });
  } catch (error) {
    console.warn('[Verification] Non-blocking notification error:', error.message);
  }

  const persisted = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  return serializeChallengeForUser(persisted || { id: matchId, ...challengeRecord }, requesterUid);
}

/**
 * Fetches challenge details projected strictly by user role.
 * Claimants NEVER receive `expectedAnswer` fields; unrelated users receive 403.
 */
export async function getChallengeForUser(matchId, requesterUid) {
  if (!matchId || typeof matchId !== 'string') {
    throw new AppError('Valid matchId is required.', 400);
  }

  const match = await firestoreService.getDocumentById(COLLECTIONS.MATCH_REQUESTS, matchId);
  if (!match) {
    throw new AppError('Match record not found.', 404);
  }

  const isOwner = match.lostUserUid === requesterUid;
  const isClaimant = match.foundUserUid === requesterUid;
  if (!isOwner && !isClaimant) {
    throw new AppError('You do not have permission to access this verification challenge.', 403);
  }

  const challenge = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );

  if (!challenge) {
    return {
      exists: false,
      viewerRole: isOwner ? 'owner' : 'claimant',
      challenge: null,
    };
  }

  return {
    exists: true,
    viewerRole: isOwner ? 'owner' : 'claimant',
    challenge: serializeChallengeForUser(challenge, requesterUid),
  };
}

/**
 * Evaluates claimant answers using Gemini or fallback scoring.
 * Never auto-approves ownership; requires explicit Lost item owner confirmation.
 * Restricts repeated submissions to prevent brute-force bypasses.
 */
export async function submitChallengeAnswers({ matchId, answers, requesterUid }) {
  if (!matchId || typeof matchId !== 'string') {
    throw new AppError('Valid matchId is required.', 400);
  }

  const challenge = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  if (!challenge) {
    throw new AppError('Verification challenge has not been initiated yet.', 404);
  }

  if (challenge.claimantUid !== requesterUid) {
    throw new AppError(
      'Only the matched Found item reporter can submit verification answers.',
      403
    );
  }

  if (
    challenge.status === 'owner_approved' ||
    challenge.status === 'owner_rejected' ||
    challenge.status === 'pending_owner_confirmation'
  ) {
    throw new AppError(
      'Verification answers have already been submitted and are awaiting or finalized by the owner.',
      409
    );
  }

  const attemptsUsed = challenge.attemptsUsed || 0;
  const maxAttempts = challenge.maxAttempts || DEFAULT_MAX_ATTEMPTS;

  if (challenge.status === 'locked' || attemptsUsed >= maxAttempts) {
    throw new AppError(
      'Maximum verification attempts reached. Further submissions are locked.',
      403
    );
  }

  const normalizedAnswers = normalizeAnswersPayload(challenge.questions || [], answers);
  const previousSubmissions = Array.isArray(challenge.submissions) ? challenge.submissions : [];
  const lastSubmission = previousSubmissions[previousSubmissions.length - 1];

  if (lastSubmission && areAnswersIdentical(lastSubmission.answers, normalizedAnswers)) {
    throw new AppError(
      'Duplicate answers detected. Please refine your responses before resubmitting.',
      400
    );
  }

  const evaluation = await evaluateVerificationAnswers({
    questions: challenge.questions || [],
    answers: normalizedAnswers,
  });

  const nextAttemptsUsed = attemptsUsed + 1;
  let nextStatus = 'needs_review';
  if (evaluation.confidenceScore >= AI_PASS_THRESHOLD) {
    // High AI confidence still requires explicit Lost item owner confirmation
    nextStatus = 'pending_owner_confirmation';
  } else if (nextAttemptsUsed >= maxAttempts) {
    nextStatus = 'locked';
  }

  const submissionEntry = {
    attemptNumber: nextAttemptsUsed,
    answers: normalizedAnswers,
    confidenceScore: evaluation.confidenceScore,
    summaryReasoning: evaluation.summaryReasoning,
    perQuestionResults: evaluation.perQuestionResults,
    usedGemini: evaluation.usedGemini,
    submittedAt: new Date().toISOString(),
  };

  const updatedSubmissions = [...previousSubmissions, submissionEntry];

  await firestoreService.updateDocument(COLLECTIONS.VERIFICATION_CHALLENGES, matchId, {
    submissions: updatedSubmissions,
    attemptsUsed: nextAttemptsUsed,
    confidenceScore: evaluation.confidenceScore,
    status: nextStatus,
  });

  await firestoreService.updateDocument(COLLECTIONS.MATCH_REQUESTS, matchId, {
    status: 'verification_pending',
    verificationStatus: nextStatus,
    verificationConfidence: evaluation.confidenceScore,
  });

  try {
    await createAndSendNotification({
      recipientUid: challenge.ownerUid,
      type: 'verification_submitted',
      title: 'Verification Answers Submitted',
      message: `Verification answers were submitted (AI confidence: ${evaluation.confidenceScore}%). Review and confirm or reject ownership in the Verification Room.`,
      relatedItemId: challenge.lostItemId,
      relatedMatchId: matchId,
    });

    await createAndSendNotification({
      recipientUid: challenge.claimantUid,
      type: 'verification_result',
      title: 'Verification Results Ready',
      message: `Your verification responses were evaluated (Confidence: ${evaluation.confidenceScore}%). Current status: ${nextStatus.replace(/_/g, ' ')}.`,
      relatedItemId: challenge.foundItemId,
      relatedMatchId: matchId,
    });
  } catch (error) {
    console.warn('[Verification] Non-blocking notification error:', error.message);
  }

  const updated = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  return serializeChallengeForUser(updated, requesterUid);
}

/**
 * Allows ONLY the Lost item owner to confirm or reject ownership after review.
 */
export async function confirmChallengeDecision({ matchId, decision, note = '', requesterUid }) {
  if (!matchId || typeof matchId !== 'string') {
    throw new AppError('Valid matchId is required.', 400);
  }

  const normalizedDecision = String(decision || '').trim().toLowerCase();
  if (!['approve', 'reject'].includes(normalizedDecision)) {
    throw new AppError('Decision must be either "approve" or "reject".', 400);
  }

  const challenge = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  if (!challenge) {
    throw new AppError('Verification challenge not found.', 404);
  }

  if (challenge.ownerUid !== requesterUid) {
    throw new AppError('Only the Lost item owner can confirm or reject ownership.', 403);
  }

  if (normalizedDecision === 'approve' && (challenge.attemptsUsed || 0) === 0) {
    throw new AppError(
      'Cannot approve ownership before the claimant has submitted verification answers.',
      400
    );
  }

  const nextStatus = normalizedDecision === 'approve' ? 'owner_approved' : 'owner_rejected';
  const nextMatchStatus = normalizedDecision === 'approve' ? 'verified' : 'rejected';
  const sanitizedNote = String(note || '').trim().slice(0, 400);

  await firestoreService.updateDocument(COLLECTIONS.VERIFICATION_CHALLENGES, matchId, {
    ownerDecision: normalizedDecision === 'approve' ? 'approved' : 'rejected',
    status: nextStatus,
    ownerNote: sanitizedNote,
    decidedAt: FieldValue.serverTimestamp(),
  });

  await firestoreService.updateDocument(COLLECTIONS.MATCH_REQUESTS, matchId, {
    status: nextMatchStatus,
    verificationStatus: nextStatus,
  });

  try {
    await createAndSendNotification({
      recipientUid: challenge.claimantUid,
      type: normalizedDecision === 'approve' ? 'verification_approved' : 'verification_rejected',
      title:
        normalizedDecision === 'approve'
          ? 'Ownership Confirmed by Owner'
          : 'Ownership Claim Rejected',
      message:
        normalizedDecision === 'approve'
          ? 'The Lost item owner confirmed your verification answers! You can review the confirmed match status in the Verification Room.'
          : 'The Lost item owner rejected this verification claim.',
      relatedItemId: challenge.foundItemId,
      relatedMatchId: matchId,
    });
  } catch (error) {
    console.warn('[Verification] Non-blocking notification error:', error.message);
  }

  const updated = await firestoreService.getDocumentById(
    COLLECTIONS.VERIFICATION_CHALLENGES,
    matchId
  );
  return serializeChallengeForUser(updated, requesterUid);
}
