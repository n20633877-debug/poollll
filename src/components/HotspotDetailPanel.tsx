import { Crosshair, MapPin } from 'lucide-react';
import { formatPollutantValue } from '../utils/aqi';
import type { ScanRadius } from '../utils/hotspotMap';
import type { RegionalHotspotPoint } from '../types/breathewise';

interface HotspotSummary {
  peak: RegionalHotspotPoint | null;
  cleanest: RegionalHotspotPoint | null;
  avgAqi: number | null;
}

interface HotspotDetailPanelProps {
  radiusKm: ScanRadius;
  activePoint: RegionalHotspotPoint | null;
  summary: HotspotSummary;
  onMonitorPoint: (point: RegionalHotspotPoint) => void;
  onFocusPointId: (pointId: string) => void;
}

/**
 * Displays telemetry for the currently focused regional sample point and corridor summary.
 */
export function HotspotDetailPanel({
  radiusKm,
  activePoint,
  summary,
  onMonitorPoint,
  onFocusPointId,
}: HotspotDetailPanelProps) {
  return (
    <div className="lg:col-span-4 flex flex-col justify-between gap-4">
      <div className="rounded-xl border border-[#DCE6E0] dark:border-[#24352E] bg-[#F8FAF7] dark:bg-[#101916] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#16A36A] flex items-center gap-1.5">
              {activePoint?.isCenter ? (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {activePoint?.isCenter
                  ? 'Current Monitored Point'
                  : 'Regional Sample Point'}
              </span>
            </div>
            <h3 className="font-display font-semibold text-lg text-[#18231F] dark:text-[#EDF3F0] mt-0.5">
              {activePoint ? activePoint.label : 'Select a hotspot'}
            </h3>
            {activePoint && (
              <p className="text-xs font-mono-tabular text-[#5E7068] dark:text-[#91A49B]">
                {activePoint.latitude.toFixed(3)}°,{' '}
                {activePoint.longitude.toFixed(3)}°
              </p>
            )}
          </div>

          {activePoint && (
            <span className="text-xl font-bold font-mono-tabular text-[#18231F] dark:text-white">
              {activePoint.usAqi !== null
                ? `${Math.round(activePoint.usAqi)} AQI`
                : 'N/A'}
            </span>
          )}
        </div>

        {activePoint && (
          <>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E2ECE6] dark:border-[#22322C] text-xs">
              <div>
                <div className="text-[#5E7068] dark:text-[#91A49B]">PM2.5</div>
                <div className="font-mono-tabular font-semibold mt-0.5">
                  {formatPollutantValue(activePoint.pm25, 'µg/m³')}
                </div>
              </div>
              <div>
                <div className="text-[#5E7068] dark:text-[#91A49B]">PM10</div>
                <div className="font-mono-tabular font-semibold mt-0.5">
                  {formatPollutantValue(activePoint.pm10, 'µg/m³')}
                </div>
              </div>
              <div>
                <div className="text-[#5E7068] dark:text-[#91A49B]">NO2</div>
                <div className="font-mono-tabular font-semibold mt-0.5">
                  {formatPollutantValue(activePoint.no2, 'µg/m³')}
                </div>
              </div>
            </div>

            {!activePoint.isCenter && (
              <button
                type="button"
                onClick={() => onMonitorPoint(activePoint)}
                className="w-full py-2 px-3 rounded-lg bg-[#123D32] hover:bg-[#184E40] dark:bg-[#16A36A] dark:hover:bg-[#148F5D] text-white text-xs font-semibold transition-colors"
              >
                Switch Full Dashboard to This Point
              </button>
            )}
          </>
        )}
      </div>

      <div className="rounded-xl border border-[#DCE6E0] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-5 space-y-3 flex-1">
        <h3 className="font-display font-semibold text-sm text-[#18231F] dark:text-[#EDF3F0]">
          {radiusKm} km Corridor Summary
        </h3>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-[#EDF2EF] dark:border-[#20302A]">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Regional Mean
            </span>
            <span className="font-mono-tabular font-semibold">
              {summary.avgAqi !== null ? `${summary.avgAqi} US AQI` : 'Unavailable'}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[#EDF2EF] dark:border-[#20302A]">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Peak Hotspot
            </span>
            {summary.peak ? (
              <button
                type="button"
                onClick={() => onFocusPointId(summary.peak!.id)}
                className="font-mono-tabular font-semibold text-[#E65B55] hover:underline"
              >
                {summary.peak.label} ({Math.round(summary.peak.usAqi ?? 0)})
              </button>
            ) : (
              <span>Unavailable</span>
            )}
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-[#5E7068] dark:text-[#91A49B]">
              Cleanest Corridor
            </span>
            {summary.cleanest ? (
              <button
                type="button"
                onClick={() => onFocusPointId(summary.cleanest!.id)}
                className="font-mono-tabular font-semibold text-[#16A36A] hover:underline"
              >
                {summary.cleanest.label} (
                {Math.round(summary.cleanest.usAqi ?? 0)})
              </button>
            ) : (
              <span>Unavailable</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
