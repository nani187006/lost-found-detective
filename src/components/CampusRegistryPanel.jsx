import { Clock, MapPin, Search, ShieldCheck } from 'lucide-react';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../data/demoItems';
import { formatShortDateTime } from '../utils/formatters';

/**
 * Searchable and filterable Campus Item Registry with direct Verify triggers
 * on every open Found item.
 */
export function CampusRegistryPanel({
  filteredItems,
  claims,
  searchValue,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  locationFilter,
  onLocationFilterChange,
  onVerifyFoundItem,
}) {
  return (
    <section
      aria-label="Campus Item Registry"
      className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] sm:p-6 lg:col-span-7"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 dark:border-slate-800">
        <div>
          <h2 className="font-serif text-xl text-ink dark:text-cream">
            Campus Item Registry ({filteredItems.length})
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Browse all items and verify ownership directly on any Found report
          </p>
        </div>
      </div>

      <div className="mb-4 space-y-2.5">
        <div>
          <label htmlFor="registry-search" className="sr-only">
            Search campus items by keyword, brand, or color
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="registry-search"
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, brand, color..."
              className="h-10 w-full rounded-full border border-line bg-cream pl-9 pr-4 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-full border border-line bg-cream p-1 dark:border-slate-800 dark:bg-[#111520]"
            role="group"
            aria-label="Filter by report type"
          >
            {['All', 'Lost', 'Found'].map((typeOpt) => (
              <button
                key={typeOpt}
                type="button"
                onClick={() => onTypeFilterChange(typeOpt)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ink ${
                  typeFilter === typeOpt
                    ? 'bg-ink text-cream dark:bg-cream dark:text-ink'
                    : 'text-gray-600 hover:text-ink dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {typeOpt}
              </button>
            ))}
          </div>

          <div className="min-w-[130px] flex-1">
            <label htmlFor="registry-category-filter" className="sr-only">
              Filter by item category
            </label>
            <select
              id="registry-category-filter"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="h-9 w-full rounded-full border border-line bg-cream px-3 text-xs text-ink focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
            >
              <option value="All">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[130px] flex-1">
            <label htmlFor="registry-location-filter" className="sr-only">
              Filter by campus location
            </label>
            <select
              id="registry-location-filter"
              value={locationFilter}
              onChange={(e) => onLocationFilterChange(e.target.value)}
              className="h-9 w-full rounded-full border border-line bg-cream px-3 text-xs text-ink focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
            >
              <option value="All">All Locations</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <p className="py-8 text-center text-xs text-gray-500 dark:text-slate-400">
          No items match your current filters.
        </p>
      ) : (
        <div className="custom-scrollbar max-h-[300px] divide-y divide-line overflow-y-auto pr-1 dark:divide-slate-800">
          {filteredItems.map((item) => {
            const claimed = claims.find(
              (c) =>
                (c.lostItemId === item.id || c.foundItemId === item.id) &&
                c.status !== 'Revoked'
            );
            return (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1 sm:flex-nowrap"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={`${item.type} item: ${item.title}`}
                    className="h-11 w-14 shrink-0 rounded-xl border border-line bg-cream object-cover dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.type === 'Lost'
                            ? 'bg-vermilion/10 text-vermilion'
                            : 'bg-teal/10 text-teal'
                        }`}
                      >
                        {item.type}
                      </span>
                      <h3 className="truncate text-sm font-semibold text-ink dark:text-cream">
                        {item.title}
                      </h3>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-gray-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {formatShortDateTime(item.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.status === 'Collected' ? (
                    <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">
                      Claimed
                    </span>
                  ) : claimed ? (
                    <span className="rounded-full bg-amber-500/15 px-3 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                      #{claimed.pickupCode}
                    </span>
                  ) : item.type === 'Found' && typeof onVerifyFoundItem === 'function' ? (
                    <button
                      type="button"
                      aria-label={`Verify ownership of ${item.title}`}
                      onClick={() => onVerifyFoundItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-vermilion hover:bg-vermilion hover:text-white focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream dark:hover:bg-vermilion"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Verify</span>
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
