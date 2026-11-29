import type { GeoLocation, HouseholdProfile } from '../types/breathewise.ts';

/**
 * Validates and parses latitude/longitude query parameters.
 */
export function parseCoordinates(
  rawLat: unknown,
  rawLon: unknown
): { latitude: number; longitude: number } | null {
  const lat = Number(rawLat);
  const lon = Number(rawLon);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }

  return { latitude: lat, longitude: lon };
}

/**
 * Normalizes regional scan radius to supported values (60, 120, or 200 km).
 */
export function parseRadiusKm(rawRadius: unknown): 60 | 120 | 200 {
  const value = Number(rawRadius ?? 120);
  if (value === 60 || value === 120 || value === 200) {
    return value;
  }
  return 120;
}

/**
 * Validates and trims a city search query string.
 */
export function parseCityQuery(rawQuery: unknown): string | null {
  if (typeof rawQuery !== 'string') return null;
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return null;
  }
  return trimmed;
}

/**
 * Validates an IANA timezone string or falls back to 'auto'.
 */
export function parseTimezone(rawTimezone: unknown): string {
  if (typeof rawTimezone !== 'string') return 'auto';
  const trimmed = rawTimezone.trim();
  if (trimmed.length === 0 || trimmed.length > 64) return 'auto';
  if (!/^[A-Za-z0-9_/+_-]+$/.test(trimmed)) return 'auto';
  return trimmed;
}

/**
 * Sanitizes and bounds household profile fields before sending to Gemini prompts.
 */
export function sanitizeProfile(
  input: Partial<HouseholdProfile> | undefined
): HouseholdProfile {
  const safeTime = (val: unknown, fallback: string) =>
    typeof val === 'string' && /^\d{2}:\d{2}$/.test(val.trim())
      ? val.trim()
      : fallback;

  return {
    householdSize:
      typeof input?.householdSize === 'number' &&
      Number.isFinite(input.householdSize) &&
      input.householdSize >= 1 &&
      input.householdSize <= 15
        ? Math.round(input.householdSize)
        : 3,
    hasChildren: Boolean(input?.hasChildren ?? true),
    hasOlderAdults: Boolean(input?.hasOlderAdults ?? false),
    respiratorySensitivity:
      input?.respiratorySensitivity === 'elevated' ? 'elevated' : 'standard',
    workStart: safeTime(input?.workStart, '09:00'),
    workEnd: safeTime(input?.workEnd, '17:30'),
    schoolStart: safeTime(input?.schoolStart, '08:15'),
    schoolEnd: safeTime(input?.schoolEnd, '15:15'),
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
      Number.isFinite(input.commuteMinutes) &&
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

/**
 * Type guard verifying incoming location context contains valid coordinates and name.
 */
export function isValidLocation(loc: unknown): loc is GeoLocation {
  if (!loc || typeof loc !== 'object') return false;
  const candidate = loc as Partial<GeoLocation>;
  return (
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    candidate.name.length <= 120 &&
    typeof candidate.latitude === 'number' &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    Number.isFinite(candidate.longitude) &&
    candidate.latitude >= -90 &&
    candidate.latitude <= 90 &&
    candidate.longitude >= -180 &&
    candidate.longitude <= 180
  );
}

/**
 * Filters and bounds recent conversation history turns.
 */
export function sanitizeChatHistory(
  rawHistory: unknown
): Array<{ role: 'user' | 'assistant'; text: string }> {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter(
      (item): item is { role: 'user' | 'assistant'; text: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-8)
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 1200),
    }));
}
