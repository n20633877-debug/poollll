import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatPollutantValue, getAqiCategory } from '../utils/aqi';
import type { AirQualityPayload, AppView, GeoLocation } from '../types/breathewise';

interface LandingLivePreviewCardProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (view: AppView) => void;
}

/**
 * Hero summary card showing live US EPA AQI, pollutant snapshots, and 6-hour trajectory.
 */
export function LandingLivePreviewCard({
  location,
  airQuality,
  loading,
  onRefresh,
  onNavigate,
}: LandingLivePreviewCardProps) {
  const currentAqi = airQuality?.current.usAqi ?? null;
  const category = getAqiCategory(currentAqi);

  return (
    <div className="lg:col-span-5 flex">
      <div className="w-full rounded-xl border border-white/15 bg-[#0F1F1A]/85 backdrop-blur-md p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#A7E6C5] mb-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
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
                aria-hidden="true"
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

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
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{category.label}</span>
              </div>
              {airQuality &&
                airQuality.trend.deltaAqi !== null &&
                airQuality.trend.direction !== 'unavailable' && (
                  <div className="mt-2 flex items-center justify-end gap-1 text-xs text-[#C7DAD0]">
                    {airQuality.trend.direction === 'rising' ? (
                      <TrendingUp className="w-3.5 h-3.5 text-[#F4B942]" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-[#16A36A]" aria-hidden="true" />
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
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
