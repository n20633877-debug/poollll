import { Moon, Sun } from 'lucide-react';
import { WORKSPACE_TABS } from '../data/navigation';
import type { AppView } from '../types/breathewise';

interface AppFooterProps {
  theme: 'light' | 'dark';
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
}

/**
 * Quiet application footer with data provenance disclaimer and navigation links.
 */
export function AppFooter({ theme, onNavigate, onToggleTheme }: AppFooterProps) {
  return (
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
            onClick={() => onNavigate('landing')}
            className="hover:text-[#123D32] dark:hover:text-white"
          >
            Overview
          </button>
          {WORKSPACE_TABS.map((tab) => (
            <button
              key={tab.view}
              type="button"
              onClick={() => onNavigate(tab.view)}
              className="hover:text-[#123D32] dark:hover:text-white"
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-[#123D32] dark:hover:text-white"
          >
            {theme === 'light' ? (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{theme === 'light' ? 'Dark Theme' : 'Light Theme'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
