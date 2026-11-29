import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ErrorBoundary } from '../components/ErrorBoundary.tsx';
import { PollutantGrid } from '../components/PollutantGrid.tsx';
import { ToastContainer } from '../components/Toast.tsx';
import { CommunityPage } from '../pages/CommunityPage.tsx';
import { IndoorAirPage } from '../pages/IndoorAirPage.tsx';
import { LandingPage } from '../pages/LandingPage.tsx';
import type { AirQualityPayload, GeoLocation } from '../types/breathewise.ts';

const DEMO_LOCATION: GeoLocation = {
  id: 1,
  name: 'Lahore',
  country: 'Pakistan',
  latitude: 31.5204,
  longitude: 74.3587,
  timezone: 'Asia/Karachi',
  source: 'preset',
};

const DEMO_AIR_QUALITY: AirQualityPayload = {
  location: {
    latitude: 31.5204,
    longitude: 74.3587,
    timezone: 'Asia/Karachi',
  },
  current: {
    time: '2026-11-29T09:00',
    usAqi: 182,
    europeanAqi: 96,
    pm25: 94.2,
    pm10: 148.5,
    no2: 41.3,
    so2: null,
    o3: 33.8,
    co: 680,
  },
  weather: {
    temperatureC: 17.5,
    humidityPercent: 64,
    windSpeedKmh: 5.4,
    windDirectionDeg: 290,
    weatherCode: 45,
    time: '2026-11-29T09:00',
  },
  trend: {
    direction: 'rising',
    deltaAqi: 24,
    summary: 'Up 24 AQI points vs prior 6 hours',
  },
  hourly: [],
  daily: [],
  metadata: {
    source: 'Open-Meteo Air Quality API',
    weatherSource: 'Open-Meteo Weather Forecast API',
    fetchedAt: '2026-11-29T09:05:00Z',
    cached: false,
    notes: 'Model assimilation & forecasts',
  },
};

test('PollutantGrid displays measured pollutants and labels missing values Unavailable', () => {
  const html = renderToStaticMarkup(
    createElement(PollutantGrid, {
      airQuality: DEMO_AIR_QUALITY,
      loading: false,
    })
  );

  assert.ok(html.includes('94.2 µg/m³'));
  assert.ok(html.includes('148.5 µg/m³'));
  assert.ok(html.includes('Unavailable')); // SO2 is null
  assert.ok(html.includes('aria-label="Measured pollutant concentrations"'));
});

test('LandingPage renders hero headline, live AQI preview, and problem/solution sections', () => {
  const html = renderToStaticMarkup(
    createElement(LandingPage, {
      location: DEMO_LOCATION,
      airQuality: DEMO_AIR_QUALITY,
      loading: false,
      onSelectLocation: () => {},
      onRefresh: () => {},
      onNavigate: () => {},
    })
  );

  assert.ok(html.includes('Breathe Better.'));
  assert.ok(html.includes('Check My Air Quality'));
  assert.ok(html.includes('Explore AI Assistant'));
  assert.ok(html.includes('Lahore'));
  assert.ok(html.includes('182'));
});

test('IndoorAirPage renders room tablist and CADR calculator cleanly', () => {
  const html = renderToStaticMarkup(
    createElement(IndoorAirPage, {
      location: DEMO_LOCATION,
      airQuality: DEMO_AIR_QUALITY,
      onNotify: () => {},
    })
  );

  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('role="tab"'));
  assert.ok(html.includes('Bedroom'));
  assert.ok(html.includes('Air Purifier Sizing Calculator'));
});

test('CommunityPage renders search controls, category tabs, and educational guides', () => {
  const html = renderToStaticMarkup(
    createElement(CommunityPage, {
      location: DEMO_LOCATION,
      onNotify: () => {},
    })
  );

  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('Neighborhood Challenges &amp; Clean-Air Education'));
  assert.ok(html.includes('Understanding PM2.5 vs. PM10 During Winter Inversions'));
});

test('ToastContainer renders accessible status live region and dismiss button', () => {
  const emptyHtml = renderToStaticMarkup(
    createElement(ToastContainer, { toasts: [], onDismiss: () => {} })
  );
  assert.equal(emptyHtml, '');

  const html = renderToStaticMarkup(
    createElement(ToastContainer, {
      toasts: [{ id: 't1', message: 'Location updated', tone: 'success' }],
      onDismiss: () => {},
    })
  );
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('Location updated'));
});

test('ErrorBoundary renders children when no error is thrown', () => {
  const html = renderToStaticMarkup(
    createElement(
      ErrorBoundary,
      null,
      createElement('div', null, 'Safe child view')
    )
  );
  assert.ok(html.includes('Safe child view'));
});
