import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { generateVerificationQuestions } from '../agents/ownershipVerifierAgent';
import { formatShortDateTime } from '../utils/formatters';

/**
 * Interactive 2:1 Case Detail Split:
 * Left: Live multi-turn Verification Thread.
 * Right: Selected Case Summary sidebar with 2x2 Match Breakdown and actions.
 */
export function VerificationThreadPanel({
  selectedFoundItem,
  selectedMatch,
  selectedClaim,
  activeThread,
  onSendThreadAnswer,
  onOpenVerifyModal,
  onVerifyFoundItem,
  onNavigate,
  onResetDemo,
}) {
  const [threadInput, setThreadInput] = useState('');

  const questions = useMemo(
    () => (selectedFoundItem ? generateVerificationQuestions(selectedFoundItem) : []),
    [selectedFoundItem]
  );

  if (!selectedFoundItem || !selectedMatch) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const text = threadInput.trim();
    if (!text) return;
    setThreadInput('');
    await onSendThreadAnswer(text, questions);
  }

  return (
    <section
      id="case-detail"
      aria-label="Interactive Case Verification and Summary"
      className="grid grid-cols-1 gap-6 lg:grid-cols-3"
    >
      {/* Left 2 Cols: Interactive Verification Thread */}
      <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-white shadow-sm dark:border-slate-800 dark:bg-[#171C2B] lg:col-span-2">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-serif text-xl text-ink dark:text-cream">Verification thread</h2>
            <p className="truncate text-xs text-gray-500 dark:text-slate-400">
              {selectedFoundItem.title} &middot; {selectedFoundItem.location}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
              selectedClaim
                ? 'bg-teal/10 text-teal'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {selectedClaim
              ? selectedClaim.status === 'Collected'
                ? 'Recovered'
                : `Code #${selectedClaim.pickupCode}`
              : 'Verifying'}
          </span>
        </div>

        <div className="flex-1 space-y-3.5 px-5 py-5 text-sm sm:px-6">
          <div className="flex gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-xs text-cream dark:bg-cream dark:text-ink">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="max-w-xl rounded-2xl rounded-tl-sm bg-cream px-4 py-3 text-ink dark:bg-[#111520] dark:text-cream">
              Hi! Ownership Verifier Agent is ready to check your claim for{' '}
              <strong>{selectedFoundItem.title}</strong> found at{' '}
              <strong>{selectedFoundItem.location}</strong>. Answer 2 quick questions below (or click{' '}
              <em>Verify Ownership</em> on the right).
            </div>
          </div>

          {questions[0] && (
            <div className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-xs text-cream dark:bg-cream dark:text-ink">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="max-w-xl rounded-2xl rounded-tl-sm bg-cream px-4 py-3 text-ink dark:bg-[#111520] dark:text-cream">
                <strong>Question 1:</strong> {questions[0].prompt}
              </div>
            </div>
          )}

          {activeThread.answers[0] && (
            <div className="flex justify-end gap-3">
              <div className="max-w-xl rounded-2xl rounded-tr-sm bg-ink px-4 py-3 text-cream dark:bg-cream dark:text-ink">
                {activeThread.answers[0]}
              </div>
            </div>
          )}

          {activeThread.answers.length >= 1 && questions[1] && (
            <div className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-xs text-cream dark:bg-cream dark:text-ink">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="max-w-xl rounded-2xl rounded-tl-sm bg-cream px-4 py-3 text-ink dark:bg-[#111520] dark:text-cream">
                <strong>Question 2:</strong> {questions[1].prompt}
              </div>
            </div>
          )}

          {activeThread.answers[1] && (
            <div className="flex justify-end gap-3">
              <div className="max-w-xl rounded-2xl rounded-tr-sm bg-ink px-4 py-3 text-cream dark:bg-cream dark:text-ink">
                {activeThread.answers[1]}
              </div>
            </div>
          )}

          {selectedClaim && (
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-teal/10 px-3.5 py-1.5 text-xs font-semibold text-teal">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ownership verified &bull; Present Pickup Code #{selectedClaim.pickupCode} at{' '}
                {selectedClaim.pickupDesk}
              </span>
            </div>
          )}

          {activeThread.outcome?.verification && !activeThread.outcome.verification.passed && (
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-vermilion/10 px-3.5 py-1.5 text-xs font-medium text-vermilion">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {activeThread.outcome.verification.feedback} Try answering Question 1 again below.
              </span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-line px-5 py-4 dark:border-slate-800 sm:px-6"
        >
          <label htmlFor="thread-reply-input" className="sr-only">
            Reply to ownership verification question
          </label>
          <input
            id="thread-reply-input"
            type="text"
            disabled={Boolean(selectedClaim) || activeThread.submitting}
            value={threadInput}
            onChange={(e) => setThreadInput(e.target.value)}
            placeholder={
              selectedClaim
                ? `Pickup Code #${selectedClaim.pickupCode} issued`
                : activeThread.answers.length === 0
                  ? 'Answer Question 1 (hidden sticker, initials, or digits)...'
                  : 'Answer Question 2 (brand, color & campus location)...'
            }
            className="h-10 flex-1 rounded-full border border-line bg-cream px-4 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
          />
          <button
            type="submit"
            disabled={Boolean(selectedClaim) || activeThread.submitting || !threadInput.trim()}
            aria-label="Send verification answer"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-vermilion text-white transition hover:brightness-95 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-vermilion"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Right 1 Col: Case Summary Sidebar */}
      <aside
        aria-label="Selected Case Summary"
        className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] sm:p-6"
      >
        <div className="flex items-center gap-3">
          <img
            src={selectedFoundItem.imageUrl}
            alt={`Selected item: ${selectedFoundItem.title}`}
            className="h-12 w-12 shrink-0 rounded-xl border border-line bg-cream object-cover dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              {selectedFoundItem.category} &bull; {selectedFoundItem.custodyStatus || 'At Desk'}
            </p>
            <h2 className="truncate font-serif text-xl text-ink dark:text-cream">
              {selectedFoundItem.title}
            </h2>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            Match breakdown
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-cream px-3 py-2.5 dark:bg-[#111520]">
              <span className="block text-[11px] text-gray-500 dark:text-slate-400">Visual / Text</span>
              <span className="font-serif text-lg text-ink tabular-nums dark:text-cream">
                {selectedMatch.breakdown?.visualScore ?? 45}/45
              </span>
            </div>
            <div className="rounded-xl bg-cream px-3 py-2.5 dark:bg-[#111520]">
              <span className="block text-[11px] text-gray-500 dark:text-slate-400">Location</span>
              <span className="font-serif text-lg text-ink tabular-nums dark:text-cream">
                {selectedMatch.breakdown?.locationScore ?? 25}/25
              </span>
            </div>
            <div className="rounded-xl bg-cream px-3 py-2.5 dark:bg-[#111520]">
              <span className="block text-[11px] text-gray-500 dark:text-slate-400">Timeline</span>
              <span className="font-serif text-lg text-ink tabular-nums dark:text-cream">
                {selectedMatch.breakdown?.timelineScore ?? 15}/15
              </span>
            </div>
            <div className="rounded-xl bg-cream px-3 py-2.5 dark:bg-[#111520]">
              <span className="block text-[11px] text-gray-500 dark:text-slate-400">Category</span>
              <span className="font-serif text-lg text-ink tabular-nums dark:text-cream">
                {selectedMatch.breakdown?.categoryScore ?? 15}/15
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-gray-500 dark:text-slate-400">Logged by</span>
            <span className="font-medium text-ink dark:text-cream">
              {selectedFoundItem.reporterName || 'Campus Desk'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-gray-500 dark:text-slate-400">Location</span>
            <span className="font-medium text-ink dark:text-cream">{selectedFoundItem.location}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-gray-500 dark:text-slate-400">Found at</span>
            <span className="font-medium text-ink dark:text-cream">
              {formatShortDateTime(selectedFoundItem.timestamp)}
            </span>
          </div>
        </div>

        <div className="mt-auto space-y-2.5">
          {selectedClaim ? (
            <div className="flex h-11 w-full items-center justify-center rounded-xl bg-teal/15 font-mono text-sm font-bold text-teal">
              Pickup Code #{selectedClaim.pickupCode}
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                selectedMatch.isDirectClaim
                  ? onVerifyFoundItem?.(selectedFoundItem)
                  : onOpenVerifyModal?.(selectedMatch)
              }
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-vermilion text-sm font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Verify Ownership</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-xs font-medium text-ink transition hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
            >
              <span>All Matches</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-xs font-medium text-vermilion transition hover:bg-cream focus:outline-none focus:ring-2 focus:ring-vermilion dark:border-slate-700 dark:bg-[#111520]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}
