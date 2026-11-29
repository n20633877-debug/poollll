import {
  type MapMetric,
  METRIC_META,
  type ProjectedHotspotPoint,
} from '../utils/hotspotMap';
import type { RegionalHotspotPoint } from '../types/breathewise';

interface HotspotMarkerNodeProps {
  point: ProjectedHotspotPoint;
  index: number;
  cityName: string;
  metric: MapMetric;
  isSelected: boolean;
  onSelect: (point: ProjectedHotspotPoint) => void;
  onHover: (point: RegionalHotspotPoint | null) => void;
}

/**
 * Individual SVG marker node with elevated-risk pulse rings and keyboard selection.
 */
export function HotspotMarkerNode({
  point,
  index,
  cityName,
  metric,
  isSelected,
  onSelect,
  onHover,
}: HotspotMarkerNodeProps) {
  const val = point[metric];
  const displayVal =
    val !== null && Number.isFinite(val)
      ? metric === 'usAqi'
        ? Math.round(val)
        : val.toFixed(0)
      : '—';

  return (
    <g
      transform={`translate(${point.x}, ${point.y})`}
      role="button"
      tabIndex={0}
      aria-label={`${point.label}: ${METRIC_META[metric].label} ${displayVal}`}
      onClick={() => onSelect(point)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(point);
        }
      }}
      onMouseEnter={() => onHover(point)}
      onMouseLeave={() => onHover(null)}
      className="cursor-pointer focus:outline-none"
    >
      {point.riskIntensity !== 'normal' && (
        <>
          <circle
            r={point.radius}
            fill="none"
            stroke={point.color}
            strokeWidth={point.riskIntensity === 'high' ? 2 : 1.4}
            className="hotspot-pulse-ring pointer-events-none"
            style={{
              animationDuration:
                point.riskIntensity === 'high' ? '2.2s' : '2.9s',
              animationDelay: `${(index % 5) * 0.25}s`,
            }}
          />
          {point.riskIntensity === 'high' && (
            <circle
              r={point.radius}
              fill="none"
              stroke={point.color}
              strokeWidth={1.2}
              className="hotspot-pulse-ring pointer-events-none"
              style={{
                animationDuration: '2.2s',
                animationDelay: `${(index % 5) * 0.25 + 1.1}s`,
              }}
            />
          )}
        </>
      )}

      {isSelected && (
        <circle
          r={point.radius + 5}
          fill="none"
          stroke="#123D32"
          className="dark:stroke-white"
          strokeWidth={2}
        />
      )}

      <circle
        r={point.radius}
        fill={point.color}
        fillOpacity={0.92}
        stroke="#FFFFFF"
        strokeWidth={point.isCenter ? 2.5 : 1.5}
      />

      {point.isCenter && (
        <circle
          r={point.radius + 9}
          fill="none"
          stroke={point.color}
          strokeWidth={1.2}
          strokeDasharray="3 2"
          pointerEvents="none"
        />
      )}

      <text
        y={3.5}
        textAnchor="middle"
        className="fill-white text-[10px] font-bold font-mono-tabular pointer-events-none"
      >
        {displayVal}
      </text>

      <text
        y={point.radius + 12}
        textAnchor="middle"
        className="fill-[#18231F] dark:fill-[#DCE8E2] text-[9.5px] font-medium pointer-events-none"
      >
        {point.isCenter ? cityName : point.bearing}
      </text>
    </g>
  );
}
