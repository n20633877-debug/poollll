import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRecommendedCadr, ROOM_GUIDES } from '../data/indoorGuides.ts';
import { buildRegionalSampleGrid } from '../server/openMeteo.ts';
import type {
  GeoLocation,
  HourlyAirPoint,
  RegionalHotspotPoint,
} from '../types/breathewise.ts';
import {
  computeTrendFromHourly,
  estimateCo2SavedKg,
  formatPollutantValue,
  getAqiCategory,
} from '../utils/aqi.ts';
import {
  computeMapGeometry,
  getMetricColor,
  getRiskIntensity,
  MAP_HEIGHT,
  MAP_WIDTH,
  summarizeRegionalPoints,
} from '../utils/hotspotMap.ts';

test('getAqiCategory maps EPA thresholds and unavailable states accurately', () => {
  assert.equal(getAqiCategory(null).label, 'Data Unavailable');
  assert.equal(getAqiCategory(Number.NaN).label, 'Data Unavailable');
  assert.equal(getAqiCategory(32).label, 'Good');
  assert.equal(getAqiCategory(85).label, 'Moderate');
  assert.equal(getAqiCategory(135).label, 'Unhealthy for Sensitive Groups');
  assert.equal(getAqiCategory(178).label, 'Unhealthy');
  assert.equal(getAqiCategory(240).label, 'Very Unhealthy');
  assert.equal(getAqiCategory(340).label, 'Hazardous');
});

test('formatPollutantValue never fabricates missing readings', () => {
  assert.equal(formatPollutantValue(null, 'µg/m³'), 'Unavailable');
  assert.equal(formatPollutantValue(undefined, 'µg/m³'), 'Unavailable');
  assert.equal(formatPollutantValue(Number.NaN, 'µg/m³'), 'Unavailable');
  assert.equal(formatPollutantValue(42.36, 'µg/m³'), '42.4 µg/m³');
});

test('computeTrendFromHourly identifies rising, improving, steady, and unavailable trajectories', () => {
  const makePoints = (values: number[]): HourlyAirPoint[] =>
    values.map((v, i) => ({
      time: `2026-11-29T${String(i).padStart(2, '0')}:00`,
      label: `${String(i).padStart(2, '0')}:00`,
      kind: 'historical',
      usAqi: v,
      pm25: null,
      pm10: null,
      no2: null,
      o3: null,
      so2: null,
      co: null,
    }));

  const rising = computeTrendFromHourly(
    makePoints([60, 62, 65, 64, 66, 68, 95, 102, 110, 118, 125, 130])
  );
  assert.equal(rising.direction, 'rising');
  assert.ok((rising.deltaAqi ?? 0) > 20);

  const improving = computeTrendFromHourly(
    makePoints([150, 148, 145, 140, 138, 135, 105, 98, 92, 88, 84, 80])
  );
  assert.equal(improving.direction, 'improving');
  assert.ok((improving.deltaAqi ?? 0) < -20);

  const steady = computeTrendFromHourly(
    makePoints([75, 76, 75, 74, 75, 76, 75, 76, 77, 76, 75, 76])
  );
  assert.equal(steady.direction, 'steady');

  const insufficient = computeTrendFromHourly(makePoints([50, 52, 54]));
  assert.equal(insufficient.direction, 'unavailable');
});

test('estimateCo2SavedKg calculates deterministic savings and handles bad inputs safely', () => {
  assert.equal(estimateCo2SavedKg('walk', 10), 2.1);
  assert.equal(estimateCo2SavedKg('cycle', 10), 2.1);
  assert.equal(estimateCo2SavedKg('public_transit', 10), 1.3);
  assert.equal(estimateCo2SavedKg('carpool', 10), 1.05);
  assert.equal(estimateCo2SavedKg('skip_trip', 10), 2.1);
  assert.equal(estimateCo2SavedKg('energy_save', 2), 2.8);
  assert.equal(estimateCo2SavedKg('cycle', -5), 0);
  assert.equal(estimateCo2SavedKg('carpool', Number.NaN), 0);
});

test('calculateRecommendedCadr enforces safe minimum room bounds and computes CADR', () => {
  const normal = calculateRecommendedCadr(5, 4, 3);
  assert.equal(normal.volumeM3, 60);
  assert.equal(normal.cadrM3h, 288);
  assert.equal(normal.cadrCfm, 170);

  const clamped = calculateRecommendedCadr(-4, 0, 1);
  assert.equal(clamped.volumeM3, 2); // 1 * 1 * 2
  assert.ok(clamped.cadrM3h >= 10);
});

test('ROOM_GUIDES adapts ventilation advice when outdoor AQI exceeds thresholds', () => {
  const severeTip = ROOM_GUIDES.bedroom.ventilationTip(168);
  assert.ok(severeTip.includes('168'));
  assert.ok(severeTip.toLowerCase().includes('closed'));

  const cleanTip = ROOM_GUIDES.bedroom.ventilationTip(42);
  assert.ok(cleanTip.toLowerCase().includes('15–20 minutes'));
});

test('buildRegionalSampleGrid generates 13 valid concentric points around center', () => {
  const grid = buildRegionalSampleGrid(28.6139, 77.209, 120);
  assert.equal(grid.length, 13);
  assert.equal(grid[0]?.isCenter, true);
  assert.equal(grid[0]?.distanceKm, 0);
  const innerPoints = grid.filter((p) => p.id.startsWith('inner-'));
  const outerPoints = grid.filter((p) => p.id.startsWith('outer-'));
  assert.equal(innerPoints.length, 4);
  assert.equal(outerPoints.length, 8);
  for (const pt of grid) {
    assert.ok(pt.latitude >= -85 && pt.latitude <= 85);
    assert.ok(pt.longitude >= -180 && pt.longitude <= 180);
  }
});

test('hotspotMap utilities project coordinates, classify risks, and summarize regional points', () => {
  const centerLoc: GeoLocation = {
    id: 1,
    name: 'New Delhi',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    source: 'preset',
  };

  const samplePoints: RegionalHotspotPoint[] = [
    {
      id: 'center',
      label: 'Current Location',
      bearing: 'Center',
      distanceKm: 0,
      isCenter: true,
      latitude: 28.6139,
      longitude: 77.209,
      usAqi: 185,
      pm25: 92.4,
      pm10: 165,
      no2: 68,
      observedAt: '2026-11-29T10:00',
    },
    {
      id: 'outer-N',
      label: '110 km N',
      bearing: 'N',
      distanceKm: 110,
      isCenter: false,
      latitude: 29.603,
      longitude: 77.209,
      usAqi: 64,
      pm25: 18.2,
      pm10: 42,
      no2: 19,
      observedAt: '2026-11-29T10:00',
    },
    {
      id: 'outer-S',
      label: '110 km S',
      bearing: 'S',
      distanceKm: 110,
      isCenter: false,
      latitude: 27.624,
      longitude: 77.209,
      usAqi: null,
      pm25: null,
      pm10: null,
      no2: null,
      observedAt: null,
    },
  ];

  assert.equal(getRiskIntensity(samplePoints[0]!, 'usAqi'), 'high');
  assert.equal(getRiskIntensity(samplePoints[0]!, 'no2'), 'elevated');
  assert.equal(getRiskIntensity(samplePoints[1]!, 'usAqi'), 'normal');
  assert.equal(getRiskIntensity(samplePoints[2]!, 'pm25'), 'normal');
  assert.equal(getMetricColor(samplePoints[2]!, 'pm25'), '#64748B');

  const geometry = computeMapGeometry({
    location: centerLoc,
    radiusKm: 120,
    points: samplePoints,
    metric: 'usAqi',
  });

  assert.equal(geometry.innerKm, 54);
  assert.equal(geometry.outerKm, 110);
  assert.ok(geometry.innerRingPath.length > 0);
  assert.ok(geometry.outerRingPath.length > 0);
  assert.equal(geometry.points.length, 3);
  assert.ok(Math.abs(geometry.points[0]!.x - MAP_WIDTH / 2) < 1);
  assert.ok(Math.abs(geometry.points[0]!.y - MAP_HEIGHT / 2) < 1);
  assert.ok(geometry.points[1]!.y < geometry.points[0]!.y); // North is up

  const summary = summarizeRegionalPoints(samplePoints);
  assert.equal(summary.peak?.id, 'center');
  assert.equal(summary.cleanest?.id, 'outer-N');
  assert.equal(summary.avgAqi, 125); // (185 + 64) / 2 rounded

  const emptySummary = summarizeRegionalPoints([samplePoints[2]!]);
  assert.equal(emptySummary.peak, null);
  assert.equal(emptySummary.cleanest, null);
  assert.equal(emptySummary.avgAqi, null);
});
