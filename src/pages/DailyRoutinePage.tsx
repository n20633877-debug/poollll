import { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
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
        {/* Configuration Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerate();
          }}
          className="lg:col-span-4 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#16A36A]" />
            <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
              Schedule &amp; Lifestyle Inputs
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">Work Start</span>
              <input
                type="time"
                value={profile.workStart}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({ ...prev, workStart: e.target.value }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
              />
            </label>
            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">Work End</span>
              <input
                type="time"
                value={profile.workEnd}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({ ...prev, workEnd: e.target.value }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">School Start</span>
              <input
                type="time"
                value={profile.schoolStart}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({
                    ...prev,
                    schoolStart: e.target.value,
                  }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
              />
            </label>
            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">School End</span>
              <input
                type="time"
                value={profile.schoolEnd}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({ ...prev, schoolEnd: e.target.value }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Exercise Preference
            </span>
            <select
              value={profile.exercisePreference}
              onChange={(e) =>
                onUpdateProfile((prev) => ({
                  ...prev,
                  exercisePreference: e.target
                    .value as HouseholdProfile['exercisePreference'],
                }))
              }
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
            >
              <option value="outdoor_morning">Prefer outdoor morning walk/run</option>
              <option value="outdoor_evening">Prefer outdoor evening exercise</option>
              <option value="indoor_flexible">Flexible indoor / outdoor workout</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">
                Transportation
              </span>
              <select
                value={profile.transportMode}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({
                    ...prev,
                    transportMode: e.target
                      .value as HouseholdProfile['transportMode'],
                  }))
                }
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
              >
                <option value="public_transit">Public transit</option>
                <option value="walking">Walking</option>
                <option value="cycling">Cycling</option>
                <option value="hybrid_carpool">Carpool</option>
                <option value="car_solo">Solo car</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-[#5E7068] dark:text-[#91A49B]">
                Commute (mins)
              </span>
              <input
                type="number"
                min={0}
                max={240}
                value={profile.commuteMinutes}
                onChange={(e) =>
                  onUpdateProfile((prev) => ({
                    ...prev,
                    commuteMinutes: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Household Notes (optional)
            </span>
            <textarea
              rows={2}
              maxLength={300}
              value={profile.customNotes}
              onChange={(e) =>
                onUpdateProfile((prev) => ({ ...prev, customNotes: e.target.value }))
              }
              placeholder="e.g., toddler afternoon nap, balcony herb garden, stroller walk..."
              className="mt-1 w-full p-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm resize-none"
            />
          </label>

          <button
            type="submit"
            disabled={generating}
            className="w-full h-11 rounded-lg bg-[#16A36A] hover:bg-[#148F5D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Routine...</span>
              </>
            ) : (
              <>
                {routine ? (
                  <RefreshCw className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {routine ? 'Regenerate Daily Routine' : 'Generate Daily Routine'}
                </span>
              </>
            )}
          </button>
        </form>

        {/* Generated Routine Output */}
        <section className="lg:col-span-8 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E65B55]/40 bg-[#E65B55]/10 p-4 text-xs text-[#9E2A25] dark:text-[#FCA5A5] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!routine && !generating && (
            <div className="rounded-xl border border-dashed border-[#C7D8CE] dark:border-[#2A3E36] bg-white dark:bg-[#15201C] p-10 text-center space-y-3">
              <Clock className="w-8 h-8 text-[#16A36A] mx-auto" />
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
              {/* Routine Summary Banner */}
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

                {/* Period Filter */}
                <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EEE9] dark:border-[#22322C]">
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]">
                    {['All', 'Morning', 'Afternoon', 'Evening', 'Night'].map(
                      (period) => (
                        <button
                          key={period}
                          type="button"
                          onClick={() => setPeriodFilter(period)}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            periodFilter === period
                              ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                              : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                          }`}
                        >
                          {period}
                        </button>
                      )
                    )}
                  </div>
                  <span className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B]">
                    {completedIndices.length}/{routine.blocks.length} completed
                  </span>
                </div>
              </div>

              {/* Chronological Blocks */}
              <div className="space-y-4">
                {filteredBlocks.map((block, idx) => {
                  const realIndex = routine.blocks.indexOf(block);
                  const done = completedIndices.includes(realIndex);
                  return (
                    <div
                      key={`${block.period}-${idx}`}
                      className={`rounded-xl border transition-colors p-5 sm:p-6 ${
                        done
                          ? 'border-[#16A36A]/45 bg-[#E9F7EF]/50 dark:bg-[#16A36A]/10'
                          : 'border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="text-xs font-mono-tabular text-[#16A36A] font-medium">
                            {block.period} · {block.timeWindow} · {block.setting}
                          </div>
                          <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mt-0.5">
                            {block.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleBlock(realIndex)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                            done
                              ? 'bg-[#16A36A] border-[#16A36A] text-white'
                              : 'border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{done ? 'Completed' : 'Mark Done'}</span>
                        </button>
                      </div>

                      <p className="text-sm text-[#18231F] dark:text-[#EDF3F0] leading-relaxed mb-4">
                        {block.recommendation}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E6EEE9] dark:border-[#22322C] text-xs">
                        <div>
                          <span className="font-semibold text-[#354840] dark:text-[#C8D7CF]">
                            Why suggested:{' '}
                          </span>
                          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
                            {block.whySuggested}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#354840] dark:text-[#C8D7CF]">
                            Pollutant addressed:{' '}
                          </span>
                          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
                            {block.pollutantAddressed}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#354840] dark:text-[#C8D7CF]">
                            Practical benefit:{' '}
                          </span>
                          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
                            {block.practicalBenefit}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#16A36A]">
                            Estimated impact:{' '}
                          </span>
                          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
                            {block.estimatedImpact}
                          </span>
                        </div>
                      </div>
                    </div>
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
