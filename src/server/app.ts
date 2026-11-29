import express, { type Express, type Request, type Response } from 'express';
import {
  askBreatheWiseAssistant,
  generatePersonalizedRoutine,
} from './gemini.ts';
import {
  fetchAirQualityAndWeather,
  fetchRegionalAirQuality,
  searchCities,
} from './openMeteo.ts';
import { SlidingWindowRateLimiter } from './rateLimit.ts';
import {
  isValidLocation,
  parseCityQuery,
  parseCoordinates,
  parseRadiusKm,
  parseTimezone,
  sanitizeChatHistory,
  sanitizeProfile,
} from './validation.ts';
import type { AirQualityPayload, HouseholdProfile } from '../types/breathewise.ts';

function toSafeClientError(error: unknown, fallback: string): { status: number; message: string } {
  if (error instanceof Error) {
    if (error.message.includes('GEMINI_API_KEY')) {
      return { status: 503, message: 'AI service configuration is currently unavailable.' };
    }
    if (error.message.includes('Open-Meteo')) {
      return { status: 502, message: error.message };
    }
    return { status: 500, message: fallback };
  }
  return { status: 500, message: fallback };
}

export interface CreateAppOptions {
  aiRateLimitMax?: number;
}

/**
 * Builds the configured Express application with security headers, validation, and API routes.
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const aiRateLimiter = new SlidingWindowRateLimiter(
    options.aiRateLimitMax ?? 25,
    60_000
  );

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'breathewise-api' });
  });

  app.get('/api/geocode', async (req: Request, res: Response) => {
    const query = parseCityQuery(req.query.q);
    if (!query) {
      res.status(400).json({ error: 'Search query must be between 2 and 80 characters.' });
      return;
    }

    try {
      const results = await searchCities(query);
      res.json({ results });
    } catch (error) {
      const safe = toSafeClientError(error, 'Failed to search locations.');
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.get('/api/air-quality', async (req: Request, res: Response) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    try {
      const timezone = parseTimezone(req.query.timezone);
      const data = await fetchAirQualityAndWeather(
        coords.latitude,
        coords.longitude,
        timezone
      );
      res.json(data);
    } catch (error) {
      const safe = toSafeClientError(error, 'Failed to retrieve air quality data.');
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.get('/api/air-quality/regional', async (req: Request, res: Response) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    try {
      const radiusKm = parseRadiusKm(req.query.radiusKm);
      const timezone = parseTimezone(req.query.timezone);
      const data = await fetchRegionalAirQuality(
        coords.latitude,
        coords.longitude,
        radiusKm,
        timezone
      );
      res.json(data);
    } catch (error) {
      const safe = toSafeClientError(
        error,
        'Failed to retrieve regional air quality hotspots.'
      );
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.use('/api/ai', (req: Request, res: Response, next) => {
    const clientKey = req.ip || 'local';
    const check = aiRateLimiter.check(clientKey);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({
        error: `Too many AI requests. Please wait ${check.retryAfterSec}s before trying again.`,
      });
      return;
    }
    next();
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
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

    try {
      const reply = await askBreatheWiseAssistant({
        question,
        history: sanitizeChatHistory(body.history),
        location: body.location,
        airQuality: body.airQuality ?? null,
        profile: sanitizeProfile(body.profile),
      });
      res.json({ reply });
    } catch (error) {
      const safe = toSafeClientError(error, 'BreatheWise AI could not complete the request.');
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.post('/api/ai/routine', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      location?: unknown;
      airQuality?: AirQualityPayload | null;
      profile?: Partial<HouseholdProfile>;
    };

    if (!isValidLocation(body.location)) {
      res.status(400).json({ error: 'Valid location context is required.' });
      return;
    }

    try {
      const routine = await generatePersonalizedRoutine({
        location: body.location,
        airQuality: body.airQuality ?? null,
        profile: sanitizeProfile(body.profile),
      });
      res.json({ routine });
    } catch (error) {
      const safe = toSafeClientError(
        error,
        'Failed to generate personalized daily routine.'
      );
      res.status(safe.status).json({ error: safe.message });
    }
  });

  return app;
}
