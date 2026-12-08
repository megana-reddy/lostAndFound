import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import { useAuth } from '../context/AuthContext';
import { fetchMatchById } from '../services/matchService';
import {
  confirmVerificationDecision,
  fetchVerificationChallenge,
  initiateVerificationChallenge,
  submitVerificationAnswers,
} from '../services/verificationService';

const STATUS_BADGE_MAP = {
  awaiting_answers: {
    label: 'Awaiting Answers',
    classes: 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40',
  },
  pending_owner_confirmation: {
    label: 'Pending Owner Confirmation',
    classes: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40',
  },
  needs_review: {
    label: 'Needs Review (Retry Available)',
    classes: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40',
  },
  locked: {
    label: 'Locked (Max Attempts Reached)',
    classes: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40',
  },
  owner_approved: {
    label: 'Ownership Confirmed by Owner',
    classes: 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40',
  },
  owner_rejected: {
    label: 'Claim Rejected by Owner',
    classes: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40',
  },
};

export default function VerificationPage() {
  const { matchId } = useParams();
  const { user, getIdToken } = useAuth();

  const [match, setMatch] = useState(null);
  const [challengeState, setChallengeState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [initiating, setInitiating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deciding, setDeciding] = useState(false);

  const [answersById, setAnswersById] = useState({});
  const [ownerNote, setOwnerNote] = useState('');

  const loadVerificationData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const token = await getIdToken();
      if (!token) {
        return;
      }
      const [matchResp, challengeResp] = await Promise.all([
        fetchMatchById(matchId, token),
        fetchVerificationChallenge(matchId, token),
      ]);
      setMatch(matchResp.match);
      setChallengeState(challengeResp);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to load verification workspace.');
    } finally {
      setLoading(false);
    }
  }, [matchId, getIdToken]);

  useEffect(() => {
    loadVerificationData();
  }, [loadVerificationData]);

  async function handleInitiateChallenge() {
    setInitiating(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const token = await getIdToken();
      const response = await initiateVerificationChallenge(matchId, token);
      setChallengeState({
        exists: true,
        viewerRole: response.challenge?.viewerRole || 'owner',
        challenge: response.challenge,
      });
      setSuccessMessage('Blind verification challenge generated and saved.');
    } catch (error) {
      setErrorMessage(error.message || 'Failed to initiate verification challenge.');
    } finally {
      setInitiating(false);
    }
  }

  async function handleSubmitAnswers(event) {
    event.preventDefault();
    const challenge = challengeState?.challenge;
    if (!challenge) {
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const token = await getIdToken();
      const payload = challenge.questions.map((q) => ({
        questionId: q.questionId,
        response: answersById[q.questionId] || '',
      }));
      const response = await submitVerificationAnswers(matchId, payload, token);
      setChallengeState((prev) => ({
        ...prev,
        exists: true,
        challenge: response.challenge,
      }));
      setSuccessMessage(
        'Your answers were evaluated. Verification awaits explicit Lost item owner confirmation.'
      );
    } catch (error) {
      setErrorMessage(error.message || 'Failed to submit verification answers.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOwnerDecision(decision) {
    setDeciding(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const token = await getIdToken();
      const response = await confirmVerificationDecision(matchId, decision, ownerNote, token);
      setChallengeState((prev) => ({
        ...prev,
        exists: true,
        challenge: response.challenge,
      }));
      setSuccessMessage(
        decision === 'approve'
          ? 'Ownership confirmed! Both records are updated.'
          : 'Ownership claim rejected.'
      );
    } catch (error) {
      setErrorMessage(error.message || 'Failed to record owner decision.');
    } finally {
      setDeciding(false);
    }
  }

  const isOwner = Boolean(user && match && user.uid === match.lostUserUid);
  const isClaimant = Boolean(user && match && user.uid === match.foundUserUid);
  const challenge = challengeState?.challenge || null;
  const badge = STATUS_BADGE_MAP[challenge?.status] || STATUS_BADGE_MAP.awaiting_answers;
  const latestSubmission =
    challenge?.submissions?.[challenge.submissions.length - 1] || null;
  const canClaimantSubmit =
    isClaimant &&
    challenge &&
    ['awaiting_answers', 'needs_review'].includes(challenge.status) &&
    (challenge.attemptsUsed || 0) < (challenge.maxAttempts || 3);

  return (
    <article className="space-y-8">
      <nav aria-label="Breadcrumb">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Detective Dashboard
        </Link>
      </nav>

      <PageHeader
        eyebrow="Blind Ownership Verification"
        title="Match Verification Room"
        subtitle="Verify ownership privately using AI-generated questions from the original Lost item report before confirming recovery."
      />

      {loading && (
        <StatusNotice title="Loading verification room...">
          Checking match permissions and challenge status in Cloud Firestore.
        </StatusNotice>
      )}

      {!loading && errorMessage && (
        <StatusNotice variant="error" title="Verification Error">
          {errorMessage}
        </StatusNotice>
      )}

      {!loading && successMessage && (
        <StatusNotice variant="success" title="Update Saved">
          {successMessage}
        </StatusNotice>
      )}

      {!loading && match && (
        <>
          <section
            aria-labelledby="matched-pair-heading"
            className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 md:grid-cols-2"
          >
            <header className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h2 id="matched-pair-heading" className="text-base font-semibold text-white">
                Matched Pair ({Math.round(match.scores?.composite ?? 0)}% Match)
              </h2>
              <small className="text-xs text-slate-400">
                Your Role:{' '}
                <strong className="text-sky-300">
                  {isOwner && isClaimant
                    ? 'Lost Owner & Found Reporter'
                    : isOwner
                      ? 'Lost Item Owner'
                      : 'Found Item Reporter (Claimant)'}
                </strong>
              </small>
            </header>

            <article className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <strong className="text-xs uppercase tracking-wider text-rose-300">Lost Item</strong>
              <h3 className="text-base font-semibold text-white">{match.lostItem?.title}</h3>
              <p className="text-sm text-slate-300">{match.lostItem?.description}</p>
            </article>

            <article className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <strong className="text-xs uppercase tracking-wider text-emerald-300">
                Found Item
              </strong>
              <h3 className="text-base font-semibold text-white">{match.foundItem?.title}</h3>
              <p className="text-sm text-slate-300">{match.foundItem?.description}</p>
            </article>
          </section>

          {!challenge && isOwner && (
            <section
              aria-labelledby="initiate-heading"
              className="space-y-4 rounded-2xl border border-sky-500/30 bg-sky-950/25 p-6"
            >
              <h2 id="initiate-heading" className="flex items-center gap-2 text-lg font-semibold text-white">
                <ShieldCheck className="h-5 w-5 text-sky-400" aria-hidden="true" />
                Initiate Ownership Verification Challenge
              </h2>
              <p className="text-sm text-slate-300">
                Generate 3–5 blind verification questions from your Lost item report. Expected
                answers are stored privately and are never sent to the Found item reporter.
              </p>
              <button
                type="button"
                onClick={handleInitiateChallenge}
                disabled={initiating}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {initiating ? 'Generating Questions...' : 'Initiate Verification Challenge'}
              </button>
            </section>
          )}

          {!challenge && !isOwner && isClaimant && (
            <StatusNotice title="Waiting for Lost Item Owner">
              The Lost item owner has not initiated an ownership verification challenge for this
              match yet. You will be notified once questions are ready.
            </StatusNotice>
          )}

          {challenge && (
            <>
              <section
                aria-labelledby="verification-status-heading"
                className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
              >
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <h2
                    id="verification-status-heading"
                    className="flex items-center gap-2 text-lg font-semibold text-white"
                  >
                    <Lock className="h-5 w-5 text-sky-400" aria-hidden="true" />
                    Verification Status &amp; Score
                  </h2>
                  <strong className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.classes}`}>
                    {badge.label}
                  </strong>
                </header>

                <dl className="grid gap-4 sm:grid-cols-3">
                  <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <dt className="text-xs uppercase tracking-wider text-slate-400">
                      AI Confidence Score
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-white">
                      {challenge.confidenceScore !== null && challenge.confidenceScore !== undefined
                        ? `${challenge.confidenceScore}%`
                        : 'Pending'}
                    </dd>
                  </section>
                  <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <dt className="text-xs uppercase tracking-wider text-slate-400">
                      Attempts Used
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-white">
                      {challenge.attemptsUsed} / {challenge.maxAttempts}
                    </dd>
                  </section>
                  <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <dt className="text-xs uppercase tracking-wider text-slate-400">
                      Owner Confirmation
                    </dt>
                    <dd className="mt-1 text-lg font-semibold capitalize text-white">
                      {challenge.ownerDecision}
                    </dd>
                  </section>
                </dl>

                {latestSubmission && (
                  <aside
                    aria-label="Latest evaluation feedback"
                    className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm"
                  >
                    <strong className="block font-semibold text-sky-300">
                      Latest Evaluation (Attempt #{latestSubmission.attemptNumber})
                    </strong>
                    <p className="text-slate-200">{latestSubmission.summaryReasoning}</p>

                    {Array.isArray(latestSubmission.perQuestionResults) && (
                      <ul className="space-y-2 border-t border-slate-800 pt-3">
                        {latestSubmission.perQuestionResults.map((item, idx) => (
                          <li key={item.questionId} className="text-xs text-slate-300">
                            <strong className="text-white">
                              Q{idx + 1} ({item.score}%):
                            </strong>{' '}
                            {item.feedback}
                          </li>
                        ))}
                      </ul>
                    )}
                  </aside>
                )}
              </section>

              {isOwner && (
                <section
                  aria-labelledby="owner-review-heading"
                  className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
                >
                  <h2
                    id="owner-review-heading"
                    className="flex items-center gap-2 text-lg font-semibold text-white"
                  >
                    <Eye className="h-5 w-5 text-sky-400" aria-hidden="true" />
                    Owner Private View &amp; Confirmation
                  </h2>

                  <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
                    <summary className="cursor-pointer font-medium text-sky-300">
                      View private questions &amp; expected answers (Owner Only)
                    </summary>
                    <ol className="mt-3 space-y-3">
                      {challenge.questions.map((q, idx) => (
                        <li
                          key={q.questionId}
                          className="space-y-1 rounded-lg border border-slate-800 p-3"
                        >
                          <p className="font-medium text-white">
                            {idx + 1}. {q.prompt}
                          </p>
                          <p className="text-xs text-emerald-300">
                            Expected Answer: {q.expectedAnswer}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </details>

                  {latestSubmission && (
                    <section aria-label="Submitted claimant responses" className="space-y-2">
                      <h3 className="text-sm font-semibold text-white">
                        Claimant&apos;s Submitted Answers
                      </h3>
                      <ul className="space-y-2">
                        {challenge.questions.map((q, idx) => {
                          const submitted = latestSubmission.answers?.find(
                            (a) => a.questionId === q.questionId
                          );
                          return (
                            <li
                              key={q.questionId}
                              className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm"
                            >
                              <p className="text-xs text-slate-400">
                                Q{idx + 1}: {q.prompt}
                              </p>
                              <p className="mt-1 text-white">
                                {submitted?.response || 'No response'}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}

                  {challenge.ownerDecision === 'pending' && (
                    <form
                      onSubmit={(e) => e.preventDefault()}
                      className="space-y-4 border-t border-slate-800 pt-4"
                    >
                      <p className="space-y-1.5">
                        <label
                          htmlFor="owner-decision-note"
                          className="block text-sm font-medium text-slate-300"
                        >
                          Owner Review Note (Optional)
                        </label>
                        <input
                          id="owner-decision-note"
                          type="text"
                          maxLength={400}
                          value={ownerNote}
                          onChange={(e) => setOwnerNote(e.target.value)}
                          placeholder="Optional note regarding your decision"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                        />
                      </p>

                      <nav aria-label="Owner confirmation controls" className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleOwnerDecision('approve')}
                          disabled={deciding || (challenge.attemptsUsed || 0) === 0}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {deciding ? 'Saving...' : 'Confirm Ownership'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOwnerDecision('reject')}
                          disabled={deciding}
                          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Reject Claim
                        </button>
                      </nav>
                      {(challenge.attemptsUsed || 0) === 0 && (
                        <small className="block text-xs text-slate-400">
                          Ownership approval unlocks once the claimant submits answers.
                        </small>
                      )}
                    </form>
                  )}
                </section>
              )}

              {canClaimantSubmit && (
                <section
                  aria-labelledby="claimant-form-heading"
                  className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
                >
                  <h2 id="claimant-form-heading" className="text-lg font-semibold text-white">
                    Submit Verification Answers
                  </h2>
                  <p className="text-sm text-slate-300">
                    Answer the Detective&apos;s private questions based on the item you found.
                  </p>

                  <form onSubmit={handleSubmitAnswers} className="space-y-5">
                    <fieldset className="space-y-4">
                      <legend className="sr-only">Verification Questions</legend>
                      {challenge.questions.map((q, idx) => (
                        <p key={q.questionId} className="space-y-1.5">
                          <label
                            htmlFor={`answer-${q.questionId}`}
                            className="block text-sm font-medium text-white"
                          >
                            {idx + 1}. {q.prompt}
                          </label>
                          <textarea
                            id={`answer-${q.questionId}`}
                            rows={2}
                            required
                            minLength={2}
                            maxLength={1000}
                            value={answersById[q.questionId] || ''}
                            onChange={(e) =>
                              setAnswersById((prev) => ({
                                ...prev,
                                [q.questionId]: e.target.value,
                              }))
                            }
                            placeholder="Enter specific details from the item you found"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                          />
                        </p>
                      ))}
                    </fieldset>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {submitting ? 'Evaluating Answers...' : 'Submit Verification Answers'}
                    </button>
                  </form>
                </section>
              )}

              {isClaimant && !canClaimantSubmit && challenge.status === 'locked' && (
                <StatusNotice variant="error" title="Verification Locked">
                  Maximum verification attempts ({challenge.maxAttempts}) have been used. Further
                  submissions are blocked.
                </StatusNotice>
              )}

              {isClaimant &&
                !canClaimantSubmit &&
                challenge.status === 'pending_owner_confirmation' && (
                  <StatusNotice title="Awaiting Lost Item Owner Confirmation">
                    <ShieldAlert className="mr-1 inline h-4 w-4" aria-hidden="true" />
                    Your responses are evaluated. Final approval requires explicit confirmation from
                    the Lost item owner.
                  </StatusNotice>
                )}
            </>
          )}
        </>
      )}
    </article>
  );
}
