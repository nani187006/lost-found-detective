import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { formatShortDateTime } from '../utils/formatters';
import { MatchCard } from './MatchCard';

/**
 * AI Matches & Direct Claims view allowing students to filter candidate pairs,
 * inspect item photos in a lightbox modal, or claim any open Found item directly.
 */
export function MatchesTab({
  items = [],
  claims = [],
  matches,
  onOpenVerifyModal,
  onVerifyFoundItem,
  onDismissMatch,
  onRestoreDismissed,
}) {
  const [filterMode, setFilterMode] = useState('all');
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    if (!lightboxImage) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setLightboxImage(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const activeMatches = matches.filter((m) => !m.isDismissed);
  const dismissedCount = matches.filter((m) => m.isDismissed).length;
  const highCount = activeMatches.filter((m) => m.totalScore >= 70 && m.timelineValid).length;
  const openFoundItems = items.filter((i) => i.type === 'Found' && i.status !== 'Collected');

  const visibleMatches =
    filterMode === 'eligible'
      ? activeMatches.filter((m) => m.totalScore >= 70 && m.timelineValid)
      : filterMode === 'dismissed'
        ? matches.filter((m) => m.isDismissed)
        : activeMatches;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-vermilion">
            Detective Matching Agent
          </p>
          <h1 className="mt-1 font-serif text-3xl text-ink dark:text-cream">
            AI Matches &amp; Direct Claims
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-line bg-cream p-1 dark:border-slate-800 dark:bg-[#111520]">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ink ${
              filterMode === 'all'
                ? 'bg-ink text-cream dark:bg-cream dark:text-ink'
                : 'text-slate-600 hover:text-ink dark:text-slate-300'
            }`}
          >
            Active ({activeMatches.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('eligible')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ink ${
              filterMode === 'eligible'
                ? 'bg-teal text-white'
                : 'text-slate-600 hover:text-ink dark:text-slate-300'
            }`}
          >
            &ge; 70% Ready ({highCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('direct')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ink ${
              filterMode === 'direct'
                ? 'bg-vermilion text-white'
                : 'text-slate-600 hover:text-ink dark:text-slate-300'
            }`}
          >
            All Found Items ({openFoundItems.length})
          </button>
          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={() => setFilterMode('dismissed')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ink ${
                filterMode === 'dismissed'
                  ? 'bg-ink text-cream dark:bg-cream dark:text-ink'
                  : 'text-gray-500 hover:text-ink dark:text-slate-400'
              }`}
            >
              Dismissed ({dismissedCount})
            </button>
          )}
        </div>
      </div>

      {filterMode === 'direct' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {openFoundItems.map((foundItem) => {
            const activeClaim = claims.find(
              (c) => c.foundItemId === foundItem.id && c.status !== 'Revoked'
            );
            return (
              <article
                key={foundItem.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-teal/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                      Found &middot; {foundItem.category}
                    </span>
                    <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-ink dark:bg-[#111520] dark:text-cream">
                      {foundItem.custodyStatus === 'At Desk' ? 'At Desk' : 'Pending Drop-Off'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <img
                      src={foundItem.imageUrl}
                      alt={`Found item: ${foundItem.title}`}
                      className="h-14 w-16 shrink-0 rounded-xl border border-line bg-cream object-cover dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-lg text-ink dark:text-cream">
                        {foundItem.title}
                      </h2>
                      <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                        {foundItem.location} &middot; {formatShortDateTime(foundItem.timestamp)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {foundItem.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 dark:border-slate-800">
                  <span className="text-xs text-gray-500 dark:text-slate-400">
                    {foundItem.color} &bull; {foundItem.brand}
                  </span>
                  {activeClaim ? (
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-mono text-xs font-bold text-teal">
                      #{activeClaim.pickupCode}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onVerifyFoundItem?.(foundItem)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-vermilion px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Verify Ownership</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : visibleMatches.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-[#171C2B]">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            No matching candidate pairs found for this filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {visibleMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onOpenVerifyModal={onOpenVerifyModal}
              onDismissMatch={onDismissMatch}
              onRestoreDismissed={onRestoreDismissed}
              onInspectImage={setLightboxImage}
            />
          ))}
        </div>
      )}

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Image preview: ${lightboxImage.title}`}
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-line bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-[#171C2B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="truncate font-serif text-lg text-ink dark:text-cream">
                {lightboxImage.title}
              </h2>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview modal"
                className="rounded-full p-1.5 text-gray-500 hover:bg-cream hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[65vh] w-full rounded-xl border border-line bg-cream object-contain dark:border-slate-800 dark:bg-[#111520]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
