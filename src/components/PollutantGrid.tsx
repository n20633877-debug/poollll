import { formatPollutantValue } from '../utils/aqi';
import type { AirQualityPayload } from '../types/breathewise';

interface PollutantGridProps {
  airQuality: AirQualityPayload | null;
  loading: boolean;
}

export function PollutantGrid({ airQuality, loading }: PollutantGridProps) {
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
  );
}
