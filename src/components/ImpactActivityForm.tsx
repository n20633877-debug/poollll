import { Leaf, Plus } from 'lucide-react';
import { estimateCo2SavedKg, HABIT_DEFINITIONS } from '../utils/aqi';
import type { SustainableHabitType } from '../types/breathewise';

interface ImpactActivityFormProps {
  habitType: SustainableHabitType;
  quantity: number;
  notes: string;
  onHabitChange: (next: SustainableHabitType) => void;
  onQuantityChange: (val: number) => void;
  onNotesChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Input form for logging low-emission commutes and sustainable household habits.
 */
export function ImpactActivityForm({
  habitType,
  quantity,
  notes,
  onHabitChange,
  onQuantityChange,
  onNotesChange,
  onSubmit,
}: ImpactActivityFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-4 rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4"
    >
      <div className="flex items-center gap-2">
        <Leaf className="w-4 h-4 text-[#16A36A]" aria-hidden="true" />
        <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
          Log Sustainable Activity
        </h2>
      </div>

      <label className="block text-xs">
        <span className="text-[#5E7068] dark:text-[#91A49B]">Habit Type</span>
        <select
          value={habitType}
          onChange={(e) => onHabitChange(e.target.value as SustainableHabitType)}
          className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm"
        >
          {(Object.keys(HABIT_DEFINITIONS) as SustainableHabitType[]).map((key) => (
            <option key={key} value={key}>
              {HABIT_DEFINITIONS[key].label}
            </option>
          ))}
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
          onChange={(e) => onQuantityChange(Number(e.target.value))}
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
          onChange={(e) => onNotesChange(e.target.value)}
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
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Add Activity</span>
      </button>
    </form>
  );
}
