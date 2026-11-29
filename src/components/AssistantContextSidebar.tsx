import { Bot, MapPin } from 'lucide-react';
import { getAqiCategory } from '../utils/aqi';
import type {
  AirQualityPayload,
  GeoLocation,
  HouseholdProfile,
} from '../types/breathewise';

interface AssistantContextSidebarProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
  onUpdateProfile: (updater: (prev: HouseholdProfile) => HouseholdProfile) => void;
}

/**
 * Displays live Open-Meteo summary and editable household profile parameters for BreatheWise AI.
 */
export function AssistantContextSidebar({
  location,
  airQuality,
  profile,
  onUpdateProfile,
}: AssistantContextSidebarProps) {
  const category = getAqiCategory(airQuality?.current.usAqi ?? null);

  return (
    <aside className="lg:col-span-4 space-y-5">
      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#16A36A] mb-1">
          <Bot className="w-4 h-4" aria-hidden="true" />
          <span>BreatheWise AI · Gemini Advisor</span>
        </div>
        <h1 className="font-display font-bold text-2xl text-[#18231F] dark:text-[#EDF3F0]">
          Personal Environmental Advisor
        </h1>
        <p className="text-xs text-[#4A5C54] dark:text-[#A9BCB3] mt-1.5 leading-relaxed">
          Every answer is grounded strictly in live Open-Meteo readings for{' '}
          {location.name} and your household profile below.
        </p>

        <div className="mt-5 pt-4 border-t border-[#E6EEE9] dark:border-[#22322C] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#5E7068] dark:text-[#91A49B] inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#16A36A]" aria-hidden="true" />
              <span>Location</span>
            </span>
            <span className="font-semibold text-[#18231F] dark:text-[#EDF3F0]">
              {location.name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Live US AQI</span>
            <span className="font-mono-tabular font-semibold">
              {airQuality?.current.usAqi !== null &&
              airQuality?.current.usAqi !== undefined
                ? `${Math.round(airQuality.current.usAqi)} (${category.shortLabel})`
                : 'Unavailable'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5E7068] dark:text-[#91A49B]">PM2.5 / NO2</span>
            <span className="font-mono-tabular">
              {airQuality?.current.pm25 !== null &&
              airQuality?.current.pm25 !== undefined
                ? `${airQuality.current.pm25.toFixed(1)}`
                : 'N/A'}{' '}
              /{' '}
              {airQuality?.current.no2 !== null &&
              airQuality?.current.no2 !== undefined
                ? `${airQuality.current.no2.toFixed(1)} µg/m³`
                : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#18231F] dark:text-[#EDF3F0]">
          Household Context
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Household size
            </span>
            <input
              type="number"
              min={1}
              max={15}
              value={profile.householdSize}
              onChange={(e) =>
                onUpdateProfile((prev) => ({
                  ...prev,
                  householdSize: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
            />
          </label>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Sensitivity</span>
            <select
              value={profile.respiratorySensitivity}
              onChange={(e) =>
                onUpdateProfile((prev) => ({
                  ...prev,
                  respiratorySensitivity:
                    e.target.value === 'elevated' ? 'elevated' : 'standard',
                }))
              }
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
            >
              <option value="standard">Standard</option>
              <option value="elevated">Elevated caution</option>
            </select>
          </label>
        </div>

        <label className="block text-xs">
          <span className="text-[#5E7068] dark:text-[#91A49B]">
            Preferred commute
          </span>
          <select
            value={profile.transportMode}
            onChange={(e) =>
              onUpdateProfile((prev) => ({
                ...prev,
                transportMode: e.target.value as HouseholdProfile['transportMode'],
              }))
            }
            className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
          >
            <option value="public_transit">Public transit (metro / bus)</option>
            <option value="walking">Walking</option>
            <option value="cycling">Cycling</option>
            <option value="hybrid_carpool">Carpool / hybrid</option>
            <option value="car_solo">Solo car</option>
          </select>
        </label>

        <div className="flex flex-col gap-2 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.hasChildren}
              onChange={(e) =>
                onUpdateProfile((prev) => ({
                  ...prev,
                  hasChildren: e.target.checked,
                }))
              }
              className="rounded border-[#D4E0D9] text-[#16A36A] focus:ring-[#16A36A]"
            />
            <span>Children in household</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.hasOlderAdults}
              onChange={(e) =>
                onUpdateProfile((prev) => ({
                  ...prev,
                  hasOlderAdults: e.target.checked,
                }))
              }
              className="rounded border-[#D4E0D9] text-[#16A36A] focus:ring-[#16A36A]"
            />
            <span>Older adults in household</span>
          </label>
        </div>
      </div>
    </aside>
  );
}
