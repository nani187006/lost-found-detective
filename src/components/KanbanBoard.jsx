import { AlertTriangle, CheckCircle2, Clock, KeyRound, Mail, MapPin, Package, ShieldCheck } from 'lucide-react';
import { formatShortDateTime } from '../utils/formatters';

function KanbanColumnHeader({ dotClass, title, count }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
        <h2 className="text-sm font-semibold text-ink dark:text-cream">{title}</h2>
      </div>
      <span className="rounded-full border border-line bg-white px-2 py-0.5 text-xs text-gray-500 tabular-nums dark:border-slate-700 dark:bg-[#171C2B] dark:text-slate-300">
        {count}
      </span>
    </div>
  );
}

/**
 * Five-column recovery pipeline Kanban board:
 * Reported -> Matching -> Verifying -> Notified -> Recovered.
 */
export function KanbanBoard({
  openLostItems,
  activeMatches,
  openFoundItems,
  approvedClaims,
  recoveredClaims,
  selectedFoundItem,
  threadStateByItem,
  onSelectFoundItem,
}) {
  return (
    <section aria-label="Multi-Agent Recovery Kanban Board">
      <div className="custom-scrollbar flex snap-x gap-4 overflow-x-auto pb-2">
        {/* 1. Reported (Lost) */}
        <div className="w-64 min-w-0 shrink-0 snap-start lg:w-auto lg:flex-1">
          <KanbanColumnHeader dotClass="bg-gray-400" title="Reported" count={openLostItems.length} />
          <div className="space-y-2.5">
            {openLostItems.slice(0, 2).map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-line bg-white p-3.5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-[#171C2B]"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={item.imageUrl}
                    alt={`Lost item: ${item.title}`}
                    className="h-9 w-9 shrink-0 rounded-lg border border-line bg-cream object-cover dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                      {item.title}
                    </h3>
                    <p className="truncate text-xs text-gray-500 dark:text-slate-400">{item.location}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-slate-400">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{formatShortDateTime(item.timestamp)}</span>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* 2. Matching */}
        <div className="w-64 min-w-0 shrink-0 snap-start lg:w-auto lg:flex-1">
          <KanbanColumnHeader dotClass="bg-vermilion" title="Matching" count={activeMatches.length} />
          <div className="space-y-2.5">
            {activeMatches.slice(0, 2).map((match) => (
              <button
                key={match.id}
                type="button"
                onClick={() => onSelectFoundItem(match.foundItem.id)}
                className="w-full rounded-2xl border border-line bg-white p-3.5 text-left shadow-sm transition hover:border-ink/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-800 dark:bg-[#171C2B]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-vermilion/10 text-vermilion">
                      <Package className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                        {match.foundItem.title}
                      </h3>
                      <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                        {match.lostItem.title}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-teal tabular-nums">
                    {match.totalScore}%
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {match.lostItem.location} &rarr; {match.foundItem.location}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Verifying (All Open Found Items — Clickable) */}
        <div className="w-64 min-w-0 shrink-0 snap-start lg:w-auto lg:flex-1">
          <KanbanColumnHeader dotClass="bg-amber-500" title="Verifying" count={openFoundItems.length} />
          <div className="space-y-2.5">
            {openFoundItems.slice(0, 2).map((foundItem) => {
              const isSelected = selectedFoundItem?.id === foundItem.id;
              const answeredCount = threadStateByItem[foundItem.id]?.answers?.length || 0;
              const pctWidth = answeredCount === 0 ? 'w-1/6' : answeredCount === 1 ? 'w-1/2' : 'w-full';
              const topMatch = activeMatches.find((m) => m.foundItem.id === foundItem.id);

              return (
                <button
                  key={foundItem.id}
                  type="button"
                  onClick={() => onSelectFoundItem(foundItem.id)}
                  className={`w-full rounded-2xl bg-white p-3.5 text-left transition focus:outline-none focus:ring-2 focus:ring-ink dark:bg-[#171C2B] ${
                    isSelected
                      ? 'border-2 border-ink shadow-md dark:border-cream'
                      : 'border border-line shadow-sm hover:border-ink/40 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                          isSelected
                            ? 'bg-ink text-cream dark:bg-cream dark:text-ink'
                            : 'bg-cream text-ink dark:bg-slate-800 dark:text-cream'
                        }`}
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                          {foundItem.title}
                        </h3>
                        <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                          {foundItem.location}
                        </p>
                      </div>
                    </div>
                    {topMatch && (
                      <span className="shrink-0 text-xs font-semibold text-teal tabular-nums">
                        {topMatch.totalScore}%
                      </span>
                    )}
                  </div>

                  {isSelected ? (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-gray-500 dark:text-slate-400">Questions</span>
                        <span className="font-medium text-ink dark:text-cream">{answeredCount} of 2</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream dark:bg-slate-800">
                        <div className={`h-full rounded-full bg-amber-500 transition-all ${pctWidth}`} />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-vermilion">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Select to verify</span>
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Notified */}
        <div className="w-64 min-w-0 shrink-0 snap-start lg:w-auto lg:flex-1">
          <KanbanColumnHeader dotClass="bg-sky-600" title="Notified" count={approvedClaims.length} />
          <div className="space-y-2.5">
            {approvedClaims.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-white/70 p-4 text-xs text-gray-500 dark:border-slate-800 dark:bg-[#171C2B]/50 dark:text-slate-400">
                Approved claims with a 6-digit Pickup Code appear here.
              </div>
            ) : (
              approvedClaims.slice(0, 2).map((claim) => (
                <article
                  key={claim.id}
                  className="rounded-2xl border border-line bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cream text-ink dark:bg-slate-800 dark:text-cream">
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                        {claim.itemTitle}
                      </h3>
                      <p className="font-mono text-xs font-bold text-vermilion">
                        Code #{claim.pickupCode}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 truncate text-[11px] text-gray-500 dark:text-slate-400">
                    <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{claim.pickupDesk}</span>
                  </p>
                </article>
              ))
            )}
          </div>
        </div>

        {/* 5. Recovered */}
        <div className="w-64 min-w-0 shrink-0 snap-start lg:w-auto lg:flex-1">
          <KanbanColumnHeader dotClass="bg-teal" title="Recovered" count={recoveredClaims.length} />
          <div className="space-y-2.5">
            {recoveredClaims.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-white/70 p-4 text-xs text-gray-500 dark:border-slate-800 dark:bg-[#171C2B]/50 dark:text-slate-400">
                Handed-over items confirmed at Campus Desk appear here.
              </div>
            ) : (
              recoveredClaims.slice(0, 2).map((claim) => (
                <article
                  key={claim.id}
                  className="rounded-2xl border border-line bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal/10 text-teal">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                        {claim.itemTitle}
                      </h3>
                      <p className="text-xs font-medium text-teal">Claimed by Owner</p>
                    </div>
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-slate-400">
                    <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{formatShortDateTime(claim.collectedAt || claim.approvedAt)}</span>
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
