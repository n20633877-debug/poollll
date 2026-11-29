import { Bike, Bus, Footprints, Users, Zap } from 'lucide-react';
import { estimateCo2SavedKg, HABIT_DEFINITIONS } from '../utils/aqi';
import type { SustainableHabitType, SustainableLogEntry } from '../types/breathewise';

export interface ImpactStats {
  weeklyCo2: number;
  monthlyCo2: number;
  weeklyTrips: number;
  totalTrips: number;
  sustainabilityScore: number;
}

export interface DailyImpactPoint {
  date: string;
  label: string;
  co2Kg: number;
}

/**
 * Generates initial starter logs so first-time users can explore charts immediately.
 */
export function getDefaultStarterLogs(): SustainableLogEntry[] {
  const today = new Date();
  const daysAgo = (n: number) =>
    new Date(today.getTime() - n * 86400000).toISOString().slice(0, 10);

  return [
    {
      id: 'starter-1',
      type: 'public_transit',
      label: HABIT_DEFINITIONS.public_transit.label,
      distanceKm: 12,
      estimatedCo2SavedKg: estimateCo2SavedKg('public_transit', 12),
      date: daysAgo(0),
      notes: 'Metro commute instead of solo car',
    },
    {
      id: 'starter-2',
      type: 'walk',
      label: HABIT_DEFINITIONS.walk.label,
      distanceKm: 2.5,
      estimatedCo2SavedKg: estimateCo2SavedKg('walk', 2.5),
      date: daysAgo(1),
      notes: 'School pickup walk',
    },
    {
      id: 'starter-3',
      type: 'cycle',
      label: HABIT_DEFINITIONS.cycle.label,
      distanceKm: 7,
      estimatedCo2SavedKg: estimateCo2SavedKg('cycle', 7),
      date: daysAgo(2),
      notes: 'Grocery errand by bike',
    },
    {
      id: 'starter-4',
      type: 'carpool',
      label: HABIT_DEFINITIONS.carpool.label,
      distanceKm: 14,
      estimatedCo2SavedKg: estimateCo2SavedKg('carpool', 14),
      date: daysAgo(4),
      notes: 'Shared office ride',
    },
  ];
}

/**
 * Computes rolling 7-day, 30-day, and habit score metrics from logged entries.
 */
export function computeImpactStats(logs: SustainableLogEntry[]): ImpactStats {
  const now = Date.now();
  const weekCutoff = now - 7 * 86400000;
  const monthCutoff = now - 30 * 86400000;

  let weeklyCo2 = 0;
  let monthlyCo2 = 0;
  let weeklyTrips = 0;

  for (const item of logs) {
    const ts = new Date(`${item.date}T12:00:00Z`).getTime();
    if (ts >= monthCutoff) {
      monthlyCo2 += item.estimatedCo2SavedKg;
    }
    if (ts >= weekCutoff) {
      weeklyCo2 += item.estimatedCo2SavedKg;
      weeklyTrips += 1;
    }
  }

  const sustainabilityScore = Math.min(
    100,
    Math.round(weeklyTrips * 10 + weeklyCo2 * 2.2)
  );

  return {
    weeklyCo2: Number(weeklyCo2.toFixed(1)),
    monthlyCo2: Number(monthlyCo2.toFixed(1)),
    weeklyTrips,
    totalTrips: logs.length,
    sustainabilityScore,
  };
}

/**
 * Aggregates logged CO2 avoidance across the trailing 7 calendar days.
 */
export function buildWeeklyChartData(
  logs: SustainableLogEntry[]
): DailyImpactPoint[] {
  const days: DailyImpactPoint[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const co2Kg = logs
      .filter((l) => l.date === iso)
      .reduce((sum, l) => sum + l.estimatedCo2SavedKg, 0);
    days.push({ date: iso, label, co2Kg: Number(co2Kg.toFixed(2)) });
  }
  return days;
}

/**
 * Maps a sustainable habit category to its Lucide icon component.
 */
export function getHabitIcon(type: SustainableHabitType) {
  switch (type) {
    case 'walk':
    case 'skip_trip':
      return Footprints;
    case 'cycle':
      return Bike;
    case 'public_transit':
      return Bus;
    case 'carpool':
      return Users;
    case 'energy_save':
      return Zap;
  }
}
