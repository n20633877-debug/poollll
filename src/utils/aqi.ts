import type { HourlyAirPoint, SustainableHabitType } from '../types/breathewise';

export interface AqiCategoryInfo {
  label: string;
  shortLabel: string;
  colorHex: string;
  textClass: string;
  bgTintClass: string;
  borderTintClass: string;
  summary: string;
  windowAdvice: string;
}

export function getAqiCategory(aqi: number | null | undefined): AqiCategoryInfo {
  if (aqi === null || aqi === undefined || Number.isNaN(aqi)) {
    return {
      label: 'Data Unavailable',
      shortLabel: 'Unavailable',
      colorHex: '#64748B',
      textClass: 'text-slate-600 dark:text-slate-300',
      bgTintClass: 'bg-slate-100 dark:bg-slate-800/60',
      borderTintClass: 'border-slate-200 dark:border-slate-700',
      summary: 'Live AQI measurement could not be retrieved for this location.',
      windowAdvice: 'Check local municipal air monitors before opening windows.',
    };
  }

  if (aqi <= 50) {
    return {
      label: 'Good',
      shortLabel: 'Good',
      colorHex: '#16A36A',
      textClass: 'text-[#123D32] dark:text-[#6EE7B7]',
      bgTintClass: 'bg-[#E9F7EF] dark:bg-[#16A36A]/15',
      borderTintClass: 'border-[#16A36A]/30',
      summary: 'Air quality is satisfactory with minimal pollution risk for families.',
      windowAdvice: 'Favorable outdoor conditions for natural cross-ventilation.',
    };
  }

  if (aqi <= 100) {
    return {
      label: 'Moderate',
      shortLabel: 'Moderate',
      colorHex: '#F4B942',
      textClass: 'text-[#7C580B] dark:text-[#F4B942]',
      bgTintClass: 'bg-[#F4B942]/15',
      borderTintClass: 'border-[#F4B942]/40',
      summary: 'Acceptable air quality; unusually sensitive individuals may experience mild discomfort.',
      windowAdvice: 'Brief ventilation during lower-traffic midday hours is generally suitable.',
    };
  }

  if (aqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive Risk',
      colorHex: '#EA7E3C',
      textClass: 'text-[#9A4212] dark:text-[#FDBA74]',
      bgTintClass: 'bg-[#EA7E3C]/15',
      borderTintClass: 'border-[#EA7E3C]/40',
      summary: 'Children, older adults, and people with respiratory sensitivities should limit prolonged outdoor exertion.',
      windowAdvice: 'Keep street-facing windows closed during peak traffic; run indoor HEPA filtration.',
    };
  }

  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      colorHex: '#E65B55',
      textClass: 'text-[#9E2A25] dark:text-[#FCA5A5]',
      bgTintClass: 'bg-[#E65B55]/15',
      borderTintClass: 'border-[#E65B55]/40',
      summary: 'Elevated fine particulate pollution; everyone should reduce vigorous outdoor activity.',
      windowAdvice: 'Keep exterior windows sealed and use continuous indoor air purification.',
    };
  }

  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      colorHex: '#B93848',
      textClass: 'text-[#881D2B] dark:text-[#FDA4AF]',
      bgTintClass: 'bg-[#B93848]/15',
      borderTintClass: 'border-[#B93848]/40',
      summary: 'Health alert: significant smog exposure risk across all age groups. Prioritize clean indoor air.',
      windowAdvice: 'Avoid natural window ventilation; seal drafts and run purifiers on medium-high.',
    };
  }

  return {
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    colorHex: '#7F1D2A',
    textClass: 'text-[#7F1D2A] dark:text-[#FECDD3]',
    bgTintClass: 'bg-[#7F1D2A]/15',
    borderTintClass: 'border-[#7F1D2A]/40',
    summary: 'Severe pollution episode. Stay indoors when possible and follow official local public health advisories.',
    windowAdvice: 'Do not open windows; run HEPA filtration continuously and wear well-fitted N95/FFP2 masks outdoors.',
  };
}

export function formatPollutantValue(
  value: number | null | undefined,
  unit: string,
  decimals = 1
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  return `${value.toFixed(decimals)} ${unit}`;
}

export function computeTrendFromHourly(
  hourly: HourlyAirPoint[]
): {
  direction: 'rising' | 'improving' | 'steady' | 'unavailable';
  deltaAqi: number | null;
  summary: string;
} {
  const historical = hourly.filter(
    (p) => p.kind === 'historical' && p.usAqi !== null
  );
  if (historical.length < 8) {
    return {
      direction: 'unavailable',
      deltaAqi: null,
      summary: 'Insufficient recent hourly history to compute a reliable trend.',
    };
  }

  const recentSlice = historical.slice(-6);
  const previousSlice = historical.slice(-12, -6);
  if (previousSlice.length === 0) {
    return {
      direction: 'unavailable',
      deltaAqi: null,
      summary: 'Insufficient earlier readings to compute trend direction.',
    };
  }

  const avg = (arr: HourlyAirPoint[]) =>
    arr.reduce((sum, item) => sum + (item.usAqi ?? 0), 0) / arr.length;

  const delta = Math.round(avg(recentSlice) - avg(previousSlice));

  if (delta >= 8) {
    return {
      direction: 'rising',
      deltaAqi: delta,
      summary: `AQI rose by ~${delta} points over the past 6 hours compared to the prior 6-hour window.`,
    };
  }

  if (delta <= -8) {
    return {
      direction: 'improving',
      deltaAqi: delta,
      summary: `AQI improved by ~${Math.abs(delta)} points over the past 6 hours compared to the prior 6-hour window.`,
    };
  }

  return {
    direction: 'steady',
    deltaAqi: delta,
    summary: `AQI remained relatively steady (${delta >= 0 ? `+${delta}` : delta} pts) over the past 6 hours.`,
  };
}

export const HABIT_DEFINITIONS: Record<
  SustainableHabitType,
  {
    label: string;
    defaultDistanceKm: number;
    co2KgPerKmOrUnit: number;
    unitLabel: string;
    description: string;
  }
> = {
  walk: {
    label: 'Walked instead of driving',
    defaultDistanceKm: 2.5,
    co2KgPerKmOrUnit: 0.21,
    unitLabel: 'km walked',
    description: 'Based on ~0.21 kg CO2/km average passenger car tailpipe emissions avoided.',
  },
  cycle: {
    label: 'Cycled commute or errand',
    defaultDistanceKm: 6,
    co2KgPerKmOrUnit: 0.21,
    unitLabel: 'km cycled',
    description: 'Avoids ~0.21 kg CO2/km plus local brake/exhaust particulate emissions.',
  },
  public_transit: {
    label: 'Used metro, tram, or bus',
    defaultDistanceKm: 10,
    co2KgPerKmOrUnit: 0.13,
    unitLabel: 'km by transit',
    description: 'Estimated net ~0.13 kg CO2/km savings relative to a solo gasoline car.',
  },
  carpool: {
    label: 'Shared ride / carpool',
    defaultDistanceKm: 12,
    co2KgPerKmOrUnit: 0.105,
    unitLabel: 'km carpooled',
    description: 'Splits per-passenger vehicle emissions roughly in half (~0.105 kg CO2/km saved).',
  },
  skip_trip: {
    label: 'Combined or skipped solo drive',
    defaultDistanceKm: 8,
    co2KgPerKmOrUnit: 0.21,
    unitLabel: 'km avoided',
    description: 'Eliminates cold-start engine emissions and short-trip urban NO2.',
  },
  energy_save: {
    label: 'Low-emission home heating / electric habit',
    defaultDistanceKm: 1,
    co2KgPerKmOrUnit: 1.4,
    unitLabel: 'habit actions',
    description: 'Estimated ~1.4 kg CO2 avoided per thermostat setback or wood-smoke-free day.',
  },
};

export function estimateCo2SavedKg(
  type: SustainableHabitType,
  quantity: number
): number {
  const def = HABIT_DEFINITIONS[type];
  const safeQty = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  return Number((safeQty * def.co2KgPerKmOrUnit).toFixed(2));
}
