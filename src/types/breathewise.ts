export type AppView =
  | 'landing'
  | 'dashboard'
  | 'assistant'
  | 'routine'
  | 'indoor'
  | 'impact'
  | 'community';

export interface GeoLocation {
  id: number | string;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population?: number;
  source: 'open-meteo-geocoding' | 'browser-geolocation' | 'preset';
}

export interface PollutantReadings {
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  co: number | null;
}

export interface HourlyAirPoint {
  time: string;
  label: string;
  kind: 'historical' | 'forecast';
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  so2: number | null;
  co: number | null;
}

export interface DailyAirSummary {
  date: string;
  dayLabel: string;
  kind: 'historical' | 'today' | 'forecast';
  avgUsAqi: number | null;
  maxUsAqi: number | null;
  minUsAqi: number | null;
  avgPm25: number | null;
  bestWindow: string | null;
}

export interface WeatherCurrent {
  temperatureC: number | null;
  humidityPercent: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
  time: string | null;
}

export interface AirQualityPayload {
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: PollutantReadings & {
    time: string;
  };
  weather: WeatherCurrent;
  trend: {
    direction: 'rising' | 'improving' | 'steady' | 'unavailable';
    deltaAqi: number | null;
    summary: string;
  };
  hourly: HourlyAirPoint[];
  daily: DailyAirSummary[];
  metadata: {
    source: string;
    weatherSource: string;
    fetchedAt: string;
    cached: boolean;
    notes: string;
  };
}

export interface RegionalHotspotPoint {
  id: string;
  label: string;
  bearing: string;
  distanceKm: number;
  isCenter: boolean;
  latitude: number;
  longitude: number;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  observedAt: string | null;
}

export interface RegionalAirQualityPayload {
  center: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
  radiusKm: number;
  points: RegionalHotspotPoint[];
  metadata: {
    source: string;
    fetchedAt: string;
    cached: boolean;
  };
}

export interface HouseholdProfile {
  householdSize: number;
  hasChildren: boolean;
  hasOlderAdults: boolean;
  respiratorySensitivity: 'standard' | 'elevated';
  workStart: string;
  workEnd: string;
  schoolStart: string;
  schoolEnd: string;
  exercisePreference: 'outdoor_morning' | 'outdoor_evening' | 'indoor_flexible';
  transportMode: 'car_solo' | 'public_transit' | 'cycling' | 'walking' | 'hybrid_carpool';
  commuteMinutes: number;
  customNotes: string;
}

export interface AiActionStep {
  title: string;
  detail: string;
  impact: string;
}

export interface AiChatStructuredResponse {
  answer: string;
  riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Severe';
  keyPollutantFocus: string;
  actionSteps: AiActionStep[];
  precautionaryNote: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: AiChatStructuredResponse;
  timestamp: string;
}

export interface RoutineBlock {
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  timeWindow: string;
  title: string;
  recommendation: string;
  whySuggested: string;
  pollutantAddressed: string;
  practicalBenefit: string;
  estimatedImpact: string;
  setting: 'Indoor' | 'Outdoor' | 'Transit';
}

export interface DailyRoutinePlan {
  headline: string;
  overallGuidance: string;
  bestOutdoorWindow: string;
  blocks: RoutineBlock[];
  generatedAt: string;
  dataBasis: string;
}

export type SustainableHabitType =
  | 'walk'
  | 'cycle'
  | 'public_transit'
  | 'carpool'
  | 'skip_trip'
  | 'energy_save';

export interface SustainableLogEntry {
  id: string;
  type: SustainableHabitType;
  label: string;
  distanceKm: number;
  estimatedCo2SavedKg: number;
  date: string;
  notes: string;
}
