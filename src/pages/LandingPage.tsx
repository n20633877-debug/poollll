import {
  Activity,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  Home,
  Leaf,
  MapPin,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { ParticleField } from '../components/ParticleField';
import { PRESET_CITIES } from '../hooks/useAirQuality';
import { formatPollutantValue, getAqiCategory } from '../utils/aqi';
import type { AirQualityPayload, AppView, GeoLocation } from '../types/breathewise';

interface LandingPageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  loading: boolean;
  onSelectLocation: (loc: GeoLocation) => void;
  onRefresh: () => void;
  onNavigate: (view: AppView) => void;
}

export function LandingPage({
  location,
  airQuality,
  loading,
  onSelectLocation,
  onRefresh,
  onNavigate,
}: LandingPageProps) {
  const currentAqi = airQuality?.current.usAqi ?? null;
  const category = getAqiCategory(currentAqi);

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#123D32] text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#123D32] via-[#173E34] to-[#0E241E]">
          <img
            src="/src/assets/images/hero_urban_air_transition_1795943269232.jpg"
            alt="Modern city skyline transitioning from winter morning haze into tree-lined clean urban parkland"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1A16]/92 via-[#0F241E]/78 to-[#0D1A16]/60" />
          <ParticleField />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Proposition */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#A7E6C5] mb-4">
                <span>BreatheWise Urban Air Intelligence</span>
                <span aria-hidden="true">·</span>
                <span>Open-Meteo + Gemini AI</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.06] mb-5"
                style={{
                  fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)',
                  textWrap: 'balance',
                }}
              >
                Breathe Better. Live Smarter.
              </h1>

              <p className="text-base sm:text-lg text-[#D7E6DF] max-w-2xl leading-relaxed mb-8">
                Navigate severe winter smog and urban pollution with live Open-Meteo
                monitoring, a grounded Gemini AI advisor, low-emission family
                schedules, and practical indoor air protection.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-8">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="h-11 px-6 rounded-lg bg-[#16A36A] hover:bg-[#138A59] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Check My Air Quality</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="h-11 px-6 rounded-lg border border-white/30 bg-white/10 hover:bg-white/18 text-white font-medium text-sm inline-flex items-center gap-2 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Bot className="w-4 h-4" />
                  <span>Explore AI Assistant</span>
                </button>
              </div>

              {/* Quick city selector in hero */}
              <div className="pt-5 border-t border-white/15">
                <div className="text-xs text-[#B4CCC0] mb-2">
                  Preview live readings for major urban corridors:
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRESET_CITIES.map((city) => {
                    const active = city.id === location.id;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => onSelectLocation(city)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-[#123D32]'
                            : 'bg-white/10 text-[#E3EFE9] hover:bg-white/20'
                        }`}
                      >
                        {city.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Live AQI Preview Card */}
            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-xl border border-white/15 bg-[#0F1F1A]/85 backdrop-blur-md p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-[#A7E6C5] mb-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Live Air Quality Preview</span>
                      </div>
                      <h2 className="text-xl font-display font-semibold text-white">
                        {location.name}
                        {location.country ? `, ${location.country}` : ''}
                      </h2>
                      <p className="text-xs text-[#9BB4A8] mt-0.5 font-mono-tabular">
                        {airQuality?.current.time
                          ? `Observed ${airQuality.current.time.replace('T', ' ')} · ${airQuality.location.timezone}`
                          : 'Fetching live Open-Meteo model data...'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onRefresh}
                      aria-label="Refresh live air quality preview"
                      className="p-2 rounded-lg border border-white/15 text-[#D7E6DF] hover:bg-white/10 transition-colors"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </div>

                  {/* AQI Number & Semantic Label */}
                  <div className="flex items-end justify-between gap-4 pb-5 border-b border-white/12">
                    <div>
                      <div className="text-xs text-[#9BB4A8] mb-1">US EPA AQI</div>
                      <div className="text-5xl font-display font-bold font-mono-tabular tracking-tight text-white">
                        {loading && currentAqi === null
                          ? '—'
                          : currentAqi !== null
                            ? Math.round(currentAqi)
                            : 'N/A'}
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold"
                        style={{
                          backgroundColor: `${category.colorHex}26`,
                          color: '#FFFFFF',
                          border: `1px solid ${category.colorHex}66`,
                        }}
                      >
                        {currentAqi !== null && currentAqi <= 50 ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        <span>{category.label}</span>
                      </div>
                      {airQuality &&
                        airQuality.trend.deltaAqi !== null &&
                        airQuality.trend.direction !== 'unavailable' && (
                          <div className="mt-2 flex items-center justify-end gap-1 text-xs text-[#C7DAD0]">
                            {airQuality.trend.direction === 'rising' ? (
                              <TrendingUp className="w-3.5 h-3.5 text-[#F4B942]" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 text-[#16A36A]" />
                            )}
                            <span className="font-mono-tabular">
                              {airQuality.trend.direction === 'rising'
                                ? `+${airQuality.trend.deltaAqi} pts (6h)`
                                : `${airQuality.trend.deltaAqi} pts (6h)`}
                            </span>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Key Pollutants */}
                  <div className="grid grid-cols-3 gap-3 py-4 border-b border-white/12">
                    <div>
                      <div className="text-xs text-[#9BB4A8]">PM2.5</div>
                      <div className="text-base font-semibold font-mono-tabular text-white mt-0.5">
                        {formatPollutantValue(airQuality?.current.pm25, 'µg/m³')}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#9BB4A8]">PM10</div>
                      <div className="text-base font-semibold font-mono-tabular text-white mt-0.5">
                        {formatPollutantValue(airQuality?.current.pm10, 'µg/m³')}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#9BB4A8]">NO2</div>
                      <div className="text-base font-semibold font-mono-tabular text-white mt-0.5">
                        {formatPollutantValue(airQuality?.current.no2, 'µg/m³')}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#C7DAD0] leading-relaxed mt-4">
                    {category.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/12 flex items-center justify-between text-xs text-[#9BB4A8]">
                  <span>Source: Open-Meteo Air Quality API</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="text-[#8CE0B4] hover:text-white font-medium inline-flex items-center gap-1"
                  >
                    <span>Full telemetry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#16A36A] mb-2">
              Why Urban Air Needs Active Family Planning
            </p>
            <h2
              className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Generic AQI numbers don’t tell a family how to live through winter smog.
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="text-base text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              During temperature inversions, fine particulates and combustion gases
              accumulate near street level for days. Families are left guessing when
              children can safely play outside, whether opening a bedroom window helps
              or hurts, and which commute routes minimize exposure.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-[#D9E3DD] dark:border-[#23332D]">
          <div className="py-6 lg:pr-6 border-b lg:border-b-0 lg:border-r border-[#D9E3DD] dark:border-[#23332D]">
            <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] mb-2">
              01 · Winter Smog &amp; PM2.5
            </div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-2">
              Fine Particulate Inversions
            </h3>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              Cold, calm mornings trap PM2.5 particulates from heating, industry, and
              regional haze close to breathing height.
            </p>
          </div>

          <div className="py-6 lg:px-6 border-b lg:border-b-0 lg:border-r border-[#D9E3DD] dark:border-[#23332D]">
            <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] mb-2">
              02 · Urban Traffic Emissions
            </div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-2">
              Rush-Hour NO2 Corridors
            </h3>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              School drop-offs and congested arterials spike nitrogen dioxide and
              carbon monoxide right when commuters are outdoors.
            </p>
          </div>

          <div className="py-6 lg:px-6 border-b lg:border-b-0 lg:border-r border-[#D9E3DD] dark:border-[#23332D]">
            <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] mb-2">
              03 · Indoor Accumulation
            </div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-2">
              Sealing Without Filtration
            </h3>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              Closing windows blocks outdoor smog but traps cooking aerosols, dust,
              and incense unless ventilation timing and filtration work together.
            </p>
          </div>

          <div className="py-6 lg:pl-6">
            <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] mb-2">
              04 · Guidance Gap
            </div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-2">
              One-Size-Fits-All Alerts
            </h3>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] leading-relaxed">
              Raw weather widgets lack personalized context for households with young
              children, school timings, and daily transit choices.
            </p>
          </div>
        </div>
      </section>

      {/* Solution Bento Section */}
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
            {/* 01. Live Air Intelligence (wide span) */}
            <div className="lg:col-span-2 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                    01. Live Air Intelligence
                  </span>
                  <Activity className="w-5 h-5 text-[#16A36A]" />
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
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 02. AI-Powered Daily Planner */}
            <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                    02. AI-Powered Daily Planner
                  </span>
                  <CalendarClock className="w-5 h-5 text-[#16A36A]" />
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
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 03. Indoor Air Optimization (with photo) */}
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
                    <Home className="w-4 h-4 text-[#16A36A]" />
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
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 04. Sustainable Impact Tracker (wide span with transit photo) */}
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
                    <Leaf className="w-4 h-4 text-[#16A36A]" />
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
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('community')}
                    className="px-4 py-2 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-semibold text-[#123D32] dark:text-[#E9F7EF] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Community Action</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Direct AI Advisor CTA Strip */}
          <div className="mt-8 rounded-xl border border-[#C9DDD2] dark:border-[#24352E] bg-[#123D32] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs text-[#A7E6C5] mb-2">
                <Wind className="w-4 h-4" />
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
              <Bot className="w-4 h-4" />
              <span>Ask BreatheWise AI</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
