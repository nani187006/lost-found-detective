import {
  AlertCircle,
  CheckCircle2,
  Clock,
  EyeOff,
  MapPin,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { formatShortDateTime } from '../utils/formatters';

/**
 * Single AI Match comparison card displaying Lost vs Found items,
 * weighted confidence breakdown, shared clues, and ownership verification CTA.
 */
export function MatchCard({
  match,
  onOpenVerifyModal,
  onDismissMatch,
  onRestoreDismissed,
  onInspectImage,
}) {
  const { lostItem, foundItem, totalScore, breakdown, timelineValid, claim, sharedTokens, isDismissed } = match;
  const barColor =
    totalScore >= 80 ? 'bg-teal' : totalScore >= 70 ? 'bg-amber-500' : 'bg-gray-400';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-[#171C2B]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal tabular-nums">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {totalScore}% Match
            </span>

            {!timelineValid && (
              <span className="inline-flex items-center gap-1 rounded-full bg-vermilion/10 px-2.5 py-0.5 text-[11px] font-semibold text-vermilion">
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                Timeline Conflict (Found &lt; Lost)
              </span>
            )}

            {claim && claim.status !== 'Revoked' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {claim.status === 'Collected'
                  ? `Claimed • #${claim.pickupCode}`
                  : `Approved • #${claim.pickupCode}`}
              </span>
            )}
          </div>

          {!claim && !isDismissed && (
            <button
              type="button"
              onClick={() => onDismissMatch(match.id)}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-medium text-gray-500 transition hover:text-vermilion focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-slate-300"
            >
              <EyeOff className="h-3 w-3" aria-hidden="true" />
              <span>Not My Item</span>
            </button>
          )}

          {isDismissed && (
            <button
              type="button"
              onClick={() => onRestoreDismissed(match.id)}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Restore</span>
            </button>
          )}
        </div>

        <div className="mt-3">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-cream dark:bg-[#111520]"
            role="progressbar"
            aria-valuenow={totalScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Match confidence ${totalScore}%`}
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${totalScore}%` }}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-cream p-3 dark:bg-[#111520]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-vermilion">
              <span>Lost</span>
              <span>{lostItem.category}</span>
            </div>
            <div className="mt-2 flex gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onInspectImage({
                    src: lostItem.imageUrl,
                    alt: `Full-size Lost item photo: ${lostItem.title}`,
                    title: `Lost: ${lostItem.title}`,
                  })
                }
                aria-label={`Inspect larger photo of Lost item: ${lostItem.title}`}
                className="group relative shrink-0 overflow-hidden rounded-lg border border-line focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700"
              >
                <img
                  src={lostItem.imageUrl}
                  alt={`Lost item: ${lostItem.title}`}
                  className="h-12 w-14 object-cover transition group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/40 opacity-0 transition group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-ink dark:text-cream">
                  {lostItem.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500 dark:text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{lostItem.location}</span>
                </p>
                <p className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-slate-400">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {formatShortDateTime(lostItem.timestamp)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-cream p-3 dark:bg-[#111520]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-teal">
              <span>Found</span>
              <span>{foundItem.category}</span>
            </div>
            <div className="mt-2 flex gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onInspectImage({
                    src: foundItem.imageUrl,
                    alt: `Full-size Found item photo: ${foundItem.title}`,
                    title: `Found: ${foundItem.title}`,
                  })
                }
                aria-label={`Inspect larger photo of Found item: ${foundItem.title}`}
                className="group relative shrink-0 overflow-hidden rounded-lg border border-line focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700"
              >
                <img
                  src={foundItem.imageUrl}
                  alt={`Found item: ${foundItem.title}`}
                  className="h-12 w-14 object-cover transition group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/40 opacity-0 transition group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-ink dark:text-cream">
                  {foundItem.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500 dark:text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{foundItem.location}</span>
                </p>
                <p className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-slate-400">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {formatShortDateTime(foundItem.timestamp)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {Array.isArray(sharedTokens) && sharedTokens.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400">
              Shared clues:
            </span>
            {sharedTokens.slice(0, 6).map((token) => (
              <span
                key={token}
                className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-medium text-ink dark:bg-[#111520] dark:text-cream"
              >
                {token}
              </span>
            ))}
          </div>
        )}

        <p className="mt-2.5 text-[11px] text-gray-500 tabular-nums dark:text-slate-400">
          Visual/Text {breakdown.visualScore}/45 &middot; Location {breakdown.locationScore}/25 &middot;{' '}
          <span className={timelineValid ? 'text-teal' : 'text-vermilion'}>
            Timeline {breakdown.timelineScore}/15
          </span>{' '}
          &middot; Category {breakdown.categoryScore}/15
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 dark:border-slate-800">
        <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          {foundItem.color} &bull; {foundItem.brand}
        </span>

        {claim && claim.status !== 'Revoked' ? (
          <div className="rounded-full bg-teal/10 px-3 py-1.5 text-xs font-semibold text-teal">
            {claim.status === 'Collected' ? 'Collected: ' : 'Pickup Code: '}
            <span className="font-mono font-bold">{claim.pickupCode}</span>
          </div>
        ) : match.qualifiesForVerification && !isDismissed ? (
          <button
            type="button"
            onClick={() => onOpenVerifyModal(match)}
            className="inline-flex items-center gap-1.5 rounded-full bg-vermilion px-4 py-2 text-xs font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Verify Ownership</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-gray-500">
            {isDismissed ? 'Dismissed by user' : 'Blocked: Found time < Lost time'}
          </span>
        )}
      </div>
    </article>
  );
}
