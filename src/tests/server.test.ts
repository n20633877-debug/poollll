import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../server/app.ts';
import { TtlCache } from '../server/cache.ts';
import {
  buildEnvironmentalContext,
  parseAiChatResponse,
  parseDailyRoutineResponse,
  withExponentialBackoff,
} from '../server/gemini.ts';
import {
  fetchAirQualityAndWeather,
  fetchRegionalAirQuality,
  searchCities,
} from '../server/openMeteo.ts';
import { SlidingWindowRateLimiter } from '../server/rateLimit.ts';
import {
  isValidLocation,
  parseCityQuery,
  parseCoordinates,
  parseRadiusKm,
  parseTimezone,
  sanitizeChatHistory,
  sanitizeProfile,
} from '../server/validation.ts';
import type { GeoLocation, HouseholdProfile } from '../types/breathewise.ts';

const SAMPLE_LOCATION: GeoLocation = {
  id: 2643743,
  name: 'London',
  country: 'United Kingdom',
  latitude: 51.5085,
  longitude: -0.1257,
  timezone: 'Europe/London',
  source: 'open-meteo-geocoding',
};

const SAMPLE_PROFILE: HouseholdProfile = {
  householdSize: 3,
  hasChildren: true,
  hasOlderAdults: false,
  respiratorySensitivity: 'standard',
  workStart: '09:00',
  workEnd: '17:30',
  schoolStart: '08:15',
  schoolEnd: '15:15',
  exercisePreference: 'outdoor_morning',
  transportMode: 'public_transit',
  commuteMinutes: 30,
  customNotes: '',
};

test('TtlCache stores, expires, and bounds entries correctly', async () => {
  const cache = new TtlCache(2);
  cache.set('a', 1, 500);
  cache.set('b', 2, 500);
  assert.equal(cache.get('a'), 1);
  cache.set('c', 3, 500);
  assert.equal(cache.get('a'), null);
  assert.equal(cache.get('c'), 3);

  cache.set('short', 'val', 10);
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(cache.get('short'), null);
});

test('SlidingWindowRateLimiter enforces request limits, window resets, and key bounds', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000, 2);
  assert.deepEqual(limiter.check('ip-1', 100), { allowed: true, retryAfterSec: 0 });
  assert.deepEqual(limiter.check('ip-1', 200), { allowed: true, retryAfterSec: 0 });

  const blocked = limiter.check('ip-1', 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  // After window expires, requests are allowed again
  assert.deepEqual(limiter.check('ip-1', 1250), { allowed: true, retryAfterSec: 0 });

  // Evicts oldest key when maxKeys exceeded
  limiter.check('ip-2', 1300);
  limiter.check('ip-3', 1310);
  assert.equal(limiter.check('ip-2', 1320).allowed, true);
});

test('validation helpers parse and sanitize coordinates, queries, profiles, and chat history', () => {
  assert.deepEqual(parseCoordinates('28.61', '77.20'), {
    latitude: 28.61,
    longitude: 77.2,
  });
  assert.equal(parseCoordinates('95', '0'), null);
  assert.equal(parseCoordinates('0', '-181'), null);
  assert.equal(parseCoordinates('abc', '10'), null);

  assert.equal(parseRadiusKm('60'), 60);
  assert.equal(parseRadiusKm(200), 200);
  assert.equal(parseRadiusKm(999), 120);

  assert.equal(parseCityQuery('  Delhi  '), 'Delhi');
  assert.equal(parseCityQuery('a'), null);
  assert.equal(parseCityQuery('x'.repeat(81)), null);
  assert.equal(parseCityQuery(123), null);

  assert.equal(parseTimezone('Asia/Kolkata'), 'Asia/Kolkata');
  assert.equal(parseTimezone('bad tz!'), 'auto');
  assert.equal(parseTimezone(undefined), 'auto');

  assert.equal(isValidLocation(SAMPLE_LOCATION), true);
  assert.equal(isValidLocation({ name: '', latitude: 0, longitude: 0 }), false);
  assert.equal(isValidLocation({ name: 'Test', latitude: 99, longitude: 0 }), false);

  const profile = sanitizeProfile({
    householdSize: 99,
    respiratorySensitivity: 'elevated',
    workStart: 'invalid',
    commuteMinutes: 500,
    customNotes: '  prefer shady parks  ',
  });
  assert.equal(profile.householdSize, 3);
  assert.equal(profile.respiratorySensitivity, 'elevated');
  assert.equal(profile.workStart, '09:00');
  assert.equal(profile.commuteMinutes, 35);
  assert.equal(profile.customNotes, 'prefer shady parks');

  const history = sanitizeChatHistory([
    { role: 'user', text: 'Hi' },
    { role: 'system', text: 'Ignored role' },
    { role: 'assistant', text: '   ' },
    { role: 'assistant', text: 'Hello' },
  ]);
  assert.equal(history.length, 2);
  assert.equal(history[1]?.role, 'assistant');
});

test('gemini helpers build context, parse structured payloads, and retry transient errors', async () => {
  const unavailableCtx = JSON.parse(
    buildEnvironmentalContext(SAMPLE_LOCATION, null, SAMPLE_PROFILE)
  ) as { airQualityStatus: string };
  assert.equal(unavailableCtx.airQualityStatus, 'Unavailable right now');

  const parsedChat = parseAiChatResponse(
    JSON.stringify({
      answer: 'Current AQI is 64 in London.',
      riskLevel: 'Moderate',
      keyPollutantFocus: 'PM2.5',
      actionSteps: [
        { title: 'Walk off-arterial', detail: 'Use park paths', impact: 'Lower NO2' },
      ],
    })
  );
  assert.equal(parsedChat.riskLevel, 'Moderate');
  assert.equal(parsedChat.actionSteps.length, 1);
  assert.throws(() => parseAiChatResponse('{"answer": 42}'));

  const parsedRoutine = parseDailyRoutineResponse(
    JSON.stringify({
      headline: 'Low-exposure day',
      overallGuidance: 'Prefer midday outdoors.',
      bestOutdoorWindow: '13:00',
      blocks: [],
    }),
    'London',
    null
  );
  assert.ok(parsedRoutine.dataBasis.includes('live data unavailable'));

  let transientAttempts = 0;
  const recovered = await withExponentialBackoff(
    async () => {
      transientAttempts += 1;
      if (transientAttempts < 2) {
        throw new Error('503 Service Unavailable');
      }
      return 'ok';
    },
    2,
    5
  );
  assert.equal(recovered, 'ok');
  assert.equal(transientAttempts, 2);

  let nonRetryableAttempts = 0;
  await assert.rejects(
    () =>
      withExponentialBackoff(
        async () => {
          nonRetryableAttempts += 1;
          throw new Error('400 Bad Request');
        },
        2,
        5
      ),
    /400 Bad Request/
  );
  assert.equal(nonRetryableAttempts, 1);
});

test('openMeteo services transform mocked API payloads accurately and preserve nulls', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('geocoding-api.open-meteo.com')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 101,
              name: 'Zurich',
              country: 'Switzerland',
              admin1: 'Zurich',
              latitude: 47.3769,
              longitude: 8.5417,
              timezone: 'Europe/Zurich',
            },
          ],
        }),
        { status: 200 }
      );
    }

    const parsed = new URL(url);
    if (
      url.includes('air-quality-api.open-meteo.com') &&
      (parsed.searchParams.get('latitude') ?? '').includes(',')
    ) {
      const points = Array.from({ length: 13 }, (_, idx) => ({
        timezone: 'Europe/Zurich',
        current: {
          time: '2026-11-29T10:00',
          us_aqi: 40 + idx * 10,
          pm2_5: 10 + idx,
          pm10: 20 + idx,
          nitrogen_dioxide: idx === 0 ? null : 15 + idx,
        },
      }));
      return new Response(JSON.stringify(points), { status: 200 });
    }

    if (url.includes('air-quality-api.open-meteo.com')) {
      return new Response(
        JSON.stringify({
          latitude: 47.377,
          longitude: 8.542,
          timezone: 'Europe/Zurich',
          current: {
            time: '2026-11-29T10:00',
            us_aqi: 44,
            european_aqi: 28,
            pm2_5: 9.5,
            pm10: 16.2,
            nitrogen_dioxide: 18.4,
            sulphur_dioxide: null,
            ozone: 52.1,
            carbon_monoxide: 210,
          },
          hourly: {
            time: ['2026-11-29T09:00', '2026-11-29T10:00', '2026-11-29T11:00'],
            us_aqi: [46, 44, 38],
            pm2_5: [10.1, 9.5, 8.2],
            pm10: [17, 16.2, 14],
            nitrogen_dioxide: [19, 18.4, 15],
            ozone: [48, 52.1, 56],
            sulphur_dioxide: [null, null, null],
            carbon_monoxide: [215, 210, 198],
          },
        }),
        { status: 200 }
      );
    }

    return new Response(
      JSON.stringify({
        current: {
          time: '2026-11-29T10:00',
          temperature_2m: 6.5,
          relative_humidity_2m: 72,
          wind_speed_10m: 14.2,
          wind_direction_10m: 230,
          weather_code: 2,
        },
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  const cities = await searchCities('Zurich');
  assert.equal(cities.length, 1);
  assert.equal(cities[0]?.name, 'Zurich');

  const aq = await fetchAirQualityAndWeather(47.3769, 8.5417, 'Europe/Zurich');
  assert.equal(aq.current.usAqi, 44);
  assert.equal(aq.current.so2, null); // Preserves missing metric
  assert.equal(aq.weather.temperatureC, 6.5);
  assert.equal(aq.daily.length, 1);
  assert.ok(aq.daily[0]?.bestWindow?.includes('11:00'));

  const regional = await fetchRegionalAirQuality(47.3769, 8.5417, 60, 'Europe/Zurich');
  assert.equal(regional.radiusKm, 60);
  assert.equal(regional.points.length, 13);
  assert.equal(regional.points[0]?.no2, null);
  assert.equal(regional.points[1]?.usAqi, 50);
});

test('Express HTTP API enforces validation, security headers, and rate limiting', async (t) => {
  const originalFetch = globalThis.fetch;
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  t.after(async () => {
    globalThis.fetch = originalFetch;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  // Mock only outbound Open-Meteo fetch calls while passing local HTTP test calls through
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('open-meteo.com')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 2643743,
              name: 'London',
              country: 'United Kingdom',
              latitude: 51.5085,
              longitude: -0.1257,
            },
          ],
        }),
        { status: 200 }
      );
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  const healthJson = (await healthRes.json()) as { ok: boolean };
  assert.equal(healthJson.ok, true);

  const badGeo = await fetch(`${baseUrl}/api/geocode?q=a`);
  assert.equal(badGeo.status, 400);

  const goodGeo = await fetch(`${baseUrl}/api/geocode?q=London`);
  assert.equal(goodGeo.status, 200);
  const geoJson = (await goodGeo.json()) as { results: GeoLocation[] };
  assert.equal(geoJson.results[0]?.name, 'London');

  const badAq = await fetch(`${baseUrl}/api/air-quality?lat=999&lon=0`);
  assert.equal(badAq.status, 400);

  const badChat = await fetch(`${baseUrl}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'x', location: SAMPLE_LOCATION }),
  });
  assert.equal(badChat.status, 400);

  const badRoutine = await fetch(`${baseUrl}/api/ai/routine`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ location: { name: 'Nowhere' } }),
  });
  assert.equal(badRoutine.status, 400);

  // Verify AI route rate limiter returns 429 + Retry-After when threshold is exceeded
  const limitedApp = createApp({ aiRateLimitMax: 1 });
  const limitedServer = http.createServer(limitedApp);
  await new Promise<void>((resolve) =>
    limitedServer.listen(0, '127.0.0.1', resolve)
  );
  try {
    const limitedAddr = limitedServer.address();
    assert.ok(limitedAddr && typeof limitedAddr === 'object');
    const limitedBase = `http://127.0.0.1:${limitedAddr.port}`;
    await fetch(`${limitedBase}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'x', location: SAMPLE_LOCATION }),
    });
    const second = await fetch(`${limitedBase}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'x', location: SAMPLE_LOCATION }),
    });
    assert.equal(second.status, 429);
    assert.ok(Number(second.headers.get('retry-after')) >= 1);
  } finally {
    await new Promise<void>((resolve, reject) =>
      limitedServer.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
