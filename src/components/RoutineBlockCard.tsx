import { CheckCircle2 } from 'lucide-react';
import type { RoutineBlock } from '../types/breathewise';

interface RoutineBlockCardProps {
  block: RoutineBlock;
  done: boolean;
  onToggle: () => void;
}

/**
 * Displays a single time-of-day routine recommendation with pollutant rationale and completion toggle.
 */
export function RoutineBlockCard({ block, done, onToggle }: RoutineBlockCardProps) {
  return (
    <div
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
          onClick={onToggle}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
            done
              ? 'bg-[#16A36A] border-[#16A36A] text-white'
              : 'border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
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
          <span className="font-semibold text-[#16A36A]">Estimated impact: </span>
          <span className="text-[#4A5C54] dark:text-[#A9BCB3]">
            {block.estimatedImpact}
          </span>
        </div>
      </div>
    </div>
  );
}
