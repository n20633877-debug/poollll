import {
  Activity,
  ArrowRight,
  Bot,
  CalendarClock,
  Compass,
  Home,
  Leaf,
  Wind,
} from 'lucide-react';
import type { AppView, GeoLocation } from '../types/breathewise';

interface LandingSolutionSectionProps {
  location: GeoLocation;
  onNavigate: (view: AppView) => void;
}

/**
 * Showcases BreatheWise's four core capabilities and the direct AI Advisor CTA banner.
 */
export function LandingSolutionSection({
  location,
  onNavigate,
}: LandingSolutionSectionProps) {
  return (
    <section className="bg-[#EEF4F0] dark:bg-[#121B18] border-y border-[#D9E3DD] dark:border-[#23332D] py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-[#16A36A] mb-2">
            The BreatheWise Architecture
          </p>
          <h2
            className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Four connected capabilities turning live telemetry into daily protection.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                  01. Live Air Intelligence
                </span>
                <Activity className="w-5 h-5 text-[#16A36A]" aria-hidden="true" />
              </div>
              <h3 className="font-display font-semibold text-2xl text-[#18231F] dark:text-[#EDF3F0] mb-3">
                Real-time Open-Meteo pollutant breakdown &amp; 96-hour trajectory
              </h3>
              <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed max-w-2xl mb-6">
                Monitor US &amp; European AQI, PM2.5, PM10, NO2, SO2, O3, and CO with
                honest separation between observed/assimilated history and
                atmospheric forecasts. Identify the cleanest daytime hours before
                stepping outside.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#E6EEE9] dark:border-[#22322C]">
              <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                City autocomplete · Optional geolocation · Hourly &amp; daily forecasts
              </div>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Live Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                  02. AI-Powered Daily Planner
                </span>
                <CalendarClock className="w-5 h-5 text-[#16A36A]" aria-hidden="true" />
              </div>
              <h3 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0] mb-3">
                Personalized low-emission schedules
              </h3>
              <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed mb-6">
                Configure work hours, school runs, exercise goals, and commute mode.
                Gemini generates a morning-to-night routine explaining which
                pollutant each step mitigates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('routine')}
              className="w-full py-2.5 px-4 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-semibold text-[#123D32] dark:text-[#E9F7EF] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Build Daily Routine</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] overflow-hidden flex flex-col justify-between">
            <div className="aspect-[4/3] w-full bg-[#DCE9E2] dark:bg-[#1A2923] relative overflow-hidden">
              <img
                src="/src/assets/images/indoor_clean_bedroom_1795943269710.jpg"
                alt="Sunlit modern family bedroom with sleek HEPA air purifier beside window"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                    03. Indoor Air Optimization
                  </span>
                  <Home className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                </div>
                <h3 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0] mb-2">
                  Room-by-room clean sanctuary guidance
                </h3>
                <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed mb-5">
                  Tailored ventilation timing tied to outdoor AQI, kitchen exhaust
                  habits, filter maintenance schedules, and low-cost HEPA setups.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('indoor')}
                className="w-full py-2.5 px-4 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-semibold text-[#123D32] dark:text-[#E9F7EF] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Optimize Indoor Rooms</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#DCE9E2] dark:bg-[#1A2923] relative overflow-hidden">
              <img
                src="/src/assets/images/sustainable_urban_commute_1795943270374.jpg"
                alt="Electric tram and tree-lined bicycle corridor in morning light"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                    04. Sustainable Impact Tracker
                  </span>
                  <Leaf className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                </div>
                <h3 className="font-display font-semibold text-2xl text-[#18231F] dark:text-[#EDF3F0] mb-3">
                  Track cleaner commutes &amp; estimated CO2 avoided
                </h3>
                <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed mb-6">
                  Log walking, cycling, metro trips, carpooling, and home energy
                  habits. See weekly trends and estimated CO2 savings while keeping
                  individual estimates distinct from city-wide AQI measurements.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('impact')}
                  className="px-4 py-2 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Impact Tracker</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="px-4 py-2 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-semibold text-[#123D32] dark:text-[#E9F7EF] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Community Action</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-[#C9DDD2] dark:border-[#24352E] bg-[#123D32] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-[#A7E6C5] mb-2">
              <Wind className="w-4 h-4" aria-hidden="true" />
              <span>Grounded in live Open-Meteo conditions for {location.name}</span>
            </div>
            <h3 className="font-display font-semibold text-2xl text-white">
              Have a specific question about outdoor play, ventilation, or commuting?
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="px-5 py-3 rounded-lg bg-[#16A36A] hover:bg-[#148F5D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="w-4 h-4" aria-hidden="true" />
            <span>Ask BreatheWise AI</span>
          </button>
        </div>
      </div>
    </section>
  );
}
