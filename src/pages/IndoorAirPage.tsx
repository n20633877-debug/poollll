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
import { PurifierSizingCard } from '../components/PurifierSizingCard';
import {
  calculateRecommendedCadr,
  ROOM_GUIDES,
  type RoomKey,
} from '../data/indoorGuides';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { getAqiCategory } from '../utils/aqi';
import type { AirQualityPayload, GeoLocation } from '../types/breathewise';

interface IndoorAirPageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const ROOM_TABS: Array<[RoomKey, string]> = [
  ['bedroom', 'Bedroom'],
  ['kitchen', 'Kitchen'],
  ['living_room', 'Living Room'],
  ['study_room', "Children's Study"],
];

/**
 * Room-by-room indoor air optimization guide, CADR calculator, and filter maintenance tracker.
 */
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

  const { cadrM3h, cadrCfm } = calculateRecommendedCadr(
    roomLengthM,
    roomWidthM,
    ceilingHeightM
  );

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
          <Info className="w-4 h-4 text-[#16A36A] shrink-0" aria-hidden="true" />
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            Guidance only — BreatheWise does not measure indoor AQI without a
            connected physical sensor.
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {currentAqi !== null && currentAqi <= 75 ? (
            <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-5 h-5 text-[#F4B942] shrink-0 mt-0.5" aria-hidden="true" />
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

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-6">
          <div
            role="tablist"
            aria-label="Room selection"
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]"
          >
            {ROOM_TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeRoom === key}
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
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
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
                <Wind className="w-4 h-4" aria-hidden="true" />
                <span>Ventilation Guidance</span>
              </div>
              <p className="text-xs text-[#354840] dark:text-[#C8D7CF] leading-relaxed">
                {guide.ventilationTip(currentAqi)}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2ECE6] dark:border-[#23332D] bg-[#F8FAF7] dark:bg-[#101916] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#123D32] dark:text-[#8CE0B4] mb-1.5">
                <Fan className="w-4 h-4" aria-hidden="true" />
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
                    <ShieldCheck className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" aria-hidden="true" />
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
                    <Sparkles className="w-4 h-4 text-[#F4B942] shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <PurifierSizingCard
          roomLengthM={roomLengthM}
          roomWidthM={roomWidthM}
          ceilingHeightM={ceilingHeightM}
          cadrM3h={cadrM3h}
          cadrCfm={cadrCfm}
          lastFilterChange={lastFilterChange}
          lastPrefilterClean={lastPrefilterClean}
          daysRemainingHepa={daysRemainingHepa}
          daysSincePrefilter={daysSincePrefilter}
          onChangeLength={setRoomLengthM}
          onChangeWidth={setRoomWidthM}
          onChangeHeight={setCeilingHeightM}
          onChangeFilterDate={setLastFilterChange}
          onChangePrefilterDate={setLastPrefilterClean}
          onResetFilterToday={() => {
            setLastFilterChange(new Date().toISOString().slice(0, 10));
            onNotify('HEPA filter replacement logged for today.', 'success');
          }}
          onResetPrefilterToday={() => {
            setLastPrefilterClean(new Date().toISOString().slice(0, 10));
            onNotify('Pre-filter cleaning logged for today.', 'success');
          }}
        />
      </section>
    </div>
  );
}
