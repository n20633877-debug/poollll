import type { RefObject } from 'react';
import { Loader2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { HotspotMarkerNode } from './HotspotMarkerNode';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  type MapMetric,
  type ProjectedHotspotPoint,
  type ScanRadius,
} from '../utils/hotspotMap';
import type { GeoLocation, RegionalHotspotPoint } from '../types/breathewise';

interface MapGeometryView {
  graticulePath: string;
  innerRingPath: string;
  outerRingPath: string;
  innerKm: number;
  outerKm: number;
  outerLabelOffset: number;
  points: ProjectedHotspotPoint[];
}

interface HotspotMapSvgProps {
  location: GeoLocation;
  radiusKm: ScanRadius;
  metric: MapMetric;
  loading: boolean;
  zoomScale: number;
  hoveredPoint: RegionalHotspotPoint | null;
  activePoint: RegionalHotspotPoint | null;
  mapGeometry: MapGeometryView;
  svgRef: RefObject<SVGSVGElement | null>;
  zoomLayerRef: RefObject<SVGGElement | null>;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onSelectPoint: (point: ProjectedHotspotPoint) => void;
  onHoverPoint: (point: RegionalHotspotPoint | null) => void;
}

const COMPASS_LABELS = [
  { label: 'N', x: MAP_WIDTH / 2, y: 16 },
  { label: 'S', x: MAP_WIDTH / 2, y: MAP_HEIGHT - 8 },
  { label: 'E', x: MAP_WIDTH - 14, y: MAP_HEIGHT / 2 + 4 },
  { label: 'W', x: 14, y: MAP_HEIGHT / 2 + 4 },
] as const;

const LEGEND_ITEMS = [
  { label: 'Good', colorClass: 'bg-[#16A36A]' },
  { label: 'Moderate', colorClass: 'bg-[#F4B942]' },
  { label: 'Sensitive', colorClass: 'bg-[#EA7E3C]' },
  { label: 'Unhealthy+ (pulsing)', colorClass: 'bg-[#E65B55]' },
] as const;

/**
 * Renders the zoomable, pannable D3 azimuthal hotspot radar SVG and legend strip.
 */
export function HotspotMapSvg({
  location,
  radiusKm,
  metric,
  loading,
  zoomScale,
  hoveredPoint,
  activePoint,
  mapGeometry,
  svgRef,
  zoomLayerRef,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onSelectPoint,
  onHoverPoint,
}: HotspotMapSvgProps) {
  return (
    <div className="lg:col-span-8 relative rounded-xl border border-[#DCE6E0] dark:border-[#24352E] bg-[#F4F8F5] dark:bg-[#0E1613] overflow-hidden min-h-[380px]">
      {loading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60 dark:bg-[#0E1613]/70 backdrop-blur-[2px]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#123D32] dark:text-[#EDF3F0]">
            <Loader2
              className="w-4 h-4 animate-spin text-[#16A36A]"
              aria-hidden="true"
            />
            <span>Scanning {radiusKm} km radius via Open-Meteo...</span>
          </div>
        </div>
      )}

      <div className="absolute top-3 right-3 z-10 flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in map"
          className="w-8 h-8 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] flex items-center justify-center text-[#18231F] dark:text-[#EDF3F0] transition-colors"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out map"
          className="w-8 h-8 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] flex items-center justify-center text-[#18231F] dark:text-[#EDF3F0] transition-colors"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          aria-label="Reset map zoom and center"
          className="w-8 h-8 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] flex items-center justify-center text-[#18231F] dark:text-[#EDF3F0] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded border border-[#D4E0D9] dark:border-[#24352E] bg-white/90 dark:bg-[#15201C]/90 text-[#4A5C54] dark:text-[#A9BCB3]">
          {zoomScale.toFixed(1)}×
        </span>
      </div>

      {hoveredPoint && (
        <div
          role="status"
          className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 px-3 py-2 shadow-sm text-xs"
        >
          <div className="font-semibold text-[#18231F] dark:text-[#EDF3F0]">
            {hoveredPoint.label}
          </div>
          <div className="text-[11px] font-mono-tabular text-[#4A5C54] dark:text-[#A9BCB3] mt-0.5">
            AQI {hoveredPoint.usAqi !== null ? Math.round(hoveredPoint.usAqi) : 'N/A'} · PM2.5{' '}
            {hoveredPoint.pm25 !== null ? hoveredPoint.pm25.toFixed(1) : 'N/A'} · NO2{' '}
            {hoveredPoint.no2 !== null ? hoveredPoint.no2.toFixed(1) : 'N/A'}
          </div>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={`Interactive D3 regional air quality map centered on ${location.name}`}
        className="w-full h-full min-h-[380px] cursor-grab active:cursor-grabbing select-none"
      >
        <defs>
          {mapGeometry.points.map((pt) => (
            <radialGradient
              key={`grad-${pt.id}`}
              id={`hotspot-grad-${pt.id}`}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <stop offset="0%" stopColor={pt.color} stopOpacity="0.45" />
              <stop offset="65%" stopColor={pt.color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={pt.color} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>

        <g ref={zoomLayerRef}>
          <path
            d={mapGeometry.graticulePath}
            fill="none"
            stroke="currentColor"
            className="text-[#C8D7CF] dark:text-[#21332C]"
            strokeWidth={0.8}
            strokeDasharray="2 3"
          />
          <path
            d={mapGeometry.innerRingPath}
            fill="none"
            stroke="currentColor"
            className="text-[#9AB5A8] dark:text-[#2F473E]"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <path
            d={mapGeometry.outerRingPath}
            fill="none"
            stroke="currentColor"
            className="text-[#9AB5A8] dark:text-[#2F473E]"
            strokeWidth={1}
          />

          <text
            x={MAP_WIDTH / 2 + 6}
            y={MAP_HEIGHT / 2 - mapGeometry.outerLabelOffset * 0.49}
            className="fill-[#5E7068] dark:fill-[#91A49B] text-[10px] font-mono-tabular"
          >
            {mapGeometry.innerKm} km
          </text>
          <text
            x={MAP_WIDTH / 2 + 6}
            y={MAP_HEIGHT / 2 - mapGeometry.outerLabelOffset - 5}
            className="fill-[#5E7068] dark:fill-[#91A49B] text-[10px] font-mono-tabular"
          >
            {mapGeometry.outerKm} km
          </text>

          {COMPASS_LABELS.map((item) => (
            <text
              key={item.label}
              x={item.x}
              y={item.y}
              textAnchor="middle"
              className="fill-[#354840] dark:fill-[#A9BCB3] text-[11px] font-semibold"
            >
              {item.label}
            </text>
          ))}

          {mapGeometry.points.map((pt) => (
            <circle
              key={`aura-${pt.id}`}
              cx={pt.x}
              cy={pt.y}
              r={pt.radius * 3.1}
              fill={`url(#hotspot-grad-${pt.id})`}
              pointerEvents="none"
            />
          ))}

          {mapGeometry.points.map((pt, idx) => (
            <HotspotMarkerNode
              key={pt.id}
              point={pt}
              index={idx}
              cityName={location.name}
              metric={metric}
              isSelected={activePoint?.id === pt.id}
              onSelect={onSelectPoint}
              onHover={onHoverPoint}
            />
          ))}
        </g>
      </svg>

      <div className="px-4 py-2.5 border-t border-[#DCE6E0] dark:border-[#24352E] bg-white/90 dark:bg-[#111A17]/90 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#5E7068] dark:text-[#91A49B]">
        <div className="flex flex-wrap items-center gap-3">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${item.colorClass}`} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
        <span className="font-mono-tabular">
          Center: {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
        </span>
      </div>
    </div>
  );
}
