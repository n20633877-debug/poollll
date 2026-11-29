import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  CHAT_RESPONSE_SCHEMA,
  CHAT_SYSTEM_INSTRUCTION,
  ROUTINE_RESPONSE_SCHEMA,
  ROUTINE_SYSTEM_INSTRUCTION,
} from './geminiSchemas.ts';
import type {
  AiChatStructuredResponse,
  AirQualityPayload,
  DailyRoutinePlan,
  GeoLocation,
  HouseholdProfile,
} from '../types/breathewise.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableGeminiError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

/**
 * Retries transient upstream Gemini errors with bounded exponential backoff.
 */
export async function withExponentialBackoff<T>(
  operation: () => Promise<T>,
  maxRetries = 2,
  baseDelayMs = 350
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableGeminiError(err)) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt);
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export function buildEnvironmentalContext(
  location: GeoLocation,
  airQuality: AirQualityPayload | null,
  profile: HouseholdProfile
): string {
  if (!airQuality) {
    return JSON.stringify({
      location: {
        name: location.name,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
      },
      airQualityStatus: 'Unavailable right now',
      householdProfile: profile,
    });
  }

  const next24h = airQuality.hourly
    .filter((h) => h.kind === 'forecast')
    .slice(0, 24)
    .map((h) => ({
      time: h.time,
      usAqi: h.usAqi,
      pm25: h.pm25,
      no2: h.no2,
      o3: h.o3,
    }));

  return JSON.stringify({
    location: {
      name: location.name,
      admin1: location.admin1 ?? null,
      country: location.country,
      timezone: airQuality.location.timezone,
    },
    currentMeasurements: {
      observedAt: airQuality.current.time,
      usAqi: airQuality.current.usAqi,
      europeanAqi: airQuality.current.europeanAqi,
      pm25_ug_m3: airQuality.current.pm25,
      pm10_ug_m3: airQuality.current.pm10,
      no2_ug_m3: airQuality.current.no2,
      so2_ug_m3: airQuality.current.so2,
      o3_ug_m3: airQuality.current.o3,
      co_ug_m3: airQuality.current.co,
      source: airQuality.metadata.source,
    },
    weather: airQuality.weather,
    trend: airQuality.trend,
    next24hForecast: next24h,
    householdProfile: profile,
  });
}

export function parseAiChatResponse(rawText: string): AiChatStructuredResponse {
  const parsed = JSON.parse(rawText.trim()) as Partial<AiChatStructuredResponse>;
  if (typeof parsed.answer !== 'string' || !Array.isArray(parsed.actionSteps)) {
    throw new Error('Malformed structured response from BreatheWise AI.');
  }
  return {
    answer: parsed.answer,
    riskLevel: parsed.riskLevel ?? 'Moderate',
    keyPollutantFocus: parsed.keyPollutantFocus ?? 'PM2.5',
    actionSteps: parsed.actionSteps,
    precautionaryNote:
      parsed.precautionaryNote ??
      'General environmental guidance only; follow official local air quality advisories.',
  };
}

export function parseDailyRoutineResponse(
  rawText: string,
  locationName: string,
  airQuality: AirQualityPayload | null
): DailyRoutinePlan {
  const parsed = JSON.parse(rawText.trim()) as Partial<
    Omit<DailyRoutinePlan, 'generatedAt' | 'dataBasis'>
  >;
  if (typeof parsed.headline !== 'string' || !Array.isArray(parsed.blocks)) {
    throw new Error('Malformed routine schedule from BreatheWise AI.');
  }
  return {
    headline: parsed.headline,
    overallGuidance: parsed.overallGuidance ?? '',
    bestOutdoorWindow: parsed.bestOutdoorWindow ?? 'Check hourly forecast',
    blocks: parsed.blocks,
    generatedAt: new Date().toISOString(),
    dataBasis: airQuality
      ? `Grounded in Open-Meteo forecast & current readings for ${locationName} (${airQuality.current.time})`
      : `General precautionary guidance for ${locationName} (live data unavailable)`,
  };
}

/**
 * Answers a user air-quality question using live Open-Meteo context and household profile.
 */
export async function askBreatheWiseAssistant(params: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<AiChatStructuredResponse> {
  const ai = getGeminiClient();
  const contextJson = buildEnvironmentalContext(
    params.location,
    params.airQuality,
    params.profile
  );

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'BreatheWise AI'}: ${m.text}`)
    .join('\n');

  const prompt = [
    'LIVE CONTEXT JSON (authoritative — never invent readings outside this data):',
    contextJson,
    historyText ? `\nRECENT CONVERSATION:\n${historyText}` : '',
    `\nUSER QUESTION:\n${params.question}`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await withExponentialBackoff(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: CHAT_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: CHAT_RESPONSE_SCHEMA,
      },
    })
  );

  return parseAiChatResponse(response.text ?? '{}');
}

/**
 * Generates a personalized Morning-to-Night daily schedule grounded in hourly Open-Meteo forecasts.
 */
export async function generatePersonalizedRoutine(params: {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<DailyRoutinePlan> {
  const ai = getGeminiClient();
  const contextJson = buildEnvironmentalContext(
    params.location,
    params.airQuality,
    params.profile
  );

  const response = await withExponentialBackoff(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Generate a personalized Morning-to-Night low-emission family routine grounded in this live context:\n${contextJson}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: ROUTINE_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: ROUTINE_RESPONSE_SCHEMA,
      },
    })
  );

  return parseDailyRoutineResponse(
    response.text ?? '{}',
    params.location.name,
    params.airQuality
  );
}
