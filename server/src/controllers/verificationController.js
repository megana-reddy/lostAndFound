import asyncHandler from '../utils/asyncHandler.js';
import * as verificationService from '../services/verificationService.js';

/**
 * POST /api/v1/verification/:matchId/challenge
 * Initiates a blind ownership verification challenge (Lost item owner only).
 */
export const createChallenge = asyncHandler(async (req, res) => {
  const challenge = await verificationService.initiateChallenge(
    req.params.matchId,
    req.user.uid
  );

  res.status(201).json({
    status: 'success',
    challenge,
  });
});

/**
 * GET /api/v1/verification/:matchId
 * Fetches verification challenge state projected strictly by participant role.
 */
export const getChallenge = asyncHandler(async (req, res) => {
  const result = await verificationService.getChallengeForUser(
    req.params.matchId,
    req.user.uid
  );

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

/**
 * POST /api/v1/verification/:matchId/submit
 * Submits claimant answers for AI/fallback verification evaluation.
 */
export const submitAnswers = asyncHandler(async (req, res) => {
  const challenge = await verificationService.submitChallengeAnswers({
    matchId: req.params.matchId,
    answers: req.body?.answers,
    requesterUid: req.user.uid,
  });

  res.status(200).json({
    status: 'success',
    challenge,
  });
});

/**
 * POST /api/v1/verification/:matchId/confirm
 * Allows Lost item owner to confirm or reject ownership after evaluation.
 */
export const confirmDecision = asyncHandler(async (req, res) => {
  const challenge = await verificationService.confirmChallengeDecision({
    matchId: req.params.matchId,
    decision: req.body?.decision,
    note: req.body?.note,
    requesterUid: req.user.uid,
  });

  res.status(200).json({
    status: 'success',
    challenge,
  });
});
