import { useEffect, useMemo, useState } from 'react';
import { CampusHotspotMap } from './CampusHotspotMap';
import { CampusRegistryPanel } from './CampusRegistryPanel';
import { KanbanBoard } from './KanbanBoard';
import { VerificationThreadPanel } from './VerificationThreadPanel';

/**
 * Match Board dashboard displaying campus KPIs, the 5-stage Kanban recovery pipeline,
 * the interactive Verification Thread & Case Summary split, Campus Item Registry,
 * and clickable Campus Hotspot Map.
 */
export function DashboardTab({
  items,
  matches,
  claims,
  onNavigate,
  onOpenVerifyModal,
  onVerifyFoundItem,
  onVerifyInline,
  onResetDemo,
  theme = 'light',
  globalSearch = '',
  onGlobalSearchChange,
}) {
  const [localSearch, setLocalSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [threadStateByItem, setThreadStateByItem] = useState({});

  const activeMatches = useMemo(() => matches.filter((m) => !m.isDismissed), [matches]);
  const openLostItems = useMemo(
    () => items.filter((i) => i.type === 'Lost' && i.status !== 'Collected'),
    [items]
  );
  const openFoundItems = useMemo(
    () => items.filter((i) => i.type === 'Found' && i.status !== 'Collected'),
    [items]
  );
  const approvedClaims = useMemo(
    () => claims.filter((c) => c.status === 'Approved'),
    [claims]
  );
  const recoveredClaims = useMemo(
    () => claims.filter((c) => c.status === 'Collected'),
    [claims]
  );

  const defaultFoundId = openFoundItems[0]?.id || items.find((i) => i.type === 'Found')?.id || null;
  const [selectedFoundId, setSelectedFoundId] = useState(defaultFoundId);

  useEffect(() => {
    if (!selectedFoundId || !items.some((i) => i.id === selectedFoundId)) {
      setSelectedFoundId(defaultFoundId);
    }
  }, [selectedFoundId, defaultFoundId, items]);

  const selectedFoundItem = useMemo(
    () => items.find((i) => i.id === selectedFoundId) || openFoundItems[0] || items[0],
    [items, selectedFoundId, openFoundItems]
  );

  const selectedMatch = useMemo(() => {
    if (!selectedFoundItem) return null;
    return (
      activeMatches.find((m) => m.foundItem.id === selectedFoundItem.id) || {
        id: `direct__${selectedFoundItem.id}`,
        isDirectClaim: true,
        lostItem: null,
        foundItem: selectedFoundItem,
        totalScore: 100,
        timelineValid: true,
        qualifiesForVerification: true,
        breakdown: { visualScore: 45, locationScore: 25, timelineScore: 15, categoryScore: 15 },
      }
    );
  }, [selectedFoundItem, activeMatches]);

  const selectedClaim = useMemo(() => {
    if (!selectedFoundItem) return null;
    return claims.find((c) => c.foundItemId === selectedFoundItem.id && c.status !== 'Revoked') || null;
  }, [claims, selectedFoundItem]);

  const activeThread = (selectedFoundItem && threadStateByItem[selectedFoundItem.id]) || {
    answers: [],
    outcome: null,
    submitting: false,
  };

  async function handleSendThreadAnswer(answerText, questions) {
    if (!selectedFoundItem || !selectedMatch || selectedClaim || activeThread.submitting) return;
    const itemId = selectedFoundItem.id;
    const nextAnswers = [...activeThread.answers, answerText];

    if (nextAnswers.length < 2) {
      setThreadStateByItem((prev) => ({
        ...prev,
        [itemId]: { answers: nextAnswers, outcome: null, submitting: false },
      }));
      return;
    }

    setThreadStateByItem((prev) => ({
      ...prev,
      [itemId]: { answers: nextAnswers, outcome: null, submitting: true },
    }));

    const res = await onVerifyInline?.({
      match: selectedMatch,
      questions,
      answers: nextAnswers.slice(0, 2),
    });

    setThreadStateByItem((prev) => ({
      ...prev,
      [itemId]: {
        answers: res?.verification?.passed ? nextAnswers.slice(0, 2) : [],
        outcome: res || null,
        submitting: false,
      },
    }));
  }

  const effectiveSearch = (globalSearch || localSearch).trim().toLowerCase();
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (locationFilter !== 'All' && item.location !== locationFilter) return false;
      if (!effectiveSearch) return true;
      const haystack = `${item.title} ${item.description} ${item.brand} ${item.color} ${item.location} ${item.category} ${item.reporterName || ''}`.toLowerCase();
      return haystack.includes(effectiveSearch);
    });
  }, [items, effectiveSearch, typeFilter, categoryFilter, locationFilter]);

  const highConfidenceCount = activeMatches.filter((m) => m.totalScore >= 70 && m.timelineValid).length;

  return (
    <div className="space-y-8">
      {/* Editorial Match Board Header & KPI Strip */}
      <section
        id="page-header"
        aria-label="Match Board Header and Campus Statistics"
        className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-vermilion">
            Campus Life &middot; Match board
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight text-ink dark:text-cream sm:text-5xl">
            Match board
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400 sm:text-base">
            {highConfidenceCount} high-confidence matches today.{' '}
            <span className="font-medium text-ink dark:text-cream">
              {openFoundItems.length} found items ready for ownership verification.
            </span>
          </p>
        </div>

        <dl className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm">
          <div>
            <dt className="text-gray-500 dark:text-slate-400">Open lost reports</dt>
            <dd className="mt-0.5 font-serif text-3xl text-ink tabular-nums dark:text-cream">
              {openLostItems.length}
            </dd>
          </div>
          <div className="hidden h-9 w-px bg-line dark:bg-slate-800 sm:block" />
          <div>
            <dt className="text-gray-500 dark:text-slate-400">AI matches</dt>
            <dd className="mt-0.5 font-serif text-3xl text-teal tabular-nums">
              {activeMatches.length}
            </dd>
          </div>
          <div className="hidden h-9 w-px bg-line dark:bg-slate-800 sm:block" />
          <div>
            <dt className="text-gray-500 dark:text-slate-400">Found ready</dt>
            <dd className="mt-0.5 font-serif text-3xl text-amber-600 tabular-nums dark:text-amber-400">
              {openFoundItems.length}
            </dd>
          </div>
          <div className="hidden h-9 w-px bg-line dark:bg-slate-800 sm:block" />
          <div>
            <dt className="text-gray-500 dark:text-slate-400">Recovered</dt>
            <dd className="mt-0.5 font-serif text-3xl text-ink tabular-nums dark:text-cream">
              {recoveredClaims.length}
            </dd>
          </div>
        </dl>
      </section>

      {/* 5-Stage Multi-Agent Kanban Board */}
      <KanbanBoard
        openLostItems={openLostItems}
        activeMatches={activeMatches}
        openFoundItems={openFoundItems}
        approvedClaims={approvedClaims}
        recoveredClaims={recoveredClaims}
        selectedFoundItem={selectedFoundItem}
        threadStateByItem={threadStateByItem}
        onSelectFoundItem={setSelectedFoundId}
      />

      {/* Interactive 2:1 Verification Thread + Case Summary */}
      <VerificationThreadPanel
        selectedFoundItem={selectedFoundItem}
        selectedMatch={selectedMatch}
        selectedClaim={selectedClaim}
        activeThread={activeThread}
        onSendThreadAnswer={handleSendThreadAnswer}
        onOpenVerifyModal={onOpenVerifyModal}
        onVerifyFoundItem={onVerifyFoundItem}
        onNavigate={onNavigate}
        onResetDemo={onResetDemo}
      />

      {/* Campus Registry (7 cols) + Clickable Hotspot Map (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <CampusRegistryPanel
          filteredItems={filteredItems}
          claims={claims}
          searchValue={globalSearch || localSearch}
          onSearchChange={(val) => {
            setLocalSearch(val);
            onGlobalSearchChange?.(val);
          }}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          locationFilter={locationFilter}
          onLocationFilterChange={setLocationFilter}
          onVerifyFoundItem={onVerifyFoundItem}
        />

        <div className="lg:col-span-5">
          <CampusHotspotMap
            items={items}
            matches={matches}
            selectedLocation={locationFilter}
            onSelectLocation={setLocationFilter}
            theme={theme}
          />
        </div>
      </div>
    </div>
  );
}
