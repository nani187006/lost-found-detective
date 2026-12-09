import { MapPin } from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../data/demoItems';

const CAMPUS_COORDS = {
  'Central Library': { x: 135, y: 74, short: 'Library' },
  'Lecture Hall B': { x: 265, y: 60, short: 'Hall B' },
  'Engineering Block': { x: 425, y: 74, short: 'Block C' },
  'Computer Science Building': { x: 522, y: 146, short: 'CS Bldg' },
  'Science Building': { x: 392, y: 174, short: 'Science' },
  'Student Union Cafeteria': { x: 225, y: 162, short: 'Cafeteria' },
  'Campus Sports Complex': { x: 94, y: 174, short: 'Sports Complex' },
};

export function CampusHotspotMap({
  items,
  matches,
  selectedLocation,
  onSelectLocation,
  theme = 'light',
}) {
  const isDark = theme === 'dark';

  const locationStats = CAMPUS_LOCATIONS.map((loc) => {
    const locItems = items.filter((i) => i.location === loc);
    const lost = locItems.filter((i) => i.type === 'Lost').length;
    const found = locItems.filter((i) => i.type === 'Found').length;
    const highMatch = matches.some(
      (m) =>
        m.totalScore >= 70 &&
        m.timelineValid &&
        !m.isDismissed &&
        (m.lostItem.location === loc || m.foundItem.location === loc)
    );
    return {
      location: loc,
      total: locItems.length,
      lost,
      found,
      highMatch,
      meta: CAMPUS_COORDS[loc] || { x: 300, y: 120, short: loc },
    };
  });

  return (
    <section
      aria-label="Interactive Campus Hotspot Map"
      className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-vermilion" aria-hidden="true" />
          <h2 className="font-serif text-lg text-ink dark:text-cream">Campus Hotspot Map</h2>
        </div>
        {selectedLocation !== 'All' ? (
          <button
            type="button"
            onClick={() => onSelectLocation('All')}
            className="rounded-full border border-line bg-cream px-2.5 py-0.5 text-xs font-medium text-ink hover:bg-vermilion hover:text-white focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
          >
            Reset ({CAMPUS_COORDS[selectedLocation]?.short || selectedLocation})
          </button>
        ) : (
          <span className="text-xs text-gray-500 dark:text-slate-400">Click any pin to filter</span>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-cream p-1.5 dark:border-slate-800 dark:bg-[#111520]">
        <svg
          viewBox="0 0 620 226"
          className="h-auto w-full"
          role="img"
          aria-label="Map of campus buildings showing Lost and Found item hotspots"
        >
          <defs>
            <pattern id="campus-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke={isDark ? '#1E293B' : '#E7E2D8'}
                strokeWidth="0.9"
              />
            </pattern>
          </defs>
          <rect width="620" height="226" rx="10" fill="url(#campus-grid)" />

          <path
            d="M 94 174 L 225 162 L 135 74 L 265 60 L 425 74 L 522 146 L 392 174 L 225 162"
            fill="none"
            stroke={isDark ? '#334155' : '#D4CEC2'}
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          <text
            x="120"
            y="22"
            fill={isDark ? '#64748B' : '#78716C'}
            fontSize="9"
            fontWeight="600"
            letterSpacing="1.2"
          >
            ACADEMIC CORE
          </text>
          <text
            x="415"
            y="22"
            fill={isDark ? '#64748B' : '#78716C'}
            fontSize="9"
            fontWeight="600"
            letterSpacing="1.2"
          >
            STEM QUAD
          </text>

          {locationStats.map((node) => {
            const isSelected = selectedLocation === node.location;
            const strokeColor = isSelected
              ? '#E4572E'
              : node.highMatch
                ? '#0F766E'
                : node.total > 0
                  ? '#1C2230'
                  : '#9CA3AF';

            return (
              <g
                key={node.location}
                onClick={() => onSelectLocation(isSelected ? 'All' : node.location)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${node.location}: ${node.total} items (${node.lost} lost, ${node.found} found)`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLocation(isSelected ? 'All' : node.location);
                  }
                }}
              >
                {node.highMatch && (
                  <circle cx={node.meta.x} cy={node.meta.y} r="18" fill="#0F766E" opacity="0.16" />
                )}
                <circle
                  cx={node.meta.x}
                  cy={node.meta.y}
                  r={isSelected ? 13 : 10.5}
                  fill={isSelected ? '#E4572E' : isDark ? '#171C2B' : '#FFFFFF'}
                  stroke={isDark && !isSelected && !node.highMatch ? '#94A3B8' : strokeColor}
                  strokeWidth={isSelected ? 3 : 2.2}
                />
                <text
                  x={node.meta.x}
                  y={node.meta.y + 3.5}
                  textAnchor="middle"
                  fill={isSelected ? '#FFFFFF' : isDark ? '#F6F4EF' : '#1C2230'}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {node.total}
                </text>
                <rect
                  x={node.meta.x - 48}
                  y={node.meta.y + 14}
                  width="96"
                  height="19"
                  rx="5"
                  fill={isSelected ? '#1C2230' : isDark ? '#1E2536' : '#FFFFFF'}
                  stroke={isSelected ? '#1C2230' : isDark ? '#334155' : '#E7E2D8'}
                  strokeWidth="1"
                />
                <text
                  x={node.meta.x}
                  y={node.meta.y + 27}
                  textAnchor="middle"
                  fill={isSelected ? '#F6F4EF' : isDark ? '#F6F4EF' : '#1C2230'}
                  fontSize="10"
                  fontWeight="600"
                >
                  {node.meta.short}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
          Match Ready
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink dark:bg-slate-400" aria-hidden="true" />
          Active Reports
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-vermilion" aria-hidden="true" />
          Selected
        </span>
      </div>
    </section>
  );
}
