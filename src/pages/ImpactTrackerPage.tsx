import { useMemo, useState } from 'react';
import {
  Bike,
  Bus,
  Footprints,
  Info,
  Leaf,
  Plus,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { estimateCo2SavedKg, HABIT_DEFINITIONS } from '../utils/aqi';
import type {
  SustainableHabitType,
  SustainableLogEntry,
} from '../types/breathewise';

interface ImpactTrackerPageProps {
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

function getDefaultStarterLogs(): SustainableLogEntry[] {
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

export function ImpactTrackerPage({ onNotify }: ImpactTrackerPageProps) {
  const [logs, setLogs] = useLocalStorage<SustainableLogEntry[]>(
    'breathewise_impact_logs_v1',
    getDefaultStarterLogs()
  );

  const [habitType, setHabitType] = useState<SustainableHabitType>('walk');
  const [quantity, setQuantity] = useState<number>(
    HABIT_DEFINITIONS.walk.defaultDistanceKm
  );
  const [notes, setNotes] = useState('');

  const handleHabitChange = (nextType: SustainableHabitType) => {
    setHabitType(nextType);
    setQuantity(HABIT_DEFINITIONS[nextType].defaultDistanceKm);
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeQty = Math.max(0.1, Number(quantity) || 0);
    const entry: SustainableLogEntry = {
      id: `log-${Date.now()}`,
      type: habitType,
      label: HABIT_DEFINITIONS[habitType].label,
      distanceKm: safeQty,
      estimatedCo2SavedKg: estimateCo2SavedKg(habitType, safeQty),
      date: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
    };
    setLogs((prev) => [entry, ...prev]);
    setNotes('');
    onNotify(
      `Logged ${entry.label} (~${entry.estimatedCo2SavedKg} kg CO2 avoided estimate).`,
      'success'
    );
  };

  const stats = useMemo(() => {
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

    // Transparent personal sustainability score (0-100) based on weekly low-emission actions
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
  }, [logs]);

  const weeklyChartData = useMemo(() => {
    const days: Array<{ date: string; label: string; co2Kg: number }> = [];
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
  }, [logs]);

  const habitIcon = (type: SustainableHabitType) => {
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
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D9E3DD] dark:border-[#23332D]">
        <div>
          <div className="text-xs font-medium text-[#16A36A] mb-1">
            Sustainable Living &amp; Impact Tracker
          </div>
          <h1 className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight">
            Low-Emission Habits &amp; Estimated CO2 Avoided
          </h1>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
            Log cleaner trips and household energy choices to see your weekly and
            monthly sustainability progress.
          </p>
        </div>

        <div className="rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] px-4 py-2.5 text-xs flex items-center gap-2 max-w-md">
          <Info className="w-4 h-4 text-[#16A36A] shrink-0" />
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            CO2 savings are modeled estimates from standard tailpipe factors and do
            not directly alter measured city-wide AQI.
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-5">
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
            Weekly Est. CO2 Avoided
          </div>
          <div className="text-3xl font-display font-bold font-mono-tabular text-[#16A36A] mt-2">
            {stats.weeklyCo2} kg
          </div>
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-1">
            Last 7 days (estimated)
          </div>
        </div>

        <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-5">
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
            30-Day Est. CO2 Avoided
          </div>
          <div className="text-3xl font-display font-bold font-mono-tabular text-[#18231F] dark:text-[#EDF3F0] mt-2">
            {stats.monthlyCo2} kg
          </div>
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-1">
            Rolling 30-day window
          </div>
        </div>

        <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-5">
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
            Sustainable Actions Logged
          </div>
          <div className="text-3xl font-display font-bold font-mono-tabular text-[#18231F] dark:text-[#EDF3F0] mt-2">
            {stats.totalTrips}
          </div>
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-1">
            {stats.weeklyTrips} completed this week
          </div>
        </div>

        <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-5">
          <div className="text-xs text-[#5E7068] dark:text-[#91A49B]">
            Personal Habit Score
          </div>
          <div className="text-3xl font-display font-bold font-mono-tabular text-[#123D32] dark:text-[#8CE0B4] mt-2">
            {stats.sustainabilityScore} / 100
          </div>
          <div className="w-full h-1.5 bg-[#E6EEE9] dark:bg-[#22322C] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#16A36A] transition-all"
              style={{ width: `${stats.sustainabilityScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Log Form + Chart & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleLogSubmit}
          className="lg:col-span-4 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-[#16A36A]" />
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Log Sustainable Activity
            </h2>
          </div>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Habit Type</span>
            <select
              value={habitType}
              onChange={(e) =>
                handleHabitChange(e.target.value as SustainableHabitType)
              }
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
            >
              {(Object.keys(HABIT_DEFINITIONS) as SustainableHabitType[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {HABIT_DEFINITIONS[key].label}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Amount ({HABIT_DEFINITIONS[habitType].unitLabel})
            </span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="500"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
            />
          </label>

          <p className="text-xs text-[#5E7068] dark:text-[#91A49B] leading-relaxed">
            {HABIT_DEFINITIONS[habitType].description}
          </p>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Trip / Habit Note (optional)
            </span>
            <input
              type="text"
              maxLength={120}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Morning metro commute"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
            />
          </label>

          <div className="rounded-lg bg-[#EEF4F0] dark:bg-[#101916] px-3.5 py-2.5 text-xs flex items-center justify-between">
            <span>Estimated CO2 avoided:</span>
            <span className="font-mono-tabular font-semibold text-[#16A36A]">
              ~{estimateCo2SavedKg(habitType, quantity)} kg
            </span>
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-[#16A36A] hover:bg-[#148F5D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Activity</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          {/* Weekly Progress Chart */}
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mb-1">
              7-Day Estimated CO2 Avoided (kg)
            </h2>
            <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mb-5">
              Daily totals from your logged commutes and home energy habits.
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#D9E3DD" opacity={0.45} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#5E7068' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#5E7068' }} />
                  <Tooltip />
                  <Bar
                    dataKey="co2Kg"
                    name="Est. CO2 Avoided (kg)"
                    fill="#16A36A"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Logged Activities Table */}
          <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
                Activity Log
              </h2>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLogs([]);
                    onNotify('Activity log cleared.', 'info');
                  }}
                  className="text-xs text-[#5E7068] hover:text-[#E65B55] transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#5E7068] dark:text-[#91A49B]">
                No activities logged yet. Add your first sustainable trip on the left.
              </div>
            ) : (
              <div className="divide-y divide-[#EDF2EF] dark:divide-[#20302A]">
                {logs.map((entry) => {
                  const Icon = habitIcon(entry.type);
                  return (
                    <div
                      key={entry.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 text-[#16A36A] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#18231F] dark:text-[#EDF3F0] truncate">
                            {entry.label}
                          </div>
                          <div className="text-xs text-[#5E7068] dark:text-[#91A49B] truncate">
                            {entry.date} · {entry.distanceKm}{' '}
                            {HABIT_DEFINITIONS[entry.type].unitLabel}
                            {entry.notes ? ` · ${entry.notes}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono-tabular font-semibold text-[#16A36A]">
                          ~{entry.estimatedCo2SavedKg} kg CO2
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setLogs((prev) => prev.filter((item) => item.id !== entry.id))
                          }
                          aria-label={`Remove ${entry.label}`}
                          className="p-1.5 rounded text-[#6B7E75] hover:text-[#E65B55]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
