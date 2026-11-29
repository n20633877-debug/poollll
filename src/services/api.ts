import type {
  AiChatStructuredResponse,
  AirQualityPayload,
  DailyRoutinePlan,
  GeoLocation,
  HouseholdProfile,
  RegionalAirQualityPayload,
} from '../types/breathewise';

/**
 * Shared typed JSON fetch wrapper that normalizes API error responses.
 */
async function requestJson<T>(
  url: string,
  init: RequestInit | undefined,
  fallbackError: string
): Promise<T & { error?: string }> {
  const res = await fetch(url, init);
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? fallbackError);
  }
  return data;
}

/**
 * Searches cities matching the user's query via the server geocoding proxy.
 */
export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeoLocation[]> {
  const data = await requestJson<{ results?: GeoLocation[] }>(
    `/api/geocode?q=${encodeURIComponent(query.trim())}`,
    { signal },
    'Failed to search locations.'
  );
  return data.results ?? [];
}

/**
 * Fetches current, hourly, and daily air quality plus weather for a coordinate pair.
 */
export async function fetchAirQuality(
  latitude: number,
  longitude: number,
  timezone = 'auto',
  signal?: AbortSignal
): Promise<AirQualityPayload> {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    timezone,
  });
  return requestJson<AirQualityPayload>(
    `/api/air-quality?${params.toString()}`,
    { signal },
    'Failed to retrieve live air quality data.'
  );
}

/**
 * Fetches the 13-point concentric regional hotspot grid around a coordinate pair.
 */
export async function fetchRegionalAirQuality(
  latitude: number,
  longitude: number,
  radiusKm = 120,
  timezone = 'auto',
  signal?: AbortSignal
): Promise<RegionalAirQualityPayload> {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    radiusKm: String(radiusKm),
    timezone,
  });
  return requestJson<RegionalAirQualityPayload>(
    `/api/air-quality/regional?${params.toString()}`,
    { signal },
    'Failed to retrieve regional hotspot measurements.'
  );
}

/**
 * Sends a conversational environmental advice request to the Gemini-backed chat API.
 */
export async function sendAiChat(params: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<AiChatStructuredResponse> {
  const data = await requestJson<{ reply?: AiChatStructuredResponse }>(
    '/api/ai/chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    'BreatheWise AI could not complete the request.'
  );
  if (!data.reply) {
    throw new Error('BreatheWise AI could not complete the request.');
  }
  return data.reply;
}

/**
 * Requests a personalized Morning-to-Night daily routine grounded in live air forecasts.
 */
export async function generateDailyRoutine(params: {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<DailyRoutinePlan> {
  const data = await requestJson<{ routine?: DailyRoutinePlan }>(
    '/api/ai/routine',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    'Failed to generate personalized daily routine.'
  );
  if (!data.routine) {
    throw new Error('Failed to generate personalized daily routine.');
  }
  return data.routine;
}
