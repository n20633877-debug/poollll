import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fan,
  Home,
  Info,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { getAqiCategory } from '../utils/aqi';
import type { AirQualityPayload, GeoLocation } from '../types/breathewise';

interface IndoorAirPageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type RoomKey = 'bedroom' | 'kitchen' | 'living_room' | 'study_room';

interface RoomGuide {
  title: string;
  subtitle: string;
  ventilationTip: (aqi: number | null) => string;
  purifierTip: string;
  dustAndSourceControl: string[];
  lowCostActions: string[];
}

const ROOM_GUIDES: Record<RoomKey, RoomGuide> = {
  bedroom: {
    title: 'Bedroom Sanctuary',
    subtitle: 'Protect 7–9 hours of overnight recovery from infiltrated PM2.5.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? `Outdoor AQI is ${Math.round(aqi)} (${getAqiCategory(aqi).label}). Keep bedroom windows closed overnight and seal gaps around window frames.`
        : 'When outdoor AQI drops below 75 with light breeze, air out the bedroom for 15–20 minutes midday before closing up for sleep.',
    purifierTip:
      'Place a true-HEPA (H13) purifier at least 30 cm away from walls and bed curtains; run on quiet sleep mode continuously during winter smog episodes.',
    dustAndSourceControl: [
      'Wash pillowcases and fitted sheets weekly in warm water to reduce settled particulate dust.',
      'Avoid burning scented candles, incense sticks, or plug-in air fresheners in sleeping quarters.',
      'Leave outdoor coats and smog-exposed shoes outside the bedroom.',
    ],
    lowCostActions: [
      'Place a rolled cotton towel or adhesive foam weatherstripping along drafty window sills.',
      'Damp-wipe bedside surfaces with a microfiber cloth instead of dry dusting.',
    ],
  },
  kitchen: {
    title: 'Kitchen & Cooking Zone',
    subtitle: 'Cooking oil fumes, gas burners, and charring spike indoor PM2.5 and NO2.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 150
        ? 'Run your ducted range hood during and 15 minutes after cooking; crack an interior hall window briefly rather than drawing heavy street smog straight onto food.'
        : 'Use the exhaust hood on high every time you sauté, fry, or boil on gas; cross-ventilate briefly right after cooking.',
    purifierTip:
      'Keep portable HEPA purifiers outside the immediate grease zone (adjacent hallway) so cooking oils do not clog fine HEPA pleats prematurely.',
    dustAndSourceControl: [
      'Switch on the range hood 2 minutes before igniting gas burners or heating cooking oil.',
      'Cook on back burners where range hoods capture NO2 and ultrafine droplets more effectively.',
      'Use lids on pots and prefer steaming, pressure-cooking, or induction kettles during smog alerts.',
    ],
    lowCostActions: [
      'Soak and degrease metal range-hood mesh filters monthly in hot soapy water so airflow stays strong.',
      'Keep an extra box fan aimed toward a brief crack in a kitchen vent window while frying.',
    ],
  },
  living_room: {
    title: 'Living Room & Shared Space',
    subtitle: 'Highest foot traffic, tracked-in dust, and shared daytime occupancy.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? 'Delay broad window opening until afternoon dispersion lowers outdoor PM2.5; rely on recirculation + filtration during morning and evening rush hours.'
        : 'Open opposing windows for a short 10-minute cross-breeze when outdoor AQI is favorable.',
    purifierTip:
      'Size your purifier to achieve 4–5 air changes per hour (ACH) for open-plan living spaces, or pair two mid-size units at opposite ends.',
    dustAndSourceControl: [
      'Establish a strict shoes-off entryway mat so street dust and heavy metals stay at the door.',
      'Avoid dry sweeping; use a damp mop or HEPA-bagged vacuum twice a week.',
      'Eliminate indoor tobacco smoke, wood-burning fireplaces, and aerosol sprays.',
    ],
    lowCostActions: [
      'Build a DIY Corsi-Rosenthal box fan filter (4 MERV-13 furnace filters taped to a 20-inch box fan) for high-CADR emergency filtration.',
      'Use washable cotton throw covers on sofas during severe winter haze weeks.',
    ],
  },
  study_room: {
    title: "Children's Study Room",
    subtitle: 'Focused air hygiene for developing lungs during homework and reading.',
    ventilationTip: (aqi) =>
      aqi !== null && aqi > 100
        ? 'Keep street-facing windows latched during school-return traffic; refresh air via an interior hallway door every hour so CO2 does not build up.'
        : 'Briefly open windows for 10 minutes between study blocks when outdoor air is clean.',
    purifierTip:
      'Position a quiet purifier near desk height (away from loose paper stacks) to maintain clean breathing air without distracting fan noise (< 38 dBA).',
    dustAndSourceControl: [
      'Store plush toys and extra paper clutter in closed bins so dust does not accumulate on open shelves.',
      'Keep craft glues, permanent markers, and solvent paints capped and used only near active exhaust.',
      'Wipe desks and keyboards weekly with a lightly dampened cloth.',
    ],
    lowCostActions: [
      'Place a single MERV-13 filter behind a quiet desk box fan during peak smog weeks if a commercial HEPA unit is unavailable.',
      'Keep indoor houseplants tidy and free of standing water/mold in potting soil.',
    ],
  },
};

export function IndoorAirPage({
  location,
  airQuality,
  onNotify,
}: IndoorAirPageProps) {
  const [activeRoom, setActiveRoom] = useState<RoomKey>('bedroom');
  const [roomLengthM, setRoomLengthM] = useState(4.5);
  const [roomWidthM, setRoomWidthM] = useState(3.6);
  const [ceilingHeightM, setCeilingHeightM] = useState(2.7);
  const [lastFilterChange, setLastFilterChange] = useLocalStorage<string>(
    'breathewise_filter_date_v1',
    new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10)
  );
  const [lastPrefilterClean, setLastPrefilterClean] = useLocalStorage<string>(
    'breathewise_prefilter_date_v1',
    new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10)
  );

  const currentAqi = airQuality?.current.usAqi ?? null;
  const category = getAqiCategory(currentAqi);
  const guide = ROOM_GUIDES[activeRoom];

  const volumeM3 = Math.max(5, roomLengthM * roomWidthM * ceilingHeightM);
  const recommendedCadrM3h = Math.round(volumeM3 * 4.8);
  const recommendedCadrCfm = Math.round(recommendedCadrM3h / 1.699);

  const daysSinceFilter = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastFilterChange).getTime()) / 86400000)
  );
  const daysRemainingHepa = Math.max(0, 180 - daysSinceFilter);

  const daysSincePrefilter = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastPrefilterClean).getTime()) / 86400000)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D9E3DD] dark:border-[#23332D]">
        <div>
          <div className="text-xs font-medium text-[#16A36A] mb-1">
            Indoor Air Quality Optimizer · Adapted to {location.name}
          </div>
          <h1 className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight">
            Room-by-Room Indoor Air Guide
          </h1>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
            Practical ventilation timing, filtration sizing, cooking fume control,
            and low-cost strategies grounded in outdoor Open-Meteo conditions.
          </p>
        </div>

        <div className="rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] px-4 py-2.5 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 text-[#16A36A] shrink-0" />
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            Guidance only — BreatheWise does not measure indoor AQI without a
            connected physical sensor.
          </span>
        </div>
      </div>

      {/* Outdoor-Linked Ventilation Banner */}
      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {currentAqi !== null && currentAqi <= 75 ? (
            <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-[#F4B942] shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Window Ventilation Status for {location.name}:{' '}
              {currentAqi !== null
                ? `${Math.round(currentAqi)} AQI (${category.label})`
                : 'Outdoor Data Unavailable'}
            </h2>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
              {category.windowAdvice}
            </p>
          </div>
        </div>
        <div className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B] shrink-0">
          Wind:{' '}
          {airQuality?.weather.windSpeedKmh !== null &&
          airQuality?.weather.windSpeedKmh !== undefined
            ? `${airQuality.weather.windSpeedKmh.toFixed(1)} km/h`
            : 'Unavailable'}
        </div>
      </div>

      {/* Room-by-Room Tabs + Content */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]">
            {(
              [
                ['bedroom', 'Bedroom'],
                ['kitchen', 'Kitchen'],
                ['living_room', 'Living Room'],
                ['study_room', "Children's Study"],
              ] as Array<[RoomKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveRoom(key)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeRoom === key
                    ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                    : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#16A36A] mb-1">
              <Home className="w-3.5 h-3.5" />
              <span>Room Playbook</span>
            </div>
            <h2 className="font-display font-bold text-2xl text-[#18231F] dark:text-[#EDF3F0]">
              {guide.title}
            </h2>
            <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
              {guide.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E2ECE6] dark:border-[#23332D] bg-[#F8FAF7] dark:bg-[#101916] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#123D32] dark:text-[#8CE0B4] mb-1.5">
                <Wind className="w-4 h-4" />
                <span>Ventilation Guidance</span>
              </div>
              <p className="text-xs text-[#354840] dark:text-[#C8D7CF] leading-relaxed">
                {guide.ventilationTip(currentAqi)}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2ECE6] dark:border-[#23332D] bg-[#F8FAF7] dark:bg-[#101916] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#123D32] dark:text-[#8CE0B4] mb-1.5">
                <Fan className="w-4 h-4" />
                <span>Air Purifier Placement</span>
              </div>
              <p className="text-xs text-[#354840] dark:text-[#C8D7CF] leading-relaxed">
                {guide.purifierTip}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h3 className="text-sm font-semibold text-[#18231F] dark:text-[#EDF3F0] mb-3">
                Dust, Smoke &amp; Source Avoidance
              </h3>
              <ul className="space-y-2.5 text-xs text-[#354840] dark:text-[#C8D7CF]">
                {guide.dustAndSourceControl.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#18231F] dark:text-[#EDF3F0] mb-3">
                Low-Cost Family Solutions
              </h3>
              <ul className="space-y-2.5 text-xs text-[#354840] dark:text-[#C8D7CF]">
                {guide.lowCostActions.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#F4B942] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Side: Purifier CADR Sizing + Filter Maintenance */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Air Purifier Sizing Calculator
            </h2>
            <p className="text-xs text-[#5E7068] dark:text-[#91A49B]">
              Targets ~4.8 air changes per hour (ACH) recommended during urban smog.
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block text-xs">
                <span className="text-[#5E7068] dark:text-[#91A49B]">Length (m)</span>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  max={25}
                  value={roomLengthM}
                  onChange={(e) =>
                    setRoomLengthM(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
                />
              </label>
              <label className="block text-xs">
                <span className="text-[#5E7068] dark:text-[#91A49B]">Width (m)</span>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  max={25}
                  value={roomWidthM}
                  onChange={(e) =>
                    setRoomWidthM(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
                />
              </label>
              <label className="block text-xs">
                <span className="text-[#5E7068] dark:text-[#91A49B]">Height (m)</span>
                <input
                  type="number"
                  step="0.1"
                  min={2}
                  max={6}
                  value={ceilingHeightM}
                  onChange={(e) =>
                    setCeilingHeightM(Math.max(2, Number(e.target.value) || 2.4))
                  }
                  className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
                />
              </label>
            </div>

            <div className="rounded-lg bg-[#E9F7EF] dark:bg-[#16A36A]/15 p-4 border border-[#16A36A]/30">
              <div className="text-xs text-[#123D32] dark:text-[#8CE0B4]">
                Minimum Recommended CADR
              </div>
              <div className="text-2xl font-display font-bold font-mono-tabular text-[#123D32] dark:text-white mt-1">
                {recommendedCadrM3h} m³/h{' '}
                <span className="text-sm font-normal">
                  ({recommendedCadrCfm} CFM)
                </span>
              </div>
              <div className="text-[11px] text-[#354840] dark:text-[#A9BCB3] mt-1">
                Look for True HEPA H13 without ozone-generating ionizers.
              </div>
            </div>
          </div>

          {/* Filter Maintenance Tracker */}
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Filter Maintenance Reminders
            </h2>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium">HEPA Filter Replacement (6 mo)</span>
                  <span className="font-mono-tabular text-[#16A36A]">
                    {daysRemainingHepa} days left
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={lastFilterChange}
                    onChange={(e) => setLastFilterChange(e.target.value)}
                    aria-label="Last HEPA filter change date"
                    className="flex-1 h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-xs font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setLastFilterChange(new Date().toISOString().slice(0, 10));
                      onNotify('HEPA filter replacement logged for today.', 'success');
                    }}
                    className="h-9 px-3 rounded-lg bg-[#123D32] text-white text-xs font-medium hover:bg-[#184E40] whitespace-nowrap shrink-0"
                  >
                    Reset Today
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium">Pre-Filter Vacuuming (14 days)</span>
                  <span
                    className={`font-mono-tabular ${
                      daysSincePrefilter >= 14 ? 'text-[#E65B55]' : 'text-[#16A36A]'
                    }`}
                  >
                    {daysSincePrefilter >= 14
                      ? `Due (${daysSincePrefilter}d ago)`
                      : `${14 - daysSincePrefilter} days left`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={lastPrefilterClean}
                    onChange={(e) => setLastPrefilterClean(e.target.value)}
                    aria-label="Last pre-filter cleaning date"
                    className="flex-1 h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-xs font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setLastPrefilterClean(new Date().toISOString().slice(0, 10));
                      onNotify('Pre-filter cleaning logged for today.', 'success');
                    }}
                    className="h-9 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    Cleaned Today
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
