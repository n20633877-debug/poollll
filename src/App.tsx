import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarClock,
  Compass,
  Home,
  Leaf,
  MapPin,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ToastContainer, type ToastItem } from './components/Toast';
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

const DEFAULT_PROFILE: HouseholdProfile = {
  householdSize: 3,
  hasChildren: true,
  hasOlderAdults: false,
  respiratorySensitivity: 'standard',
  workStart: '09:00',
  workEnd: '17:30',
  schoolStart: '08:15',
  schoolEnd: '15:15',
  exercisePreference: 'outdoor_morning',
  transportMode: 'public_transit',
  commuteMinutes: 35,
  customNotes: '',
};

const TOP_NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'dashboard', label: 'Air Quality' },
  { view: 'assistant', label: 'AI Advisor' },
  { view: 'routine', label: 'Daily Routine' },
  { view: 'indoor', label: 'Indoor Air' },
  { view: 'impact', label: 'Impact' },
];

const WORKSPACE_TABS: Array<{
  view: AppView;
  label: string;
  icon: typeof Activity;
}> = [
  { view: 'dashboard', label: 'Air Quality', icon: Activity },
  { view: 'assistant', label: 'AI Advisor', icon: Bot },
  { view: 'routine', label: 'Daily Routine', icon: CalendarClock },
  { view: 'indoor', label: 'Indoor Air', icon: Home },
  { view: 'impact', label: 'Impact Tracker', icon: Leaf },
  { view: 'community', label: 'Community', icon: Compass },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(
    'breathewise_theme_v1',
    'light'
  );
  const [profile, setProfile] = useLocalStorage<HouseholdProfile>(
    'breathewise_profile_v1',
    DEFAULT_PROFILE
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

  const currentAqi = airQuality?.current.usAqi ?? null;
  const category = getAqiCategory(currentAqi);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF7] text-[#18231F] dark:bg-[#0D1412] dark:text-[#EDF3F0]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#DCE6E0] dark:border-[#20302A] bg-[#F8FAF7]/95 dark:bg-[#0D1412]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="font-display text-xl font-bold tracking-tight text-[#123D32] dark:text-[#EDF3F0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A] rounded"
          >
            BreatheWise
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5C54] dark:text-[#A9BCB3]"
          >
            {TOP_NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigate(item.view)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-[#123D32] dark:text-white border-[#16A36A]'
                      : 'border-transparent hover:text-[#18231F] dark:hover:text-white hover:border-[#C2D4CA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(activeView === 'dashboard' ? 'assistant' : 'dashboard')
              }
              className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A]"
            >
              {activeView === 'dashboard' ? 'Ask AI Advisor' : 'Check Air Quality'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] text-[#18231F] dark:text-[#EDF3F0]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#DCE6E0] dark:border-[#20302A] bg-white dark:bg-[#15201C] px-4 py-3 space-y-1"
          >
            <button
              type="button"
              onClick={() => navigate('landing')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeView === 'landing'
                  ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-white'
                  : 'text-[#354840] dark:text-[#C8D7CF]'
              }`}
            >
              Overview
            </button>
            {WORKSPACE_TABS.map((tab) => (
              <button
                key={tab.view}
                type="button"
                onClick={() => navigate(tab.view)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 ${
                  activeView === tab.view
                    ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-white'
                    : 'text-[#354840] dark:text-[#C8D7CF]'
                }`}
              >
                <tab.icon className="w-4 h-4 text-[#16A36A]" />
                <span>{tab.label}</span>
              </button>
            ))}
            <div className="pt-2 border-t border-[#E6EEE9] dark:border-[#22322C]">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-[#354840] dark:text-[#C8D7CF]"
              >
                {theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
                <span>
                  {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                </span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Workspace Utility & Module Sub-Bar (shown across all workspace views) */}
      {activeView !== 'landing' && (
        <div className="border-b border-[#E2ECE6] dark:border-[#20302A] bg-white dark:bg-[#111A17]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.view;
                return (
                  <button
                    key={tab.view}
                    type="button"
                    onClick={() => navigate(tab.view)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-[#8CE0B4]'
                        : 'text-[#4A5C54] dark:text-[#9CB0A6] hover:bg-[#F3F7F4] dark:hover:bg-[#182520]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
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
                <MapPin className="w-3.5 h-3.5 text-[#16A36A]" />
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
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Page Content */}
      <main className="flex-1">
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
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE6E0] dark:border-[#20302A] bg-white dark:bg-[#111A17] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="font-display font-bold text-lg text-[#123D32] dark:text-[#EDF3F0]">
              BreatheWise
            </div>
            <p className="text-xs text-[#5E7068] dark:text-[#91A49B] leading-relaxed">
              Environmental data retrieved from Open-Meteo Air Quality &amp;
              Geocoding APIs. Guidance is precautionary and informational only, not a
              substitute for medical advice or official municipal air alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#4A5C54] dark:text-[#A9BCB3]">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="hover:text-[#123D32] dark:hover:text-white"
            >
              Overview
            </button>
            {WORKSPACE_TABS.map((tab) => (
              <button
                key={tab.view}
                type="button"
                onClick={() => navigate(tab.view)}
                className="hover:text-[#123D32] dark:hover:text-white"
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#123D32] dark:hover:text-white"
            >
              {theme === 'light' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
              <span>{theme === 'light' ? 'Dark Theme' : 'Light Theme'}</span>
            </button>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
