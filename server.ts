import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  fetchAirQualityAndWeather,
  fetchRegionalAirQuality,
  searchCities,
} from './src/server/openMeteo.ts';
import {
  askBreatheWiseAssistant,
  generatePersonalizedRoutine,
} from './src/server/gemini.ts';
import type {
  AirQualityPayload,
  GeoLocation,
  HouseholdProfile,
} from './src/types/breathewise.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'breathewise-api' });
});

app.get('/api/geocode', async (req, res) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (query.length < 2 || query.length > 80) {
      res.status(400).json({ error: 'Search query must be between 2 and 80 characters.' });
      return;
    }
    const results = await searchCities(query);
    res.json({ results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to search locations.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/air-quality', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const timezone =
      typeof req.query.timezone === 'string' && req.query.timezone.length <= 64
        ? req.query.timezone
        : 'auto';

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    const data = await fetchAirQualityAndWeather(lat, lon, timezone);
    res.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to retrieve air quality data.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/air-quality/regional', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const rawRadius = Number(req.query.radiusKm ?? 120);
    const radiusKm = [60, 120, 200].includes(rawRadius) ? rawRadius : 120;
    const timezone =
      typeof req.query.timezone === 'string' && req.query.timezone.length <= 64
        ? req.query.timezone
        : 'auto';

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    const data = await fetchRegionalAirQuality(lat, lon, radiusKm, timezone);
    res.json(data);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to retrieve regional air quality hotspots.';
    res.status(502).json({ error: message });
  }
});

function sanitizeProfile(input: Partial<HouseholdProfile> | undefined): HouseholdProfile {
  const safeString = (val: unknown, fallback: string, maxLen = 40) =>
    typeof val === 'string' && val.trim().length > 0
      ? val.trim().slice(0, maxLen)
      : fallback;

  return {
    householdSize:
      typeof input?.householdSize === 'number' &&
      input.householdSize >= 1 &&
      input.householdSize <= 15
        ? Math.round(input.householdSize)
        : 3,
    hasChildren: Boolean(input?.hasChildren ?? true),
    hasOlderAdults: Boolean(input?.hasOlderAdults ?? false),
    respiratorySensitivity:
      input?.respiratorySensitivity === 'elevated' ? 'elevated' : 'standard',
    workStart: safeString(input?.workStart, '09:00', 10),
    workEnd: safeString(input?.workEnd, '17:30', 10),
    schoolStart: safeString(input?.schoolStart, '08:15', 10),
    schoolEnd: safeString(input?.schoolEnd, '15:15', 10),
    exercisePreference:
      input?.exercisePreference === 'outdoor_morning' ||
      input?.exercisePreference === 'outdoor_evening' ||
      input?.exercisePreference === 'indoor_flexible'
        ? input.exercisePreference
        : 'outdoor_morning',
    transportMode:
      input?.transportMode === 'car_solo' ||
      input?.transportMode === 'public_transit' ||
      input?.transportMode === 'cycling' ||
      input?.transportMode === 'walking' ||
      input?.transportMode === 'hybrid_carpool'
        ? input.transportMode
        : 'public_transit',
    commuteMinutes:
      typeof input?.commuteMinutes === 'number' &&
      input.commuteMinutes >= 0 &&
      input.commuteMinutes <= 240
        ? Math.round(input.commuteMinutes)
        : 35,
    customNotes:
      typeof input?.customNotes === 'string'
        ? input.customNotes.trim().slice(0, 300)
        : '',
  };
}

function isValidLocation(loc: unknown): loc is GeoLocation {
  if (!loc || typeof loc !== 'object') return false;
  const candidate = loc as Partial<GeoLocation>;
  return (
    typeof candidate.name === 'string' &&
    candidate.name.length > 0 &&
    typeof candidate.latitude === 'number' &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    Number.isFinite(candidate.longitude)
  );
}

app.post('/api/ai/chat', async (req, res) => {
  try {
    const body = req.body as {
      question?: unknown;
      history?: unknown;
      location?: unknown;
      airQuality?: AirQualityPayload | null;
      profile?: Partial<HouseholdProfile>;
    };

    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    if (question.length < 2 || question.length > 1000) {
      res
        .status(400)
        .json({ error: 'Please enter a question between 2 and 1000 characters.' });
      return;
    }

    if (!isValidLocation(body.location)) {
      res.status(400).json({ error: 'Valid location context is required.' });
      return;
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is { role: 'user' | 'assistant'; text: string } =>
              Boolean(item) &&
              typeof item === 'object' &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.text === 'string'
          )
          .slice(-8)
      : [];

    const profile = sanitizeProfile(body.profile);
    const reply = await askBreatheWiseAssistant({
      question,
      history,
      location: body.location,
      airQuality: body.airQuality ?? null,
      profile,
    });

    res.json({ reply });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'BreatheWise AI failed to respond.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/routine', async (req, res) => {
  try {
    const body = req.body as {
      location?: unknown;
      airQuality?: AirQualityPayload | null;
      profile?: Partial<HouseholdProfile>;
    };

    if (!isValidLocation(body.location)) {
      res.status(400).json({ error: 'Valid location context is required.' });
      return;
    }

    const profile = sanitizeProfile(body.profile);
    const routine = await generatePersonalizedRoutine({
      location: body.location,
      airQuality: body.airQuality ?? null,
      profile,
    });

    res.json({ routine });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to generate personalized routine.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BreatheWise server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BreatheWise server:', err);
  process.exit(1);
});
