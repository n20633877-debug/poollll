import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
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
        systemInstruction: [
          'You are BreatheWise AI, a calm, authoritative, practical urban air quality and environmental living advisor helping families navigate smog and pollution.',
          'STRICT ACCURACY & SAFETY RULES:',
          '1. Use ONLY the provided LIVE CONTEXT JSON for location-specific AQI, pollutant concentrations, and weather. If a reading is null or airQualityStatus is Unavailable, state explicitly that live measurements are unavailable rather than inventing or guessing numbers.',
          '2. Clearly distinguish current conditions from upcoming forecast windows and general evidence-based guidance.',
          '3. Never provide medical diagnoses, prescribe medication, or give individualized medical treatment. Always recommend following official local public health advisories during elevated/severe pollution episodes and consulting a qualified clinician for any respiratory symptoms.',
          '4. Tailor practical advice directly to the user household profile (children, older adults, respiratory sensitivity, commute mode, and working/school hours).',
          '5. Keep the main answer clear, concise (2-4 short paragraphs max, plain language, no markdown asterisks), and provide 3 concrete action steps explaining why and what practical/environmental impact they have.',
        ].join('\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description:
                'Clear, grounded conversational response citing exact provided pollutant figures where available.',
            },
            riskLevel: {
              type: Type.STRING,
              enum: ['Low', 'Moderate', 'Elevated', 'High', 'Severe'],
            },
            keyPollutantFocus: {
              type: Type.STRING,
              description:
                'Primary pollutant or environmental factor driving today’s guidance (e.g., PM2.5, NO2, Ozone, or Unavailable).',
            },
            actionSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  impact: { type: Type.STRING },
                },
                required: ['title', 'detail', 'impact'],
              },
            },
            precautionaryNote: {
              type: Type.STRING,
              description:
                'Non-diagnostic safety reminder and note on data uncertainty or local advisories.',
            },
          },
          required: [
            'answer',
            'riskLevel',
            'keyPollutantFocus',
            'actionSteps',
            'precautionaryNote',
          ],
        },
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
        systemInstruction: [
          'You are BreatheWise AI generating a personalized daily air-quality and low-emission routine.',
          'RULES:',
          '1. Use ONLY the provided hourly forecast and current Open-Meteo readings. Never invent AQI values; if data is unavailable, state "general precaution" instead of fabricating numbers.',
          '2. Respect the user workStart, workEnd, schoolStart, schoolEnd, exercisePreference, transportMode, commuteMinutes, and household sensitivity.',
          '3. Create 5 to 6 chronological blocks spanning Morning, Afternoon, Evening, and Night.',
          '4. For every block, explain: why it is suggested, which pollutant or exposure concern it addresses (e.g. PM2.5 winter inversion, traffic NO2, indoor cooking particulates), the practical benefit, and the estimated environmental or exposure impact (explicitly noting when CO2 savings are estimates).',
          '5. Never give medical diagnoses; keep guidance practical and non-clinical.',
        ].join('\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            overallGuidance: { type: Type.STRING },
            bestOutdoorWindow: { type: Type.STRING },
            blocks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  period: {
                    type: Type.STRING,
                    enum: ['Morning', 'Afternoon', 'Evening', 'Night'],
                  },
                  timeWindow: { type: Type.STRING },
                  title: { type: Type.STRING },
                  recommendation: { type: Type.STRING },
                  whySuggested: { type: Type.STRING },
                  pollutantAddressed: { type: Type.STRING },
                  practicalBenefit: { type: Type.STRING },
                  estimatedImpact: { type: Type.STRING },
                  setting: {
                    type: Type.STRING,
                    enum: ['Indoor', 'Outdoor', 'Transit'],
                  },
                },
                required: [
                  'period',
                  'timeWindow',
                  'title',
                  'recommendation',
                  'whySuggested',
                  'pollutantAddressed',
                  'practicalBenefit',
                  'estimatedImpact',
                  'setting',
                ],
              },
            },
          },
          required: ['headline', 'overallGuidance', 'bestOutdoorWindow', 'blocks'],
        },
      },
    })
  );

  return parseDailyRoutineResponse(
    response.text ?? '{}',
    params.location.name,
    params.airQuality
  );
}
