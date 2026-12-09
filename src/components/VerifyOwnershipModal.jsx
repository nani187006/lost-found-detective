import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck, X } from 'lucide-react';
import { generateVerificationQuestions } from '../agents/ownershipVerifierAgent';

export function VerifyOwnershipModal({ match, onClose, onVerifySubmit, isVerifying }) {
  const questions = useMemo(
    () => (match ? generateVerificationQuestions(match.foundItem) : []),
    [match]
  );

  const [answer1, setAnswer1] = useState('');
  const [answer2, setAnswer2] = useState('');
  const [verificationOutcome, setVerificationOutcome] = useState(null);
  const [showDemoClues, setShowDemoClues] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!match) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    const outcome = await onVerifySubmit({
      match,
      questions,
      answers: [answer1, answer2],
    });
    setVerificationOutcome(outcome);
  }

  const allowDemoHints = Boolean(import.meta.env?.DEV || import.meta.env?.VITE_ENABLE_DEMO_HINTS === 'true');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Verify Ownership for ${match.foundItem.title}`}
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#171C2B]">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-cream dark:bg-cream dark:text-ink">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-ink dark:text-cream">
                Ownership Verifier Agent
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {match.isDirectClaim ? (
                  <strong className="text-teal">Direct Item Claim</strong>
                ) : (
                  <>
                    Match score: <strong className="text-teal">{match.totalScore}%</strong>
                  </>
                )}{' '}
                &bull; Answer 2 hidden-detail questions to unlock your Pickup Code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ownership verification modal"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-cream hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-cream p-3 dark:border-slate-800 dark:bg-[#111520]">
          <img
            src={match.foundItem.imageUrl}
            alt={`Found item under review: ${match.foundItem.title}`}
            className="h-14 w-16 shrink-0 rounded-lg border border-line object-cover dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink dark:text-cream">{match.foundItem.title}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Found at {match.foundItem.location} &bull; Category: {match.foundItem.category}
            </p>
          </div>
        </div>

        {match.foundItem.isDemo && allowDemoHints && (
          <div className="mt-3 rounded-xl border border-line bg-cream p-3 dark:border-slate-800 dark:bg-[#111520]">
            <button
              type="button"
              onClick={() => setShowDemoClues((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-vermilion focus:outline-none"
            >
              <span>Demo Tester: Reveal Hidden Intake Clues</span>
              {showDemoClues ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            {showDemoClues && (
              <div className="mt-2 space-y-1 border-t border-line pt-2 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                <p>
                  <strong className="text-ink dark:text-cream">Hidden Detail:</strong>{' '}
                  {match.foundItem.hiddenDetail}
                </p>
                <p>
                  <strong className="text-ink dark:text-cream">Brand / Color / Location:</strong>{' '}
                  {match.foundItem.brand}, {match.foundItem.color}, {match.foundItem.location}
                </p>
              </div>
            )}
          </div>
        )}

        {verificationOutcome?.verification?.passed && verificationOutcome?.recovery ? (
          <div className="mt-5 space-y-4">
            <div
              role="status"
              className="rounded-xl border border-teal/30 bg-teal/10 p-4 text-ink dark:text-cream"
            >
              <div className="flex items-center gap-2 text-base font-bold text-teal">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>Ownership Verified! Claim Approved</span>
              </div>
              <p className="mt-1 text-sm opacity-90">{verificationOutcome.verification.feedback}</p>
              <div className="mt-4 rounded-xl border border-line bg-white p-4 text-center dark:border-slate-700 dark:bg-[#111520]">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  6-Digit Campus Pickup Code
                </span>
                <p className="mt-1 font-mono text-3xl font-extrabold tracking-widest text-vermilion">
                  {verificationOutcome.recovery.claim.pickupCode}
                </p>
                <p className="mt-2 text-xs text-ink dark:text-cream">
                  Go to: <strong>{verificationOutcome.recovery.claim.pickupDesk}</strong>
                </p>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-400">
                  Tell the desk representative your 6-digit code to verify and collect your item.
                  {match.foundItem.custodyStatus === 'Pending Drop-Off'
                    ? ' (Status: Finder is dropping this item off at the desk.)'
                    : ' (Status: Checked in at Campus Desk and ready for pickup.)'}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-white hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-teal"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {verificationOutcome?.verification && !verificationOutcome.verification.passed && (
              <div
                role="alert"
                className="rounded-xl border border-vermilion/30 bg-vermilion/10 p-3.5 text-xs text-vermilion"
              >
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Verification Failed ({verificationOutcome.verification.confidence}% match)</span>
                </div>
                <p className="mt-1">{verificationOutcome.verification.feedback}</p>
              </div>
            )}

            <div>
              <label htmlFor="verify-q1" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                1. {questions[0]?.prompt}
              </label>
              <input
                id="verify-q1"
                type="text"
                required
                value={answer1}
                onChange={(e) => setAnswer1(e.target.value)}
                placeholder={questions[0]?.placeholder}
                className="w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
              />
            </div>

            <div>
              <label htmlFor="verify-q2" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                2. {questions[1]?.prompt}
              </label>
              <input
                id="verify-q2"
                type="text"
                required
                value={answer2}
                onChange={(e) => setAnswer2(e.target.value)}
                placeholder={questions[1]?.placeholder}
                className="w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:text-cream dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifying}
                className="inline-flex items-center gap-2 rounded-full bg-vermilion px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-vermilion"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <span>Submit Answers</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
