import type { DailyAirSummary, HourlyAirPoint } from '../types/breathewise.ts';

/**
 * Safely converts unknown numeric API values while preserving missing data as null.
 */
export function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Extracts HH:MM hour label from an ISO timestamp.
 */
export function formatHourLabel(isoTime: string): string {
  const timePart = isoTime.split('T')[1] ?? '';
  return timePart.slice(0, 5) || isoTime;
}

/**
 * Formats an ISO calendar date relative to today's local date string.
 */
export function formatDayLabel(isoDate: string, todayDate: string): string {
  if (isoDate === todayDate) return 'Today';
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Aggregates hourly air quality series into daily historical/today/forecast summaries.
 */
export function buildDailySummaries(
  hourly: HourlyAirPoint[],
  todayDate: string
): DailyAirSummary[] {
  const grouped = new Map<string, HourlyAirPoint[]>();
  for (const point of hourly) {
    const dateKey = point.time.slice(0, 10);
    const list = grouped.get(dateKey) ?? [];
    list.push(point);
    grouped.set(dateKey, list);
  }

  const summaries: DailyAirSummary[] = [];
  for (const [date, points] of grouped.entries()) {
    const aqiValues = points
      .map((p) => p.usAqi)
      .filter((v): v is number => v !== null);
    const pm25Values = points
      .map((p) => p.pm25)
      .filter((v): v is number => v !== null);

    let bestWindow: string | null = null;
    const daytimePoints = points.filter((p) => {
      const hour = Number(p.label.slice(0, 2));
      return hour >= 6 && hour <= 20 && p.usAqi !== null;
    });
    if (daytimePoints.length > 0) {
      const lowest = daytimePoints.reduce((min, cur) =>
        (cur.usAqi ?? 9999) < (min.usAqi ?? 9999) ? cur : min
      );
      bestWindow = `${lowest.label} (est. AQI ${Math.round(lowest.usAqi ?? 0)})`;
    }

    const kind: DailyAirSummary['kind'] =
      date < todayDate ? 'historical' : date === todayDate ? 'today' : 'forecast';

    summaries.push({
      date,
      dayLabel: formatDayLabel(date, todayDate),
      kind,
      avgUsAqi:
        aqiValues.length > 0
          ? Math.round(aqiValues.reduce((a, b) => a + b, 0) / aqiValues.length)
          : null,
      maxUsAqi: aqiValues.length > 0 ? Math.round(Math.max(...aqiValues)) : null,
      minUsAqi: aqiValues.length > 0 ? Math.round(Math.min(...aqiValues)) : null,
      avgPm25:
        pm25Values.length > 0
          ? Number(
              (pm25Values.reduce((a, b) => a + b, 0) / pm25Values.length).toFixed(1)
            )
          : null,
      bestWindow,
    });
  }

  return summaries.sort((a, b) => a.date.localeCompare(b.date));
}
