import { Menu, Moon, Sun, X } from 'lucide-react';
import { TOP_NAV_ITEMS, WORKSPACE_TABS } from '../data/navigation';
import type { AppView } from '../types/breathewise';

interface AppHeaderProps {
  activeView: AppView;
  mobileMenuOpen: boolean;
  theme: 'light' | 'dark';
  onNavigate: (view: AppView) => void;
  onToggleMobileMenu: () => void;
  onToggleTheme: () => void;
}

/**
 * Top 3-zone application navigation bar with responsive mobile drawer.
 */
export function AppHeader({
  activeView,
  mobileMenuOpen,
  theme,
  onNavigate,
  onToggleMobileMenu,
  onToggleTheme,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE6E0] dark:border-[#20302A] bg-[#F8FAF7]/95 dark:bg-[#0D1412]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-xl font-bold tracking-tight text-[#123D32] dark:text-[#EDF3F0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A] rounded"
        >
          BreatheWise
        </button>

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
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.view)}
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

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              onNavigate(activeView === 'dashboard' ? 'assistant' : 'dashboard')
            }
            className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A]"
          >
            {activeView === 'dashboard' ? 'Ask AI Advisor' : 'Check Air Quality'}
          </button>

          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] text-[#18231F] dark:text-[#EDF3F0]"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DCE6E0] dark:border-[#20302A] bg-white dark:bg-[#15201C] px-4 py-3 space-y-1"
        >
          <button
            type="button"
            onClick={() => onNavigate('landing')}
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
              onClick={() => onNavigate(tab.view)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 ${
                activeView === tab.view
                  ? 'bg-[#E9F7EF] dark:bg-[#16A36A]/20 text-[#123D32] dark:text-white'
                  : 'text-[#354840] dark:text-[#C8D7CF]'
              }`}
            >
              <tab.icon className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          ))}
          <div className="pt-2 border-t border-[#E6EEE9] dark:border-[#22322C]">
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-[#354840] dark:text-[#C8D7CF]"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              </span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
