import { useState } from 'react';
import { AlertCircle, Clock } from 'lucide-react';
import { RoutineBlockCard } from '../components/RoutineBlockCard';
import { RoutineScheduleForm } from '../components/RoutineScheduleForm';
import { generateDailyRoutine } from '../services/api';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { getAqiCategory } from '../utils/aqi';
import type {
  AirQualityPayload,
  DailyRoutinePlan,
  GeoLocation,
  HouseholdProfile,
} from '../types/breathewise';

interface DailyRoutinePageProps {
  location: GeoLocation;
  airQuality: AirQualityPayload | null;
  profile: HouseholdProfile;
  onUpdateProfile: (updater: (prev: HouseholdProfile) => HouseholdProfile) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const PERIOD_FILTERS = ['All', 'Morning', 'Afternoon', 'Evening', 'Night'] as const;

/**
 * Generates and tracks personalized Morning-to-Night low-emission family schedules.
 */
export function DailyRoutinePage({
  location,
  airQuality,
  profile,
  onUpdateProfile,
  onNotify,
}: DailyRoutinePageProps) {
  const [routine, setRoutine] = useLocalStorage<DailyRoutinePlan | null>(
    'breathewise_routine_v1',
    null
  );
  const [completedIndices, setCompletedIndices] = useLocalStorage<number[]>(
    'breathewise_routine_done_v1',
    []
  );
  const [periodFilter, setPeriodFilter] = useState<string>('All');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const category = getAqiCategory(airQuality?.current.usAqi ?? null);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const plan = await generateDailyRoutine({
        location,
        airQuality,
        profile,
      });
      setRoutine(plan);
      setCompletedIndices([]);
      onNotify(`Personalized daily routine created for ${location.name}.`, 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not generate daily routine.';
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleBlock = (index: number) => {
    setCompletedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const filteredBlocks =
    routine?.blocks.filter(
      (b) => periodFilter === 'All' || b.period === periodFilter
    ) ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D9E3DD] dark:border-[#23332D]">
        <div>
          <div className="text-xs font-medium text-[#16A36A] mb-1">
            AI-Powered Daily Planner · {location.name}
          </div>
          <h1 className="font-display font-bold text-3xl text-[#18231F] dark:text-[#EDF3F0] tracking-tight">
            Personalized Low-Emission Daily Routine
          </h1>
          <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] mt-1">
            Configure your household’s work, school, exercise, and commute schedule to
            generate a morning-to-night air-protection plan.
          </p>
        </div>

        <div className="text-xs text-[#5E7068] dark:text-[#91A49B] font-mono-tabular">
          Current {location.name} AQI:{' '}
          {airQuality?.current.usAqi !== null &&
          airQuality?.current.usAqi !== undefined
            ? `${Math.round(airQuality.current.usAqi)} · ${category.label}`
            : 'Unavailable'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <RoutineScheduleForm
          profile={profile}
          generating={generating}
          hasRoutine={Boolean(routine)}
          onUpdateProfile={onUpdateProfile}
          onSubmit={() => {
            void handleGenerate();
          }}
        />

        <section className="lg:col-span-8 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E65B55]/40 bg-[#E65B55]/10 p-4 text-xs text-[#9E2A25] dark:text-[#FCA5A5] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {!routine && !generating && (
            <div className="rounded-xl border border-dashed border-[#C7D8CE] dark:border-[#2A3E36] bg-white dark:bg-[#15201C] p-10 text-center space-y-3">
              <Clock className="w-8 h-8 text-[#16A36A] mx-auto" aria-hidden="true" />
              <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
                Ready to build today’s routine for {location.name}
              </h3>
              <p className="text-sm text-[#4A5C54] dark:text-[#A9BCB3] max-w-md mx-auto">
                Adjust your work, school, and commute preferences on the left, then
                click Generate Daily Routine for a customized Morning-to-Night schedule.
              </p>
            </div>
          )}

          {routine && (
            <>
              <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#16A36A]">
                    {routine.dataBasis}
                  </span>
                  <span className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B]">
                    Best Outdoor Window: {routine.bestOutdoorWindow}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl text-[#18231F] dark:text-[#EDF3F0]">
                  {routine.headline}
                </h2>
                <p className="text-sm text-[#354840] dark:text-[#C8D7CF] leading-relaxed">
                  {routine.overallGuidance}
                </p>

                <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EEE9] dark:border-[#22322C]">
                  <div
                    role="tablist"
                    aria-label="Filter routine by time of day"
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]"
                  >
                    {PERIOD_FILTERS.map((period) => (
                      <button
                        key={period}
                        type="button"
                        role="tab"
                        aria-selected={periodFilter === period}
                        onClick={() => setPeriodFilter(period)}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          periodFilter === period
                            ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                            : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B]">
                    {completedIndices.length}/{routine.blocks.length} completed
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {filteredBlocks.map((block, idx) => {
                  const realIndex = routine.blocks.indexOf(block);
                  return (
                    <RoutineBlockCard
                      key={`${block.period}-${idx}`}
                      block={block}
                      done={completedIndices.includes(realIndex)}
                      onToggle={() => toggleBlock(realIndex)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
