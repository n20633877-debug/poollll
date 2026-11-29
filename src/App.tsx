import { useCallback, useEffect, useState } from 'react';
import { MapPin, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppFooter } from './components/AppFooter';
import { AppHeader } from './components/AppHeader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, type ToastItem } from './components/Toast';
import { DEFAULT_HOUSEHOLD_PROFILE, WORKSPACE_TABS } from './data/navigation';
import { useAirQuality } from './hooks/useAirQuality';
import { useLocalStorage } from './hooks/useLocalStorage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AirQualityDashboard } from './pages/AirQualityDashboard';
import { CommunityPage } from './pages/CommunityPage';
import { DailyRoutinePage } from './pages/DailyRoutinePage';
import { ImpactTrackerPage } from './pages/ImpactTrackerPage';
import { IndoorAirPage } from './pages/IndoorAirPage';
import { LandingPage } from './pages/LandingPage';
import { getAqiCategory } from './utils/aqi';
import type { AppView, HouseholdProfile } from './types/breathewise';

/**
 * Root BreatheWise application orchestrating view routing, theme state, and shared telemetry.
 */
export default function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(
    'breathewise_theme_v1',
    'light'
  );
  const [profile, setProfile] = useLocalStorage<HouseholdProfile>(
    'breathewise_profile_v1',
    DEFAULT_HOUSEHOLD_PROFILE
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const notify = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const {
    location,
    airQuality,
    loading,
    error,
    detectingGeo,
    selectLocation,
    refresh,
    detectCurrentLocation,
  } = useAirQuality(notify);

  const navigate = useCallback((view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, [setTheme]);

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen((open) => !open);
  }, []);

  const resetToLanding = useCallback(() => {
    navigate('landing');
  }, [navigate]);

  const currentAqi = airQuality?.current.usAqi ?? null;
  const category = getAqiCategory(currentAqi);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF7] text-[#18231F] dark:bg-[#0D1412] dark:text-[#EDF3F0]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#123D32] focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <AppHeader
        activeView={activeView}
        mobileMenuOpen={mobileMenuOpen}
        theme={theme}
        onNavigate={navigate}
        onToggleMobileMenu={toggleMobileMenu}
        onToggleTheme={toggleTheme}
      />

      {activeView !== 'landing' && (
        <div className="border-b border-[#E2ECE6] dark:border-[#20302A] bg-white dark:bg-[#111A17]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Workspace modules"
              className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0"
            >
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.view;
                return (
                  <button
                    key={tab.view}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => navigate(tab.view)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-[#8CE0B4]'
                        : 'text-[#4A5C54] dark:text-[#9CB0A6] hover:bg-[#F3F7F4] dark:hover:bg-[#182520]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="text-xs text-[#354840] dark:text-[#C8D7CF] hover:text-[#16A36A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>{location.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-semibold">
                  {currentAqi !== null
                    ? `${Math.round(currentAqi)} ${category.shortLabel}`
                    : 'Loading'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
                }
                className="p-2 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#EEF4F0] dark:hover:bg-[#1C2A24] text-[#354840] dark:text-[#C8D7CF] transition-colors"
              >
                {theme === 'light' ? (
                  <Moon aria-hidden="true" className="w-4 h-4" />
                ) : (
                  <Sun aria-hidden="true" className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <ErrorBoundary onReset={resetToLanding}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'landing' && (
                <LandingPage
                  location={location}
                  airQuality={airQuality}
                  loading={loading}
                  onSelectLocation={selectLocation}
                  onRefresh={refresh}
                  onNavigate={navigate}
                />
              )}

              {activeView === 'dashboard' && (
                <AirQualityDashboard
                  location={location}
                  airQuality={airQuality}
                  loading={loading}
                  error={error}
                  detectingGeo={detectingGeo}
                  onSelectLocation={selectLocation}
                  onDetectLocation={detectCurrentLocation}
                  onRefresh={refresh}
                  onNavigate={navigate}
                />
              )}

              {activeView === 'assistant' && (
                <AiAssistantPage
                  location={location}
                  airQuality={airQuality}
                  profile={profile}
                  onUpdateProfile={setProfile}
                  onNotify={notify}
                />
              )}

              {activeView === 'routine' && (
                <DailyRoutinePage
                  location={location}
                  airQuality={airQuality}
                  profile={profile}
                  onUpdateProfile={setProfile}
                  onNotify={notify}
                />
              )}

              {activeView === 'indoor' && (
                <IndoorAirPage
                  location={location}
                  airQuality={airQuality}
                  onNotify={notify}
                />
              )}

              {activeView === 'impact' && <ImpactTrackerPage onNotify={notify} />}

              {activeView === 'community' && (
                <CommunityPage location={location} onNotify={notify} />
              )}
            </motion.div>
          </AnimatePresence>
        </ErrorBoundary>
      </main>

      <AppFooter theme={theme} onNavigate={navigate} onToggleTheme={toggleTheme} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
