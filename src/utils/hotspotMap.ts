import * as d3 from 'd3';
import { getAqiCategory } from './aqi';
import type {
  GeoLocation,
  RegionalHotspotPoint,
} from '../types/breathewise';

export type MapMetric = 'usAqi' | 'pm25' | 'pm10' | 'no2';
export type ScanRadius = 60 | 120 | 200;

export const MAP_WIDTH = 720;
export const MAP_HEIGHT = 420;

export const METRIC_META: Record<
  MapMetric,
  { label: string; unit: string; maxDomain: number }
> = {
  usAqi: { label: 'US AQI', unit: 'AQI', maxDomain: 300 },
  pm25: { label: 'PM2.5', unit: 'µg/m³', maxDomain: 150 },
  pm10: { label: 'PM10', unit: 'µg/m³', maxDomain: 250 },
  no2: { label: 'NO2', unit: 'µg/m³', maxDomain: 120 },
};

export function getMetricColor(
  point: RegionalHotspotPoint,
  metric: MapMetric
): string {
  if (metric === 'usAqi') {
    return getAqiCategory(point.usAqi).colorHex;
  }
  const value = point[metric];
  if (value === null || Number.isNaN(value)) return '#64748B';
  if (metric === 'pm25') {
    if (value <= 12) return '#16A36A';
    if (value <= 35.4) return '#F4B942';
    if (value <= 55.4) return '#EA7E3C';
    return '#E65B55';
  }
  if (metric === 'pm10') {
    if (value <= 45) return '#16A36A';
    if (value <= 100) return '#F4B942';
    if (value <= 150) return '#EA7E3C';
    return '#E65B55';
  }
  if (value <= 25) return '#16A36A';
  if (value <= 60) return '#F4B942';
  if (value <= 100) return '#EA7E3C';
  return '#E65B55';
}

export function getRiskIntensity(
  point: RegionalHotspotPoint,
  metric: MapMetric
): 'normal' | 'elevated' | 'high' {
  const value = point[metric];
  if (value === null || Number.isNaN(value)) return 'normal';
  if (metric === 'usAqi') {
    if (value >= 151) return 'high';
    if (value >= 101) return 'elevated';
    return 'normal';
  }
  if (metric === 'pm25') {
    if (value >= 55.5) return 'high';
    if (value >= 35.5) return 'elevated';
    return 'normal';
  }
  if (metric === 'pm10') {
    if (value >= 151) return 'high';
    if (value >= 101) return 'elevated';
    return 'normal';
  }
  if (value >= 101) return 'high';
  if (value >= 61) return 'elevated';
  return 'normal';
}

export interface ProjectedHotspotPoint extends RegionalHotspotPoint {
  x: number;
  y: number;
  radius: number;
  color: string;
  riskIntensity: 'normal' | 'elevated' | 'high';
}

export function computeMapGeometry(params: {
  location: GeoLocation;
  radiusKm: ScanRadius;
  points: RegionalHotspotPoint[];
  metric: MapMetric;
}) {
  const { location, radiusKm, points, metric } = params;
  const maxRadians = (radiusKm * 1.18) / 6371;
  const scale = (Math.min(MAP_WIDTH, MAP_HEIGHT) / 2 - 26) / maxRadians;

  const projection = d3
    .geoAzimuthalEquidistant()
    .rotate([-location.longitude, -location.latitude])
    .scale(scale)
    .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2]);

  const pathGenerator = d3.geoPath(projection);
  const graticuleStep = radiusKm >= 200 ? 1 : radiusKm >= 120 ? 0.5 : 0.25;
  const graticulePath =
    pathGenerator(d3.geoGraticule().step([graticuleStep, graticuleStep])()) ?? '';

  const innerKm = Math.round(radiusKm * 0.45);
  const outerKm = Math.round(radiusKm * 0.92);
  const toDeg = (km: number) => (km / 6371) * (180 / Math.PI);

  const innerRingPath =
    pathGenerator(
      d3
        .geoCircle()
        .center([location.longitude, location.latitude])
        .radius(toDeg(innerKm))()
    ) ?? '';
  const outerRingPath =
    pathGenerator(
      d3
        .geoCircle()
        .center([location.longitude, location.latitude])
        .radius(toDeg(outerKm))()
    ) ?? '';

  const radiusScale = d3
    .scaleSqrt()
    .domain([0, METRIC_META[metric].maxDomain])
    .range([11, 24])
    .clamp(true);

  const projectedPoints: ProjectedHotspotPoint[] = points.map((p) => {
    const projected = projection([p.longitude, p.latitude]) ?? [
      MAP_WIDTH / 2,
      MAP_HEIGHT / 2,
    ];
    const metricValue = p[metric];
    const radius =
      metricValue !== null && Number.isFinite(metricValue)
        ? radiusScale(metricValue)
        : 11;

    return {
      ...p,
      x: projected[0],
      y: projected[1],
      radius,
      color: getMetricColor(p, metric),
      riskIntensity: getRiskIntensity(p, metric),
    };
  });

  const outerLabelOffset =
    (Math.min(MAP_WIDTH, MAP_HEIGHT) / 2 - 26) * (0.92 / 1.18);

  return {
    graticulePath,
    innerRingPath,
    outerRingPath,
    innerKm,
    outerKm,
    outerLabelOffset,
    points: projectedPoints,
  };
}

export function summarizeRegionalPoints(points: RegionalHotspotPoint[]) {
  const valid = points.filter((p) => p.usAqi !== null);
  if (valid.length === 0) {
    return {
      peak: null as RegionalHotspotPoint | null,
      cleanest: null as RegionalHotspotPoint | null,
      avgAqi: null as number | null,
    };
  }
  const peak = valid.reduce((a, b) =>
    (b.usAqi ?? -1) > (a.usAqi ?? -1) ? b : a
  );
  const cleanest = valid.reduce((a, b) =>
    (b.usAqi ?? 9999) < (a.usAqi ?? 9999) ? b : a
  );
  const avgAqi = Math.round(
    valid.reduce((sum, p) => sum + (p.usAqi ?? 0), 0) / valid.length
  );
  return { peak, cleanest, avgAqi };
}
