import type {
  AiChatStructuredResponse,
  AirQualityPayload,
  DailyRoutinePlan,
  GeoLocation,
  HouseholdProfile,
  RegionalAirQualityPayload,
} from '../types/breathewise';

export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeoLocation[]> {
  const res = await fetch(
    `/api/geocode?q=${encodeURIComponent(query.trim())}`,
    { signal }
  );
  const data = (await res.json()) as { results?: GeoLocation[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? 'Failed to search locations.');
  }
  return data.results ?? [];
}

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
  const res = await fetch(`/api/air-quality?${params.toString()}`, { signal });
  const data = (await res.json()) as AirQualityPayload & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? 'Failed to retrieve live air quality data.');
  }
  return data;
}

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
  const res = await fetch(`/api/air-quality/regional?${params.toString()}`, {
    signal,
  });
  const data = (await res.json()) as RegionalAirQualityPayload & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      data.error ?? 'Failed to retrieve regional hotspot measurements.'
    );
  }
  return data;
}

export async function sendAiChat(params: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<AiChatStructuredResponse> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    reply?: AiChatStructuredResponse;
    error?: string;
  };
  if (!res.ok || !data.reply) {
    throw new Error(data.error ?? 'BreatheWise AI could not complete the request.');
  }
  return data.reply;
}

export async function generateDailyRoutine(params: {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
}): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    routine?: DailyRoutinePlan;
    error?: string;
  };
  if (!res.ok || !data.routine) {
    throw new Error(data.error ?? 'Failed to generate personalized daily routine.');
  }
  return data.routine;
}
