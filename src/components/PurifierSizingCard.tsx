interface PurifierSizingCardProps {
  roomLengthM: number;
  roomWidthM: number;
  ceilingHeightM: number;
  cadrM3h: number;
  cadrCfm: number;
  lastFilterChange: string;
  lastPrefilterClean: string;
  daysRemainingHepa: number;
  daysSincePrefilter: number;
  onChangeLength: (val: number) => void;
  onChangeWidth: (val: number) => void;
  onChangeHeight: (val: number) => void;
  onChangeFilterDate: (val: string) => void;
  onChangePrefilterDate: (val: string) => void;
  onResetFilterToday: () => void;
  onResetPrefilterToday: () => void;
}

/**
 * Right-column CADR purifier sizing calculator and HEPA filter maintenance tracker.
 */
export function PurifierSizingCard({
  roomLengthM,
  roomWidthM,
  ceilingHeightM,
  cadrM3h,
  cadrCfm,
  lastFilterChange,
  lastPrefilterClean,
  daysRemainingHepa,
  daysSincePrefilter,
  onChangeLength,
  onChangeWidth,
  onChangeHeight,
  onChangeFilterDate,
  onChangePrefilterDate,
  onResetFilterToday,
  onResetPrefilterToday,
}: PurifierSizingCardProps) {
  return (
    <div className="lg:col-span-4 space-y-6">
      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
          Air Purifier Sizing Calculator
        </h2>
        <p className="text-xs text-[#5E7068] dark:text-[#91A49B]">
          Targets ~4.8 air changes per hour (ACH) recommended during urban smog.
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Length (m)</span>
            <input
              type="number"
              step="0.5"
              min={1}
              max={25}
              value={roomLengthM}
              onChange={(e) =>
                onChangeLength(Math.max(1, Number(e.target.value) || 1))
              }
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
            />
          </label>
          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Width (m)</span>
            <input
              type="number"
              step="0.5"
              min={1}
              max={25}
              value={roomWidthM}
              onChange={(e) =>
                onChangeWidth(Math.max(1, Number(e.target.value) || 1))
              }
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
            />
          </label>
          <label className="block text-xs">
            <span className="text-[#5E7068] dark:text-[#91A49B]">Height (m)</span>
            <input
              type="number"
              step="0.1"
              min={2}
              max={6}
              value={ceilingHeightM}
              onChange={(e) =>
                onChangeHeight(Math.max(2, Number(e.target.value) || 2.4))
              }
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-sm font-mono-tabular"
            />
          </label>
        </div>

        <div className="rounded-lg bg-[#E9F7EF] dark:bg-[#16A36A]/15 p-4 border border-[#16A36A]/30">
          <div className="text-xs text-[#123D32] dark:text-[#8CE0B4]">
            Minimum Recommended CADR
          </div>
          <div className="text-2xl font-display font-bold font-mono-tabular text-[#123D32] dark:text-white mt-1">
            {cadrM3h} m³/h <span className="text-sm font-normal">({cadrCfm} CFM)</span>
          </div>
          <div className="text-[11px] text-[#354840] dark:text-[#A9BCB3] mt-1">
            Look for True HEPA H13 without ozone-generating ionizers.
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0]">
          Filter Maintenance Reminders
        </h2>

        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium">HEPA Filter Replacement (6 mo)</span>
              <span className="font-mono-tabular text-[#16A36A]">
                {daysRemainingHepa} days left
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={lastFilterChange}
                onChange={(e) => onChangeFilterDate(e.target.value)}
                aria-label="Last HEPA filter change date"
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-xs font-mono-tabular"
              />
              <button
                type="button"
                onClick={onResetFilterToday}
                className="h-9 px-3 rounded-lg bg-[#123D32] text-white text-xs font-medium hover:bg-[#184E40] whitespace-nowrap shrink-0"
              >
                Reset Today
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium">Pre-Filter Vacuuming (14 days)</span>
              <span
                className={`font-mono-tabular ${
                  daysSincePrefilter >= 14 ? 'text-[#E65B55]' : 'text-[#16A36A]'
                }`}
              >
                {daysSincePrefilter >= 14
                  ? `Due (${daysSincePrefilter}d ago)`
                  : `${14 - daysSincePrefilter} days left`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={lastPrefilterClean}
                onChange={(e) => onChangePrefilterDate(e.target.value)}
                aria-label="Last pre-filter cleaning date"
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101815] text-xs font-mono-tabular"
              />
              <button
                type="button"
                onClick={onResetPrefilterToday}
                className="h-9 px-3 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-medium whitespace-nowrap shrink-0"
              >
                Cleaned Today
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
