import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import { searchLocations } from '../services/api';
import { PRESET_CITIES } from '../hooks/useAirQuality';
import type { GeoLocation } from '../types/breathewise';

interface LocationSelectorProps {
  currentLocation: GeoLocation;
  onSelectLocation: (loc: GeoLocation) => void;
  onDetectLocation: () => void;
  detectingGeo: boolean;
  compact?: boolean;
}

export function LocationSelector({
  currentLocation,
  onSelectLocation,
  onDetectLocation,
  detectingGeo,
  compact = false,
}: LocationSelectorProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const found = await searchLocations(trimmed, controller.signal);
        setResults(found);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearchError(
          err instanceof Error ? err.message : 'Location search failed.'
        );
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleChoose = (loc: GeoLocation) => {
    onSelectLocation(loc);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#556960] dark:text-[#9CB0A6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            role="combobox"
            aria-expanded={open && (query.trim().length >= 2 || searching || Boolean(searchError))}
            aria-controls="city-search-listbox"
            aria-autocomplete="list"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder={`Search city (currently ${currentLocation.name})...`}
            aria-label="Search city for air quality"
            className="w-full h-10 pl-10 pr-9 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#111A17] text-sm text-[#18231F] dark:text-[#EDF3F0] placeholder:text-[#6B7E75] focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              aria-label="Clear city search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7E75] hover:text-[#18231F] dark:hover:text-white p-1"
            >
              <X aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onDetectLocation}
          disabled={detectingGeo}
          className="h-10 px-4 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] text-xs font-medium text-[#123D32] dark:text-[#E9F7EF] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A36A]"
        >
          {detectingGeo ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Navigation className="w-3.5 h-3.5" />
          )}
          <span>Use My Location</span>
        </button>
      </div>

      {!compact && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#5E7068] dark:text-[#91A49B] mr-1">
            Quick cities:
          </span>
          {PRESET_CITIES.map((city) => {
            const active =
              Math.abs(city.latitude - currentLocation.latitude) < 0.05 &&
              Math.abs(city.longitude - currentLocation.longitude) < 0.05;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handleChoose(city)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#123D32] text-white dark:bg-[#16A36A]'
                    : 'bg-[#EEF4F0] dark:bg-[#182520] text-[#354840] dark:text-[#C8D7CF] hover:bg-[#DFECE4] dark:hover:bg-[#22332C]'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      )}

      {open && (query.trim().length >= 2 || searching || searchError) && (
        <div
          id="city-search-listbox"
          role="listbox"
          aria-label="City search results"
          className="absolute left-0 right-0 mt-1.5 z-40 rounded-lg border border-[#D4E0D9] dark:border-[#24352E] bg-white dark:bg-[#15201C] shadow-xl max-h-72 overflow-y-auto"
        >
          {searching && (
            <div className="px-4 py-3 text-xs text-[#5E7068] dark:text-[#9CB0A6] flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#16A36A]" />
              <span>Searching Open-Meteo Geocoding...</span>
            </div>
          )}

          {!searching && searchError && (
            <div className="px-4 py-3 text-xs text-[#E65B55]">{searchError}</div>
          )}

          {!searching && !searchError && results.length === 0 && (
            <div className="px-4 py-3 text-xs text-[#5E7068] dark:text-[#9CB0A6]">
              No matching cities found. Try a larger nearby city name.
            </div>
          )}

          {!searching &&
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => handleChoose(item)}
                className="w-full text-left px-4 py-2.5 hover:bg-[#E9F7EF] dark:hover:bg-[#1D2D27] border-b last:border-b-0 border-[#EDF2EF] dark:border-[#20302A] flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-[#16A36A] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#18231F] dark:text-[#EDF3F0] truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-[#5E7068] dark:text-[#91A49B] truncate">
                      {[item.admin1, item.country].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular text-[#6B7E75] shrink-0">
                  {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                </span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
