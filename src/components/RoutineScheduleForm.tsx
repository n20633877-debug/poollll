import { CalendarClock, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { HouseholdProfile } from '../types/breathewise';

interface RoutineScheduleFormProps {
  profile: HouseholdProfile;
  generating: boolean;
  hasRoutine: boolean;
  onUpdateProfile: (updater: (prev: HouseholdProfile) => HouseholdProfile) => void;
  onSubmit: () => void;
}

/**
 * Household schedule, commute, and activity configuration form for routine generation.
 */
export function RoutineScheduleForm({
  profile,
  generating,
  hasRoutine,
  onUpdateProfile,
  onSubmit,
}: RoutineScheduleFormProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="lg:col-span-4 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4"
    >
      <div className="flex items-center gap-2">
        <CalendarClock className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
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
          <span className="text-[#5E7068] dark:text-[#91A49B]">Transportation</span>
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
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Generating Routine...</span>
          </>
        ) : (
          <>
            {hasRoutine ? (
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {hasRoutine ? 'Regenerate Daily Routine' : 'Generate Daily Routine'}
            </span>
          </>
        )}
      </button>
    </form>
  );
}
