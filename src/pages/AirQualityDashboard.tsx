import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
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
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LocationSelector } from '../components/LocationSelector';
import { RegionalHotspotMap } from '../components/RegionalHotspotMap';
import { formatPollutantValue, getAqiCategory } from '../utils/aqi';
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

type HorizonFilter = 'window_48' | 'forecast_48' | 'history_48';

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
  const [horizon, setHorizon] = useState<HorizonFilter>('window_48');

  const category = getAqiCategory(airQuality?.current.usAqi ?? null);

  const chartSeries = useMemo(() => {
    if (!airQuality) return [];
    const hourly = airQuality.hourly;
    const firstForecastIdx = hourly.findIndex((h) => h.kind === 'forecast');
    const pivot = firstForecastIdx === -1 ? hourly.length : firstForecastIdx;

    if (horizon === 'history_48') {
      return hourly.slice(Math.max(0, pivot - 48), pivot);
    }
    if (horizon === 'forecast_48') {
      return hourly.slice(pivot, pivot + 48);
    }
    return hourly.slice(Math.max(0, pivot - 24), pivot + 24);
  }, [airQuality, horizon]);

  const currentMarkerTime = useMemo(() => {
    const firstForecast = chartSeries.find((p) => p.kind === 'forecast');
    return firstForecast?.time;
  }, [chartSeries]);

  const pollutants = [
    {
      key: 'PM2.5',
      name: 'Fine Particulates',
      value: airQuality?.current.pm25,
      unit: 'µg/m³',
      whoNote: 'WHO 24h guideline: 15 µg/m³',
    },
    {
      key: 'PM10',
      name: 'Coarse Particulates',
      value: airQuality?.current.pm10,
      unit: 'µg/m³',
      whoNote: 'WHO 24h guideline: 45 µg/m³',
    },
    {
      key: 'NO2',
      name: 'Nitrogen Dioxide',
      value: airQuality?.current.no2,
      unit: 'µg/m³',
      whoNote: 'Primary urban traffic indicator',
    },
    {
      key: 'O3',
      name: 'Ground Ozone',
      value: airQuality?.current.o3,
      unit: 'µg/m³',
      whoNote: 'Peaks in sunny afternoon hours',
    },
    {
      key: 'SO2',
      name: 'Sulphur Dioxide',
      value: airQuality?.current.so2,
      unit: 'µg/m³',
      whoNote: 'Industrial & fuel combustion',
    },
    {
      key: 'CO',
      name: 'Carbon Monoxide',
      value: airQuality?.current.co,
      unit: 'µg/m³',
      whoNote: 'Combustion & traffic exhaust',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Location Control */}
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

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#E65B55]/40 bg-[#E65B55]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#E65B55] shrink-0 mt-0.5" />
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

      {/* Primary AQI Hero Summary */}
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
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="h-9 px-3.5 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-3.5 h-3.5" />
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
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    <span>{category.label}</span>
                  </span>

                  {airQuality?.trend &&
                    airQuality.trend.direction !== 'unavailable' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#354840] dark:text-[#C8D7CF]">
                        {airQuality.trend.direction === 'rising' ? (
                          <TrendingUp className="w-4 h-4 text-[#E65B55]" />
                        ) : airQuality.trend.direction === 'improving' ? (
                          <TrendingDown className="w-4 h-4 text-[#16A36A]" />
                        ) : (
                          <Info className="w-4 h-4 text-[#5E7068]" />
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

        {/* Weather & Dispersion Context */}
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
                  <Thermometer className="w-4 h-4 text-[#16A36A]" />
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
                  <Wind className="w-4 h-4 text-[#16A36A]" />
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
                  <Droplets className="w-4 h-4 text-[#16A36A]" />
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

      {/* Regional D3.js Hotspot Map */}
      <RegionalHotspotMap
        location={location}
        onSelectLocation={onSelectLocation}
      />

      {/* 6 Pollutant Grid */}
      <section aria-label="Measured pollutant concentrations">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0]">
            Pollutant Concentrations
          </h2>
          <span className="text-xs text-[#5E7068] dark:text-[#91A49B]">
            Missing parameters are explicitly labeled Unavailable — never estimated
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {pollutants.map((p) => (
            <div
              key={p.key}
              className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-4"
            >
              <div className="text-xs font-semibold text-[#16A36A] font-mono-tabular">
                {p.key}
              </div>
              <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-0.5 truncate">
                {p.name}
              </div>
              <div className="text-xl font-bold font-mono-tabular text-[#18231F] dark:text-[#EDF3F0] mt-3">
                {loading && !airQuality
                  ? '—'
                  : formatPollutantValue(p.value, p.unit)}
              </div>
              <div className="text-[11px] text-[#5E7068] dark:text-[#91A49B] mt-2 leading-snug">
                {p.whoNote}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hourly History & Forecast Chart */}
      <section className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0]">
              Hourly AQI &amp; PM2.5 Trajectory
            </h2>
            <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-0.5">
              Dashed divider separates assimilated past hours from atmospheric model
              forecasts.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916] self-start">
            <button
              type="button"
              onClick={() => setHorizon('window_48')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                horizon === 'window_48'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                  : 'text-[#4A5C54] dark:text-[#9CB0A6]'
              }`}
            >
              Past 24h + Next 24h
            </button>
            <button
              type="button"
              onClick={() => setHorizon('forecast_48')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                horizon === 'forecast_48'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                  : 'text-[#4A5C54] dark:text-[#9CB0A6]'
              }`}
            >
              48h Forecast
            </button>
            <button
              type="button"
              onClick={() => setHorizon('history_48')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                horizon === 'history_48'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                  : 'text-[#4A5C54] dark:text-[#9CB0A6]'
              }`}
            >
              48h History
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          {chartSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartSeries}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A36A" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#16A36A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#D9E3DD" opacity={0.45} />
                <XAxis
                  dataKey="time"
                  tickFormatter={(val: string) => val.slice(11, 16)}
                  minTickGap={28}
                  tick={{ fontSize: 11, fill: '#5E7068' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#5E7068' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #D4E0D9',
                    fontSize: '12px',
                  }}
                  labelFormatter={(label) => {
                    const str = String(label);
                    const point = chartSeries.find((p) => p.time === str);
                    const tag =
                      point?.kind === 'historical' ? 'Historical' : 'Forecast';
                    return `${str.replace('T', ' ')} (${tag})`;
                  }}
                />
                {currentMarkerTime && (
                  <ReferenceLine
                    x={currentMarkerTime}
                    stroke="#123D32"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Now',
                      position: 'top',
                      fill: '#123D32',
                      fontSize: 11,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="usAqi"
                  name="US AQI"
                  stroke="#123D32"
                  strokeWidth={2}
                  fill="url(#aqiFill)"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="pm25"
                  name="PM2.5 (µg/m³)"
                  stroke="#F4B942"
                  strokeWidth={2}
                  fill="none"
                  connectNulls={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-[#5E7068]">
              {loading ? 'Loading hourly pollution series...' : 'No hourly data available.'}
            </div>
          )}
        </div>
      </section>

      {/* Multi-Day Outlook Chart + Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-[#16A36A]" />
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Daily Peak vs. Average AQI
            </h2>
          </div>
          <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mb-5">
            Past 2 days compared with the upcoming 4-day forecast.
          </p>
          <div className="h-64 w-full">
            {airQuality && airQuality.daily.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={airQuality.daily}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#D9E3DD" opacity={0.45} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 11, fill: '#5E7068' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#5E7068' }} />
                  <Tooltip />
                  <Bar dataKey="avgUsAqi" name="Avg US AQI" fill="#16A36A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="maxUsAqi" name="Peak US AQI" fill="#F4B942" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#5E7068]">
                No daily summary available.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 overflow-x-auto">
          <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-1">
            Daily Air-Quality &amp; Best Outdoor Window
          </h2>
          <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mb-4">
            Lowest projected daytime AQI hour (06:00–20:00) for safer outdoor errands.
          </p>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D9E3DD] dark:border-[#23332D] text-xs text-[#5E7068] dark:text-[#91A49B]">
                <th className="py-2.5 pr-4 font-medium">Day</th>
                <th className="py-2.5 pr-4 font-medium">Type</th>
                <th className="py-2.5 pr-4 font-medium text-right">Avg / Peak AQI</th>
                <th className="py-2.5 pr-4 font-medium text-right">Avg PM2.5</th>
                <th className="py-2.5 font-medium">Cleanest Window</th>
              </tr>
            </thead>
            <tbody>
              {(airQuality?.daily ?? []).map((row) => (
                <tr
                  key={row.date}
                  className="border-b last:border-b-0 border-[#EDF2EF] dark:border-[#20302A] hover:bg-[#F5F9F6] dark:hover:bg-[#1A2823]"
                >
                  <td className="py-2.5 pr-4 font-medium text-[#18231F] dark:text-[#EDF3F0] whitespace-nowrap">
                    {row.dayLabel}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-[#5E7068] dark:text-[#91A49B] capitalize">
                    {row.kind}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono-tabular whitespace-nowrap">
                    {row.avgUsAqi ?? '—'} / {row.maxUsAqi ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono-tabular whitespace-nowrap">
                    {row.avgPm25 !== null ? `${row.avgPm25} µg/m³` : 'Unavailable'}
                  </td>
                  <td className="py-2.5 text-xs font-mono-tabular text-[#123D32] dark:text-[#8CE0B4]">
                    {row.bestWindow ?? 'Unavailable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
