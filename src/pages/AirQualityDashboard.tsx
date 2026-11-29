import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Droplets,
  Info,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { AirQualityCharts } from '../components/AirQualityCharts';
import { LocationSelector } from '../components/LocationSelector';
import { PollutantGrid } from '../components/PollutantGrid';
import { RegionalHotspotMap } from '../components/RegionalHotspotMap';
import { getAqiCategory } from '../utils/aqi';
import type { AirQualityPayload, AppView, GeoLocation } from '../types/breathewise';

interface AirQualityDashboardProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  loading: boolean;
  error: string | null;
  detectingGeo: boolean;
  onSelectLocation: (loc: GeoLocation) => void;
  onDetectLocation: () => void;
  onRefresh: () => void;
  onNavigate: (view: AppView) => void;
}

export function AirQualityDashboard({
  location,
  airQuality,
  loading,
  error,
  detectingGeo,
  onSelectLocation,
  onDetectLocation,
  onRefresh,
  onNavigate,
}: AirQualityDashboardProps) {
  const category = getAqiCategory(airQuality?.current.usAqi ?? null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#D9E3DD] dark:border-[#23332D]">
        <div className="max-w-xl">
          <div className="text-xs font-medium text-[#16A36A] mb-1">
            Live Environmental Telemetry · Open-Meteo API
          </div>
          <h1 className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight">
            Air Quality Intelligence
          </h1>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
            Search any city worldwide or enable location permission to inspect live
            pollutant concentrations, historical trends, and multi-day forecasts.
          </p>
        </div>

        <div className="w-full lg:w-[540px]">
          <LocationSelector
            currentLocation={location}
            onSelectLocation={onSelectLocation}
            onDetectLocation={onDetectLocation}
            detectingGeo={detectingGeo}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#E65B55]/40 bg-[#E65B55]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#E65B55] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#18231F] dark:text-[#EDF3F0]">
                Unable to retrieve live Open-Meteo readings
              </h2>
              <p className="text-xs text-[#4A5C54] dark:text-[#C5D3CC] mt-0.5">
                {error}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-4 py-2 rounded-lg bg-[#123D32] text-white text-xs font-semibold hover:bg-[#184E40] transition-colors whitespace-nowrap shrink-0"
          >
            Retry Fetch
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E6EEE9] dark:border-[#22322C]">
            <div>
              <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                Monitoring Location · {location.latitude.toFixed(3)}°,{' '}
                {location.longitude.toFixed(3)}°
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#18231F] dark:text-[#EDF3F0] mt-1">
                {location.name}
                {location.admin1 ? `, ${location.admin1}` : ''}
                {location.country ? ` · ${location.country}` : ''}
              </h2>
              <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-1 font-mono-tabular">
                {airQuality
                  ? `Updated ${airQuality.current.time.replace('T', ' ')} (${airQuality.location.timezone})`
                  : 'Loading timestamp...'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="h-9 px-3.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-medium text-[#18231F] dark:text-[#EDF3F0] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="h-9 px-3.5 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ask AI About Today</span>
              </button>
            </div>
          </div>

          {loading && !airQuality ? (
            <div className="py-12 grid grid-cols-1 sm:grid-cols-3 gap-6 animate-pulse">
              <div className="h-24 rounded-lg bg-[#EEF4F0] dark:bg-[#1C2A25]" />
              <div className="h-24 rounded-lg bg-[#EEF4F0] dark:bg-[#1C2A25]" />
              <div className="h-24 rounded-lg bg-[#EEF4F0] dark:bg-[#1C2A25]" />
            </div>
          ) : (
            <div className="pt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 flex items-baseline gap-4">
                <div>
                  <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mb-1">
                    US EPA AQI
                  </div>
                  <div className="text-6xl font-display font-bold font-mono-tabular text-[#18231F] dark:text-[#EDF3F0]">
                    {airQuality?.current.usAqi !== null &&
                    airQuality?.current.usAqi !== undefined
                      ? Math.round(airQuality.current.usAqi)
                      : 'N/A'}
                  </div>
                </div>
                <div className="pb-1">
                  <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                    European AQI
                  </div>
                  <div className="text-xl font-semibold font-mono-tabular text-[#354840] dark:text-[#C8D7CF]">
                    {airQuality?.current.europeanAqi !== null &&
                    airQuality?.current.europeanAqi !== undefined
                      ? Math.round(airQuality.current.europeanAqi)
                      : 'Unavailable'}
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold border ${category.bgTintClass} ${category.textClass} ${category.borderTintClass}`}
                  >
                    {airQuality?.current.usAqi !== null &&
                    airQuality?.current.usAqi !== undefined &&
                    airQuality.current.usAqi <= 50 ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{category.label}</span>
                  </span>

                  {airQuality?.trend &&
                    airQuality.trend.direction !== 'unavailable' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#354840] dark:text-[#C8D7CF]">
                        {airQuality.trend.direction === 'rising' ? (
                          <TrendingUp className="w-4 h-4 text-[#E65B55]" aria-hidden="true" />
                        ) : airQuality.trend.direction === 'improving' ? (
                          <TrendingDown className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                        ) : (
                          <Info className="w-4 h-4 text-[#5E7068]" aria-hidden="true" />
                        )}
                        <span>{airQuality.trend.summary}</span>
                      </span>
                    )}
                </div>

                <p className="text-sm text-[#354840] dark:text-[#C8D7CF] leading-relaxed">
                  {category.summary}
                </p>
                <p className="text-xs text-[#5E7068] dark:text-[#91A49B]">
                  Ventilation note: {category.windowAdvice}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-1">
              Atmospheric Dispersion
            </h3>
            <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mb-5">
              Low wind and cold temperatures trap winter smog near ground level.
            </p>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-2.5 border-b border-[#EDF2EF] dark:border-[#22322C]">
                <div className="flex items-center gap-2.5 text-sm text-[#354840] dark:text-[#C8D7CF]">
                  <Thermometer className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                  <span>Temperature</span>
                </div>
                <span className="text-sm font-semibold font-mono-tabular">
                  {airQuality?.weather.temperatureC !== null &&
                  airQuality?.weather.temperatureC !== undefined
                    ? `${airQuality.weather.temperatureC.toFixed(1)} °C`
                    : 'Unavailable'}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5 border-b border-[#EDF2EF] dark:border-[#22322C]">
                <div className="flex items-center gap-2.5 text-sm text-[#354840] dark:text-[#C8D7CF]">
                  <Wind className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                  <span>Wind Speed</span>
                </div>
                <span className="text-sm font-semibold font-mono-tabular">
                  {airQuality?.weather.windSpeedKmh !== null &&
                  airQuality?.weather.windSpeedKmh !== undefined
                    ? `${airQuality.weather.windSpeedKmh.toFixed(1)} km/h`
                    : 'Unavailable'}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2.5 text-sm text-[#354840] dark:text-[#C8D7CF]">
                  <Droplets className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
                  <span>Relative Humidity</span>
                </div>
                <span className="text-sm font-semibold font-mono-tabular">
                  {airQuality?.weather.humidityPercent !== null &&
                  airQuality?.weather.humidityPercent !== undefined
                    ? `${Math.round(airQuality.weather.humidityPercent)}%`
                    : 'Unavailable'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EDF2EF] dark:border-[#22322C] text-xs text-[#5E7068] dark:text-[#91A49B]">
            Source: Open-Meteo Air Quality &amp; Weather APIs
            {airQuality?.metadata.cached ? ' · Cached (5 min TTL)' : ' · Live fetch'}
          </div>
        </div>
      </div>

      <RegionalHotspotMap
        location={location}
        onSelectLocation={onSelectLocation}
      />

      <PollutantGrid airQuality={airQuality} loading={loading} />

      <AirQualityCharts airQuality={airQuality} loading={loading} />
    </div>
  );
}
