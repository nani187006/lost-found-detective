import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { CampusDeskTab } from './components/CampusDeskTab';
import { DashboardTab } from './components/DashboardTab';
import { DeskLoginModal } from './components/DeskLoginModal';
import { MatchesTab } from './components/MatchesTab';
import { Navbar } from './components/Navbar';
import { ReportTab } from './components/ReportTab';
import { VerifyOwnershipModal } from './components/VerifyOwnershipModal';
import { useDetectiveApp } from './hooks/useDetectiveApp';
import { isUsingEnvKey } from './utils/apiKey';
import { applyThemeClass, loadThemePreference, saveThemePreference } from './utils/theme';

export function App() {
  const {
    activeTab,
    setActiveTab,
    items,
    claims,
    logs,
    matches,
    highMatchCount,
    deskPendingCount,
    apiKey,
    deskSession,
    firebaseEnabled,
    isAnalyzingReport,
    isVerifyingClaim,
    notificationAlert,
    setNotificationAlert,
    handleSaveApiKey,
    handleReportSubmit,
    handleVerifyOwnership,
    handleDismissMatch,
    handleRestoreDismissed,
    handleDeskLoginSuccess,
    handleDeskLogout,
    handleVerifyPickupCode,
    handleMarkReceivedAtDesk,
    handleRevokeClaim,
    handleResetDemo,
  } = useDetectiveApp();

  const [theme, setTheme] = useState(() => loadThemePreference());
  const [globalSearch, setGlobalSearch] = useState('');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isDeskLoginOpen, setIsDeskLoginOpen] = useState(false);
  const [selectedMatchForVerify, setSelectedMatchForVerify] = useState(null);

  useEffect(() => {
    applyThemeClass(theme);
    saveThemePreference(theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function openDirectVerifyModal(foundItem) {
    setSelectedMatchForVerify({
      id: `direct__${foundItem.id}`,
      isDirectClaim: true,
      lostItem: null,
      foundItem,
      totalScore: 100,
      timelineValid: true,
      qualifiesForVerification: true,
    });
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-cream text-ink transition-colors duration-200 dark:bg-[#111520] dark:text-cream">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-vermilion focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasApiKey={Boolean(apiKey)}
        usingEnvKey={isUsingEnvKey()}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        highMatchCount={highMatchCount}
        deskSession={deskSession}
        deskPendingCount={deskPendingCount}
        onOpenDeskLogin={() => setIsDeskLoginOpen(true)}
        firebaseLive={firebaseEnabled}
        theme={theme}
        onToggleTheme={toggleTheme}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 space-y-8 px-4 py-8 sm:px-8"
      >
        {notificationAlert && (
          <div
            role="alert"
            className={`flex items-start justify-between gap-4 rounded-2xl border p-4 shadow-sm ${
              notificationAlert.tone === 'emerald'
                ? 'border-teal/30 bg-teal/10 text-ink dark:border-teal/40 dark:bg-teal/15 dark:text-cream'
                : 'border-vermilion/30 bg-vermilion/10 text-ink dark:border-vermilion/40 dark:bg-vermilion/15 dark:text-cream'
            }`}
          >
            <div className="flex items-start gap-3">
              <BellRing
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  notificationAlert.tone === 'emerald' ? 'text-teal' : 'text-vermilion'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold">{notificationAlert.title}</h2>
                <p className="mt-0.5 text-sm opacity-90">{notificationAlert.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotificationAlert(null)}
              aria-label="Dismiss notification alert"
              className="rounded-full p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ink dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardTab
            items={items}
            matches={matches}
            claims={claims}
            onNavigate={setActiveTab}
            onOpenVerifyModal={(match) => setSelectedMatchForVerify(match)}
            onVerifyFoundItem={openDirectVerifyModal}
            onVerifyInline={handleVerifyOwnership}
            onResetDemo={handleResetDemo}
            theme={theme}
            globalSearch={globalSearch}
            onGlobalSearchChange={setGlobalSearch}
          />
        )}

        {activeTab === 'report' && (
          <ReportTab
            onSubmitReport={handleReportSubmit}
            isAnalyzing={isAnalyzingReport}
            hasApiKey={Boolean(apiKey)}
          />
        )}

        {activeTab === 'matches' && (
          <MatchesTab
            items={items}
            claims={claims}
            matches={matches}
            onOpenVerifyModal={(match) => setSelectedMatchForVerify(match)}
            onVerifyFoundItem={openDirectVerifyModal}
            onDismissMatch={handleDismissMatch}
            onRestoreDismissed={handleRestoreDismissed}
          />
        )}

        {activeTab === 'desk' && deskSession && (
          <CampusDeskTab
            deskSession={deskSession}
            items={items}
            claims={claims}
            logs={logs}
            onVerifyPickupCode={handleVerifyPickupCode}
            onMarkReceivedAtDesk={handleMarkReceivedAtDesk}
            onRevokeClaim={handleRevokeClaim}
            onDeskLogout={handleDeskLogout}
          />
        )}
      </main>

      <footer className="border-t border-line bg-white py-4 text-center text-xs text-gray-500 dark:border-slate-800 dark:bg-[#171C2B] dark:text-slate-400">
        Lost &amp; Found Detective &bull; Multi-Agent Campus Recovery &bull; Built with React, Vite &amp; Tailwind CSS
      </footer>

      <VerifyOwnershipModal
        key={selectedMatchForVerify?.id || 'closed'}
        match={selectedMatchForVerify}
        onClose={() => setSelectedMatchForVerify(null)}
        onVerifySubmit={handleVerifyOwnership}
        isVerifying={isVerifyingClaim}
      />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        onSaveKey={handleSaveApiKey}
      />

      <DeskLoginModal
        isOpen={isDeskLoginOpen}
        onClose={() => setIsDeskLoginOpen(false)}
        onLoginSuccess={handleDeskLoginSuccess}
      />
    </div>
  );
}

export default App;
