import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Compass } from 'lucide-react';
import { HotspotDetailPanel } from './HotspotDetailPanel';
import { HotspotMapSvg } from './HotspotMapSvg';
import { fetchRegionalAirQuality } from '../services/api';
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

/**
 * Interactive D3 regional air-quality hotspot radar with zoom/pan controls and corridor summaries.
 */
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

  const handleFocusPointId = (pointId: string) => {
    setSelectedId(pointId);
    const projected = mapGeometry.points.find((p) => p.id === pointId);
    if (projected) {
      focusOnCoordinates(projected.x, projected.y, 1.75);
    }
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
        <HotspotMapSvg
          location={location}
          radiusKm={radiusKm}
          metric={metric}
          loading={loading}
          zoomScale={zoomScale}
          hoveredPoint={hoveredPoint}
          activePoint={activePoint}
          mapGeometry={mapGeometry}
          svgRef={svgRef}
          zoomLayerRef={zoomLayerRef}
          onZoomIn={() => handleZoomBy(1.35)}
          onZoomOut={() => handleZoomBy(0.74)}
          onResetZoom={handleResetZoom}
          onSelectPoint={(pt) => {
            setSelectedId(pt.id);
            focusOnCoordinates(pt.x, pt.y, pt.isCenter ? 1.35 : 1.75);
          }}
          onHoverPoint={setHoveredPoint}
        />

        <HotspotDetailPanel
          radiusKm={radiusKm}
          activePoint={activePoint}
          summary={summary}
          onMonitorPoint={handleMonitorPoint}
          onFocusPointId={handleFocusPointId}
        />
      </div>
    </section>
  );
}
