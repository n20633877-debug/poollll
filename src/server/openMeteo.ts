import {
  buildDailySummaries,
  formatHourLabel,
  toNullableNumber,
} from './airQualityTransforms.ts';
import { TtlCache } from './cache.ts';
import { computeTrendFromHourly } from '../utils/aqi.ts';
import type {
  AirQualityPayload,
  GeoLocation,
  HourlyAirPoint,
} from '../types/breathewise.ts';

const geocodeCache = new TtlCache(150);
const airQualityCache = new TtlCache(150);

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

export {
  buildRegionalSampleGrid,
  fetchRegionalAirQuality,
} from './regionalGrid.ts';


