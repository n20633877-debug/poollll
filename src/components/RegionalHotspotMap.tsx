import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { fetchRegionalAirQuality } from '../services/api';
import { formatPollutantValue } from '../utils/aqi';
import {
  computeMapGeometry,
  MAP_HEIGHT,
  MAP_WIDTH,
  type MapMetric,
  METRIC_META,
  type ScanRadius,
  summarizeRegionalPoints,
} from '../utils/hotspotMap';
import type {
  GeoLocation,
  RegionalAirQualityPayload,
  RegionalHotspotPoint,
} from '../types/breathewise';

interface RegionalHotspotMapProps {
  location: GeoLocation;
  onSelectLocation: (loc: GeoLocation) => void;
}

export function RegionalHotspotMap({
  location,
  onSelectLocation,
}: RegionalHotspotMapProps) {
  const [radiusKm, setRadiusKm] = useState<ScanRadius>(120);
  const [metric, setMetric] = useState<MapMetric>('usAqi');
  const [regional, setRegional] = useState<RegionalAirQualityPayload | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>('center');
  const [hoveredPoint, setHoveredPoint] = useState<RegionalHotspotPoint | null>(
    null
  );
  const [zoomScale, setZoomScale] = useState<number>(1);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(
    null
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchRegionalAirQuality(
      location.latitude,
      location.longitude,
      radiusKm,
      location.timezone || 'auto',
      controller.signal
    )
      .then((data) => {
        setRegional(data);
        setSelectedId('center');
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load regional hotspot readings.'
        );
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [location.latitude, location.longitude, location.timezone, radiusKm]);

  useEffect(() => {
    const svgEl = svgRef.current;
    const layerEl = zoomLayerRef.current;
    if (!svgEl || !layerEl) return;

    const svgSelection = d3.select(svgEl);
    const layerSelection = d3.select(layerEl);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.75, 4])
      .translateExtent([
        [-MAP_WIDTH * 0.45, -MAP_HEIGHT * 0.45],
        [MAP_WIDTH * 1.45, MAP_HEIGHT * 1.45],
      ])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        layerSelection.attr('transform', event.transform.toString());
        setZoomScale(Number(event.transform.k.toFixed(1)));
      });

    svgSelection.call(zoom);
    svgSelection.call(zoom.transform, d3.zoomIdentity);
    zoomBehaviorRef.current = zoom;
    setZoomScale(1);

    return () => {
      svgSelection.on('.zoom', null);
    };
  }, [location.latitude, location.longitude, radiusKm]);

  const handleZoomBy = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(260)
      .ease(d3.easeCubicOut)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetZoom = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(320)
      .ease(d3.easeCubicOut)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  const focusOnCoordinates = (x: number, y: number, targetScale = 1.8) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const tx = MAP_WIDTH / 2 - x * targetScale;
    const ty = MAP_HEIGHT / 2 - y * targetScale;
    const nextTransform = d3.zoomIdentity.translate(tx, ty).scale(targetScale);
    d3.select(svgRef.current)
      .transition()
      .duration(380)
      .ease(d3.easeCubicOut)
      .call(zoomBehaviorRef.current.transform, nextTransform);
  };

  const mapGeometry = useMemo(
    () =>
      computeMapGeometry({
        location,
        radiusKm,
        points: regional?.points ?? [],
        metric,
      }),
    [location, radiusKm, regional, metric]
  );

  const summary = useMemo(
    () => summarizeRegionalPoints(regional?.points ?? []),
    [regional]
  );

  const activePoint = useMemo(() => {
    if (hoveredPoint) return hoveredPoint;
    return (
      regional?.points.find((p) => p.id === selectedId) ??
      regional?.points[0] ??
      null
    );
  }, [hoveredPoint, regional, selectedId]);

  const handleMonitorPoint = (point: RegionalHotspotPoint) => {
    onSelectLocation({
      id: `regional-${point.latitude}-${point.longitude}`,
      name: `${location.name} (${point.label})`,
      country: location.country,
      admin1: location.admin1,
      latitude: point.latitude,
      longitude: point.longitude,
      timezone: location.timezone || 'auto',
      source: 'open-meteo-geocoding',
    });
  };

  return (
    <section
      aria-label="Regional air quality hotspot map"
      className="rounded-xl border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#16A36A] mb-1">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>D3 Azimuthal Hotspot Radar · Open-Meteo 13-Point Grid</span>
          </div>
          <h2 className="font-display font-semibold text-xl text-[#18231F] dark:text-[#EDF3F0]">
            Regional Air Quality Hotspots Around {location.name}
          </h2>
          <p className="text-xs text-[#5E7068] dark:text-[#91A49B] mt-0.5">
            Compare live pollutant concentration across surrounding corridors to spot
            smog plumes or cleaner breathing zones. Drag to pan, scroll or use
            controls to zoom.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Pollutant map layer"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]"
          >
            {(['usAqi', 'pm25', 'pm10', 'no2'] as MapMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={metric === m}
                onClick={() => setMetric(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  metric === m
                    ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                    : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                }`}
              >
                {METRIC_META[m].label}
              </button>
            ))}
          </div>

          <div
            role="tablist"
            aria-label="Regional scan radius"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF4F0] dark:bg-[#101916]"
          >
            {([60, 120, 200] as ScanRadius[]).map((r) => (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={radiusKm === r}
                onClick={() => setRadiusKm(r)}
                className={`px-2.5 py-1 text-xs font-medium font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  radiusKm === r
                    ? 'bg-white dark:bg-[#1E2E28] text-[#18231F] dark:text-white shadow-sm'
                    : 'text-[#4A5C54] dark:text-[#9CB0A6]'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E65B55]/40 bg-[#E65B55]/10 px-4 py-3 text-xs text-[#9E2A25] dark:text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 relative rounded-xl border border-[#DCE6E0] dark:border-[#24352E] bg-[#F4F8F5] dark:bg-[#0E1613] overflow-hidden min-h-[380px]">
          {loading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60 dark:bg-[#0E1613]/70 backdrop-blur-[2px]">
              <div className="flex items-center gap-2 text-xs font-medium text-[#123D32] dark:text-[#EDF3F0]">
                <Loader2 className="w-4 h-4 animate-spin text-[#16A36A]" aria-hidden="true" />
                <span>Scanning {radiusKm} km radius via Open-Meteo...</span>
              </div>
            </div>
          )}

          <div className="absolute top-3 right-3 z-10 flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleZoomBy(1.35)}
              aria-label="Zoom in map"
              className="w-8 h-8 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] flex items-center justify-center text-[#18231F] dark:text-[#EDF3F0] transition-colors"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomBy(0.74)}
              aria-label="Zoom out map"
              className="w-8 h-8 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white/95 dark:bg-[#15201C]/95 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] flex items-center justify-center text-[#18231F] dark:text-[#EDF3F0] transition-colors"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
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

              <text
                x={MAP_WIDTH / 2}
                y={16}
                textAnchor="middle"
                className="fill-[#354840] dark:fill-[#A9BCB3] text-[11px] font-semibold"
              >
                N
              </text>
              <text
                x={MAP_WIDTH / 2}
                y={MAP_HEIGHT - 8}
                textAnchor="middle"
                className="fill-[#354840] dark:fill-[#A9BCB3] text-[11px] font-semibold"
              >
                S
              </text>
              <text
                x={MAP_WIDTH - 14}
                y={MAP_HEIGHT / 2 + 4}
                textAnchor="middle"
                className="fill-[#354840] dark:fill-[#A9BCB3] text-[11px] font-semibold"
              >
                E
              </text>
              <text
                x={14}
                y={MAP_HEIGHT / 2 + 4}
                textAnchor="middle"
                className="fill-[#354840] dark:fill-[#A9BCB3] text-[11px] font-semibold"
              >
                W
              </text>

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

              {mapGeometry.points.map((pt, idx) => {
                const isSelected = activePoint?.id === pt.id;
                const val = pt[metric];
                const displayVal =
                  val !== null && Number.isFinite(val)
                    ? metric === 'usAqi'
                      ? Math.round(val)
                      : val.toFixed(0)
                    : '—';

                return (
                  <g
                    key={pt.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt.label}: ${METRIC_META[metric].label} ${displayVal}`}
                    onClick={() => {
                      setSelectedId(pt.id);
                      focusOnCoordinates(pt.x, pt.y, pt.isCenter ? 1.35 : 1.75);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(pt.id);
                        focusOnCoordinates(pt.x, pt.y, pt.isCenter ? 1.35 : 1.75);
                      }
                    }}
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    {pt.riskIntensity !== 'normal' && (
                      <>
                        <circle
                          r={pt.radius}
                          fill="none"
                          stroke={pt.color}
                          strokeWidth={pt.riskIntensity === 'high' ? 2 : 1.4}
                          className="hotspot-pulse-ring pointer-events-none"
                          style={{
                            animationDuration:
                              pt.riskIntensity === 'high' ? '2.2s' : '2.9s',
                            animationDelay: `${(idx % 5) * 0.25}s`,
                          }}
                        />
                        {pt.riskIntensity === 'high' && (
                          <circle
                            r={pt.radius}
                            fill="none"
                            stroke={pt.color}
                            strokeWidth={1.2}
                            className="hotspot-pulse-ring pointer-events-none"
                            style={{
                              animationDuration: '2.2s',
                              animationDelay: `${(idx % 5) * 0.25 + 1.1}s`,
                            }}
                          />
                        )}
                      </>
                    )}

                    {isSelected && (
                      <circle
                        r={pt.radius + 5}
                        fill="none"
                        stroke="#123D32"
                        className="dark:stroke-white"
                        strokeWidth={2}
                      />
                    )}

                    <circle
                      r={pt.radius}
                      fill={pt.color}
                      fillOpacity={0.92}
                      stroke="#FFFFFF"
                      strokeWidth={pt.isCenter ? 2.5 : 1.5}
                    />

                    {pt.isCenter && (
                      <circle
                        r={pt.radius + 9}
                        fill="none"
                        stroke={pt.color}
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
                      y={pt.radius + 12}
                      textAnchor="middle"
                      className="fill-[#18231F] dark:fill-[#DCE8E2] text-[9.5px] font-medium pointer-events-none"
                    >
                      {pt.isCenter ? location.name : pt.bearing}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="px-4 py-2.5 border-t border-[#DCE6E0] dark:border-[#24352E] bg-white/90 dark:bg-[#111A17]/90 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#5E7068] dark:text-[#91A49B]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A36A]" aria-hidden="true" />
                <span>Good</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F4B942]" aria-hidden="true" />
                <span>Moderate</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EA7E3C]" aria-hidden="true" />
                <span>Sensitive</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E65B55]" aria-hidden="true" />
                <span>Unhealthy+ (pulsing)</span>
              </span>
            </div>
            <span className="font-mono-tabular">
              Center: {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
            </span>
          </div>
        </div>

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
                    onClick={() => handleMonitorPoint(activePoint)}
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
                    onClick={() => {
                      setSelectedId(summary.peak!.id);
                      const projected = mapGeometry.points.find(
                        (p) => p.id === summary.peak!.id
                      );
                      if (projected) {
                        focusOnCoordinates(projected.x, projected.y, 1.75);
                      }
                    }}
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
                    onClick={() => {
                      setSelectedId(summary.cleanest!.id);
                      const projected = mapGeometry.points.find(
                        (p) => p.id === summary.cleanest!.id
                      );
                      if (projected) {
                        focusOnCoordinates(projected.x, projected.y, 1.75);
                      }
                    }}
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
      </div>
    </section>
  );
}
