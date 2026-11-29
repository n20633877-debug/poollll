import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAirQuality } from '../services/api';
import { useLocalStorage } from './useLocalStorage';
import type { AirQualityPayload, GeoLocation } from '../types/breathewise';

export const PRESET_CITIES: GeoLocation[] = [
  {
    id: 'preset-delhi',
    name: 'New Delhi',
    admin1: 'Delhi',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    source: 'preset',
  },
  {
    id: 'preset-lahore',
    name: 'Lahore',
    admin1: 'Punjab',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
    timezone: 'Asia/Karachi',
    source: 'preset',
  },
  {
    id: 'preset-london',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
    source: 'preset',
  },
  {
    id: 'preset-beijing',
    name: 'Beijing',
    admin1: 'Beijing',
    country: 'China',
    latitude: 39.9042,
    longitude: 116.4074,
    timezone: 'Asia/Shanghai',
    source: 'preset',
  },
  {
    id: 'preset-la',
    name: 'Los Angeles',
    admin1: 'California',
    country: 'United States',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: 'America/Los_Angeles',
    source: 'preset',
  },
];

/**
 * Manages persisted monitoring location, live Open-Meteo telemetry, and memoized location actions.
 */
export function useAirQuality(
  onNotify?: (msg: string, tone?: 'success' | 'error' | 'info') => void
) {
  const [location, setLocation] = useLocalStorage<GeoLocation>(
    'breathewise_location_v1',
    PRESET_CITIES[0]
  );
  const [airQuality, setAirQuality] = useState<AirQualityPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [detectingGeo, setDetectingGeo] = useState<boolean>(false);
  const refreshControllerRef = useRef<AbortController | null>(null);

  const loadData = useCallback(
    async (target: GeoLocation, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAirQuality(
          target.latitude,
          target.longitude,
          target.timezone || 'auto',
          signal
        );
        setAirQuality(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach Open-Meteo air quality service.';
        setError(message);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    refreshControllerRef.current?.abort();
    const controller = new AbortController();
    void loadData(location, controller.signal);
    return () => {
      controller.abort();
      refreshControllerRef.current?.abort();
    };
  }, [location, loadData]);

  const selectLocation = useCallback(
    (next: GeoLocation) => {
      setLocation(next);
      onNotify?.(`Monitoring air quality for ${next.name}, ${next.country}.`, 'info');
    },
    [setLocation, onNotify]
  );

  const refresh = useCallback(() => {
    refreshControllerRef.current?.abort();
    const controller = new AbortController();
    refreshControllerRef.current = controller;
    void loadData(location, controller.signal);
    onNotify?.(`Refreshing Open-Meteo readings for ${location.name}.`, 'info');
  }, [loadData, location, onNotify]);

  const detectCurrentLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.('Browser location detection is unavailable on this device.', 'error');
      return;
    }

    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingGeo(false);
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'auto';
        const detected: GeoLocation = {
          id: `geo-${Date.now()}`,
          name: 'Current Coordinates',
          country: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          timezone: tz,
          source: 'browser-geolocation',
        };
        setLocation(detected);
        onNotify?.('Location updated from your device permissions.', 'success');
      },
      (geoErr) => {
        setDetectingGeo(false);
        const reason =
          geoErr.code === geoErr.PERMISSION_DENIED
            ? 'Location permission was declined. You can search any city manually.'
            : 'Could not determine current coordinates. Please select a city manually.';
        onNotify?.(reason, 'error');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, [setLocation, onNotify]);

  return {
    location,
    airQuality,
    loading,
    error,
    detectingGeo,
    selectLocation,
    refresh,
    detectCurrentLocation,
  };
}
