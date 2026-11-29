import { useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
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
import type { AirQualityPayload } from '../types/breathewise';

type HorizonFilter = 'window_48' | 'forecast_48' | 'history_48';

interface AirQualityChartsProps {
  airQuality: AirQualityPayload | null;
  loading: boolean;
}

export function AirQualityCharts({ airQuality, loading }: AirQualityChartsProps) {
  const [horizon, setHorizon] = useState<HorizonFilter>('window_48');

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

  return (
    <div className="space-y-8">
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

          <div
            role="tablist"
            aria-label="Chart time horizon"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916] self-start"
          >
            {(
              [
                ['window_48', 'Past 24h + Next 24h'],
                ['forecast_48', '48h Forecast'],
                ['history_48', '48h History'],
              ] as Array<[HorizonFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={horizon === key}
                onClick={() => setHorizon(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  horizon === key
                    ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                    : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                }`}
              >
                {label}
              </button>
            ))}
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
            <Calendar className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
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
