import {
  Building2,
  KeyRound,
  Moon,
  Plus,
  Search,
  SearchCheck,
  Sun,
} from 'lucide-react';

export function Navbar({
  activeTab,
  onTabChange,
  hasApiKey,
  usingEnvKey,
  onOpenApiKeyModal,
  highMatchCount,
  deskSession,
  deskPendingCount,
  onOpenDeskLogin,
  firebaseLive,
  theme,
  onToggleTheme,
  globalSearch = '',
  onGlobalSearchChange,
}) {
  const tabs = [
    { id: 'dashboard', label: 'Board', ariaLabel: 'Dashboard' },
    { id: 'matches', label: 'AI Matches', ariaLabel: 'AI Matches', badge: highMatchCount },
    ...(deskSession
      ? [{ id: 'desk', label: 'Campus Desk', ariaLabel: 'Campus Desk', badge: deskPendingCount }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white transition-colors dark:border-slate-800 dark:bg-[#171C2B]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-8 lg:h-16 lg:flex-nowrap lg:gap-6 lg:py-0">
        {/* Left: UX Pilot Brand Wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          className="flex shrink-0 items-center gap-2.5 rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-ink"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-cream dark:bg-cream dark:text-ink">
            <SearchCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="hidden font-serif text-lg leading-none text-ink dark:text-cream sm:inline">
            Lost &amp; Found <span className="italic text-vermilion">Detective</span>
          </span>
        </button>

        {/* Center-Left: Editorial Nav Tabs */}
        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full items-center gap-1 border-t border-line/60 pt-2 dark:border-slate-800 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-label={tab.ariaLabel}
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition lg:flex-none lg:py-2 sm:text-sm focus:outline-none focus:ring-2 focus:ring-ink ${
                  isActive
                    ? 'bg-ink text-cream dark:bg-cream dark:text-ink'
                    : 'text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                      isActive
                        ? 'bg-vermilion text-white'
                        : 'bg-vermilion/15 text-vermilion dark:bg-vermilion/25'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Utilities */}
        <div className="order-2 flex items-center gap-2 sm:gap-2.5 lg:order-3 lg:ml-auto">
          <div className="relative hidden lg:block">
            <label htmlFor="header-global-search" className="sr-only">
              Search cases, owners, places
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="header-global-search"
              type="search"
              value={globalSearch}
              onChange={(e) => {
                onGlobalSearchChange?.(e.target.value);
                if (activeTab !== 'dashboard') onTabChange('dashboard');
              }}
              placeholder="Search cases, owners, places"
              className="h-9 w-40 rounded-full border border-line bg-cream pl-8 pr-3 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream xl:w-48"
            />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#1E2536] dark:text-cream dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-label="Set Gemini API Key"
            onClick={onOpenApiKeyModal}
            title={
              hasApiKey
                ? usingEnvKey
                  ? 'Gemini Live (VITE_GEMINI_API_KEY)'
                  : 'Gemini Live (Custom Key)'
                : 'Smart Offline AI Mode — Click to configure Gemini key'
            }
            className="relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 text-xs font-medium text-ink transition hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#1E2536] dark:text-cream"
          >
            <KeyRound className="h-3.5 w-3.5 text-vermilion" aria-hidden="true" />
            <span className="hidden xl:inline">{hasApiKey ? 'Gemini Live' : 'API Key'}</span>
            <span
              className={`h-2 w-2 rounded-full ${hasApiKey ? 'bg-teal' : 'bg-amber-500'}`}
              aria-hidden="true"
            />
            {firebaseLive && <span className="hidden text-[10px] text-teal xl:inline">&bull; Sync</span>}
          </button>

          {!deskSession ? (
            <button
              type="button"
              aria-label="Campus Desk Login"
              onClick={onOpenDeskLogin}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 text-xs font-medium text-ink transition hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#1E2536] dark:text-cream"
            >
              <Building2 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              <span className="hidden md:inline">Desk Login</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onTabChange('desk')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-teal/40 bg-teal/10 px-3 text-xs font-semibold text-teal transition hover:bg-teal/20 focus:outline-none focus:ring-2 focus:ring-teal"
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Desk Active</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Report Lost/Found"
            onClick={() => onTabChange('report')}
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-vermilion px-3.5 text-xs font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Report item</span>
          </button>
        </div>
      </div>
    </header>
  );
}
