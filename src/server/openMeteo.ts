import { TtlCache } from './cache.ts';
import { computeTrendFromHourly } from '../utils/aqi.ts';
import type {
  AirQualityPayload,
  DailyAirSummary,
  GeoLocation,
  HourlyAirPoint,
  RegionalAirQualityPayload,
  RegionalHotspotPoint,
} from '../types/breathewise.ts';

const geocodeCache = new TtlCache(150);
const airQualityCache = new TtlCache(150);
const regionalCache = new TtlCache(100);

const GEOCODE_TTL_MS = 30 * 60 * 1000;
const AIR_TTL_MS = 5 * 60 * 1000;

interface OpenMeteoGeocodeResult {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  population?: number;
}

export async function searchCities(query: string): Promise<GeoLocation[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2 || cleaned.length > 80) {
    return [];
  }

  const cacheKey = cleaned.toLowerCase();
  const cached = geocodeCache.get<GeoLocation[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', cleaned);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo Geocoding API responded with ${response.status}`);
  }

  const json = (await response.json()) as { results?: OpenMeteoGeocodeResult[] };
  const results: GeoLocation[] = (json.results ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    country: item.country ?? 'Unknown',
    admin1: item.admin1,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone ?? 'auto',
    population: item.population,
    source: 'open-meteo-geocoding',
  }));

  geocodeCache.set(cacheKey, results, GEOCODE_TTL_MS);
  return results;
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function formatHourLabel(isoTime: string): string {
  const timePart = isoTime.split('T')[1] ?? '';
  return timePart.slice(0, 5) || isoTime;
}

function formatDayLabel(isoDate: string, todayDate: string): string {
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

function buildDailySummaries(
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

export async function fetchAirQualityAndWeather(
  latitude: number,
  longitude: number,
  timezone = 'auto'
): Promise<AirQualityPayload> {
  const roundedLat = Number(latitude.toFixed(3));
  const roundedLon = Number(longitude.toFixed(3));
  const cacheKey = `${roundedLat},${roundedLon}`;

  const cached = airQualityCache.get<AirQualityPayload>(cacheKey);
  if (cached) {
    return {
      ...cached,
      metadata: {
        ...cached.metadata,
        cached: true,
      },
    };
  }

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', String(roundedLat));
  aqUrl.searchParams.set('longitude', String(roundedLon));
  aqUrl.searchParams.set(
    'current',
    'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set(
    'hourly',
    'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide'
  );
  aqUrl.searchParams.set('past_days', '2');
  aqUrl.searchParams.set('forecast_days', '4');
  aqUrl.searchParams.set('timezone', timezone || 'auto');

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', String(roundedLat));
  weatherUrl.searchParams.set('longitude', String(roundedLon));
  weatherUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code'
  );
  weatherUrl.searchParams.set('timezone', timezone || 'auto');

  const [aqRes, weatherRes] = await Promise.all([
    fetch(aqUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    }),
    fetch(weatherUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null),
  ]);

  if (!aqRes.ok) {
    throw new Error(`Open-Meteo Air Quality API responded with ${aqRes.status}`);
  }

  const aqJson = (await aqRes.json()) as {
    latitude: number;
    longitude: number;
    timezone?: string;
    current?: {
      time?: string;
      us_aqi?: number | null;
      european_aqi?: number | null;
      pm2_5?: number | null;
      pm10?: number | null;
      nitrogen_dioxide?: number | null;
      sulphur_dioxide?: number | null;
      ozone?: number | null;
      carbon_monoxide?: number | null;
    };
    hourly?: {
      time?: string[];
      us_aqi?: Array<number | null>;
      pm2_5?: Array<number | null>;
      pm10?: Array<number | null>;
      nitrogen_dioxide?: Array<number | null>;
      ozone?: Array<number | null>;
      sulphur_dioxide?: Array<number | null>;
      carbon_monoxide?: Array<number | null>;
    };
  };

  let weatherCurrent = {
    temperatureC: null as number | null,
    humidityPercent: null as number | null,
    windSpeedKmh: null as number | null,
    windDirectionDeg: null as number | null,
    weatherCode: null as number | null,
    time: null as string | null,
  };

  if (weatherRes && weatherRes.ok) {
    const wJson = (await weatherRes.json()) as {
      current?: {
        time?: string;
        temperature_2m?: number | null;
        relative_humidity_2m?: number | null;
        wind_speed_10m?: number | null;
        wind_direction_10m?: number | null;
        weather_code?: number | null;
      };
    };
    if (wJson.current) {
      weatherCurrent = {
        temperatureC: toNullableNumber(wJson.current.temperature_2m),
        humidityPercent: toNullableNumber(wJson.current.relative_humidity_2m),
        windSpeedKmh: toNullableNumber(wJson.current.wind_speed_10m),
        windDirectionDeg: toNullableNumber(wJson.current.wind_direction_10m),
        weatherCode: toNullableNumber(wJson.current.weather_code),
        time: wJson.current.time ?? null,
      };
    }
  }

  const currentTime = aqJson.current?.time ?? new Date().toISOString().slice(0, 16);
  const todayDate = currentTime.slice(0, 10);

  const times = aqJson.hourly?.time ?? [];
  const hourly: HourlyAirPoint[] = times.map((time, idx) => ({
    time,
    label: formatHourLabel(time),
    kind: time <= currentTime ? 'historical' : 'forecast',
    usAqi: toNullableNumber(aqJson.hourly?.us_aqi?.[idx]),
    pm25: toNullableNumber(aqJson.hourly?.pm2_5?.[idx]),
    pm10: toNullableNumber(aqJson.hourly?.pm10?.[idx]),
    no2: toNullableNumber(aqJson.hourly?.nitrogen_dioxide?.[idx]),
    o3: toNullableNumber(aqJson.hourly?.ozone?.[idx]),
    so2: toNullableNumber(aqJson.hourly?.sulphur_dioxide?.[idx]),
    co: toNullableNumber(aqJson.hourly?.carbon_monoxide?.[idx]),
  }));

  const daily = buildDailySummaries(hourly, todayDate);
  const trend = computeTrendFromHourly(hourly);

  const payload: AirQualityPayload = {
    location: {
      latitude: aqJson.latitude ?? roundedLat,
      longitude: aqJson.longitude ?? roundedLon,
      timezone: aqJson.timezone ?? timezone,
    },
    current: {
      time: currentTime,
      usAqi: toNullableNumber(aqJson.current?.us_aqi),
      europeanAqi: toNullableNumber(aqJson.current?.european_aqi),
      pm25: toNullableNumber(aqJson.current?.pm2_5),
      pm10: toNullableNumber(aqJson.current?.pm10),
      no2: toNullableNumber(aqJson.current?.nitrogen_dioxide),
      so2: toNullableNumber(aqJson.current?.sulphur_dioxide),
      o3: toNullableNumber(aqJson.current?.ozone),
      co: toNullableNumber(aqJson.current?.carbon_monoxide),
    },
    weather: weatherCurrent,
    trend,
    hourly,
    daily,
    metadata: {
      source: 'Open-Meteo Air Quality API (CAMS / regional atmospheric models)',
      weatherSource: 'Open-Meteo Weather Forecast API',
      fetchedAt: new Date().toISOString(),
      cached: false,
      notes:
        'Current and historical values represent Open-Meteo model assimilation; upcoming hours represent atmospheric forecasts. Null fields indicate unavailable parameters.',
    },
  };

  airQualityCache.set(cacheKey, payload, AIR_TTL_MS);
  return payload;
}

const COMPASS_BEARINGS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function buildRegionalSampleGrid(
  centerLat: number,
  centerLon: number,
  radiusKm: number
): Array<{
  id: string;
  label: string;
  bearing: string;
  distanceKm: number;
  isCenter: boolean;
  latitude: number;
  longitude: number;
}> {
  const earthRadiusKm = 6371;
  const latRad = (centerLat * Math.PI) / 180;
  const cosLat = Math.max(0.15, Math.cos(latRad));

  const projectOffset = (distKm: number, degClockwiseFromNorth: number) => {
    const theta = (degClockwiseFromNorth * Math.PI) / 180;
    const dLat = ((distKm * Math.cos(theta)) / earthRadiusKm) * (180 / Math.PI);
    const dLon =
      ((distKm * Math.sin(theta)) / (earthRadiusKm * cosLat)) * (180 / Math.PI);
    const lat = Math.max(-85, Math.min(85, Number((centerLat + dLat).toFixed(4))));
    let lon = centerLon + dLon;
    if (lon > 180) lon -= 360;
    if (lon < -180) lon += 360;
    return {
      latitude: lat,
      longitude: Number(lon.toFixed(4)),
    };
  };

  const points: Array<{
    id: string;
    label: string;
    bearing: string;
    distanceKm: number;
    isCenter: boolean;
    latitude: number;
    longitude: number;
  }> = [
    {
      id: 'center',
      label: 'Current Location',
      bearing: 'Center',
      distanceKm: 0,
      isCenter: true,
      latitude: Number(centerLat.toFixed(4)),
      longitude: Number(centerLon.toFixed(4)),
    },
  ];

  // Inner ring (4 cardinal bearings at ~45% radius)
  const innerKm = Math.round(radiusKm * 0.45);
  [0, 90, 180, 270].forEach((angle, idx) => {
    const bearing = COMPASS_BEARINGS[idx * 2];
    const coords = projectOffset(innerKm, angle);
    points.push({
      id: `inner-${bearing}`,
      label: `${innerKm} km ${bearing}`,
      bearing,
      distanceKm: innerKm,
      isCenter: false,
      ...coords,
    });
  });

  // Outer ring (8 bearings at ~92% radius)
  const outerKm = Math.round(radiusKm * 0.92);
  COMPASS_BEARINGS.forEach((bearing, idx) => {
    const angle = idx * 45;
    const coords = projectOffset(outerKm, angle);
    points.push({
      id: `outer-${bearing}`,
      label: `${outerKm} km ${bearing}`,
      bearing,
      distanceKm: outerKm,
      isCenter: false,
      ...coords,
    });
  });

  return points;
}

interface OpenMeteoBatchPointResponse {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  current?: {
    time?: string;
    us_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
    nitrogen_dioxide?: number | null;
  };
}

export async function fetchRegionalAirQuality(
  latitude: number,
  longitude: number,
  radiusKm = 120,
  timezone = 'auto'
): Promise<RegionalAirQualityPayload> {
  const safeRadius = [60, 120, 200].includes(radiusKm) ? radiusKm : 120;
  const roundedLat = Number(latitude.toFixed(3));
  const roundedLon = Number(longitude.toFixed(3));
  const cacheKey = `${roundedLat},${roundedLon}:${safeRadius}`;

  const cached = regionalCache.get<RegionalAirQualityPayload>(cacheKey);
  if (cached) {
    return {
      ...cached,
      metadata: {
        ...cached.metadata,
        cached: true,
      },
    };
  }

  const grid = buildRegionalSampleGrid(roundedLat, roundedLon, safeRadius);
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', grid.map((p) => p.latitude).join(','));
  url.searchParams.set('longitude', grid.map((p) => p.longitude).join(','));
  url.searchParams.set('current', 'us_aqi,pm2_5,pm10,nitrogen_dioxide');
  url.searchParams.set('timezone', timezone || 'auto');

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(
      `Open-Meteo Regional Air Quality API responded with ${response.status}`
    );
  }

  const raw = (await response.json()) as
    | OpenMeteoBatchPointResponse[]
    | OpenMeteoBatchPointResponse;
  const list = Array.isArray(raw) ? raw : [raw];

  const points: RegionalHotspotPoint[] = grid.map((node, index) => {
    const resNode = list[index];
    return {
      id: node.id,
      label: node.label,
      bearing: node.bearing,
      distanceKm: node.distanceKm,
      isCenter: node.isCenter,
      latitude: node.latitude,
      longitude: node.longitude,
      usAqi: toNullableNumber(resNode?.current?.us_aqi),
      pm25: toNullableNumber(resNode?.current?.pm2_5),
      pm10: toNullableNumber(resNode?.current?.pm10),
      no2: toNullableNumber(resNode?.current?.nitrogen_dioxide),
      observedAt: resNode?.current?.time ?? null,
    };
  });

  const payload: RegionalAirQualityPayload = {
    center: {
      latitude: roundedLat,
      longitude: roundedLon,
      timezone: list[0]?.timezone ?? timezone,
    },
    radiusKm: safeRadius,
    points,
    metadata: {
      source: 'Open-Meteo Air Quality API (13-point regional grid)',
      fetchedAt: new Date().toISOString(),
      cached: false,
    },
  };

  regionalCache.set(cacheKey, payload, AIR_TTL_MS);
  return payload;
}

