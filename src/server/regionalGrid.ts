import { toNullableNumber } from './airQualityTransforms.ts';
import { TtlCache } from './cache.ts';
import type {
  RegionalAirQualityPayload,
  RegionalHotspotPoint,
} from '../types/breathewise.ts';

const regionalCache = new TtlCache(100);
const AIR_TTL_MS = 5 * 60 * 1000;
const EARTH_RADIUS_KM = 6371;
const COMPASS_BEARINGS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export interface RegionalGridNode {
  id: string;
  label: string;
  bearing: string;
  distanceKm: number;
  isCenter: boolean;
  latitude: number;
  longitude: number;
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


function projectOffset(
  centerLat: number,
  centerLon: number,
  distKm: number,
  degClockwiseFromNorth: number
): { latitude: number; longitude: number } {
  const latRad = (centerLat * Math.PI) / 180;
  const cosLat = Math.max(0.15, Math.cos(latRad));
  const theta = (degClockwiseFromNorth * Math.PI) / 180;

  const dLat = ((distKm * Math.cos(theta)) / EARTH_RADIUS_KM) * (180 / Math.PI);
  const dLon =
    ((distKm * Math.sin(theta)) / (EARTH_RADIUS_KM * cosLat)) * (180 / Math.PI);
  const latitude = Math.max(
    -85,
    Math.min(85, Number((centerLat + dLat).toFixed(4)))
  );

  let lon = centerLon + dLon;
  if (lon > 180) lon -= 360;
  if (lon < -180) lon += 360;

  return {
    latitude,
    longitude: Number(lon.toFixed(4)),
  };
}

/**
 * Generates a 13-point concentric geographic grid around a center coordinate.
 */
export function buildRegionalSampleGrid(
  centerLat: number,
  centerLon: number,
  radiusKm: number
): RegionalGridNode[] {
  const points: RegionalGridNode[] = [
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

  const innerKm = Math.round(radiusKm * 0.45);
  [0, 90, 180, 270].forEach((angle, idx) => {
    const bearing = COMPASS_BEARINGS[idx * 2] ?? 'N';
    const coords = projectOffset(centerLat, centerLon, innerKm, angle);
    points.push({
      id: `inner-${bearing}`,
      label: `${innerKm} km ${bearing}`,
      bearing,
      distanceKm: innerKm,
      isCenter: false,
      ...coords,
    });
  });

  const outerKm = Math.round(radiusKm * 0.92);
  COMPASS_BEARINGS.forEach((bearing, idx) => {
    const coords = projectOffset(centerLat, centerLon, outerKm, idx * 45);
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

/**
 * Queries Open-Meteo in a single batched multi-coordinate request for regional hotspots.
 */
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
