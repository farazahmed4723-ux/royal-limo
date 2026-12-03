"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Loader2, AlertCircle, Plane, Building2, Navigation } from "lucide-react";

export interface SelectedPlacePayload {
  address: string;
  placeId?: string;
  lat?: number;
  lng?: number;
}

interface AutocompleteSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
  types?: string[];
}

export interface PopularLocationPreset {
  label: string;
  address: string;
  lat?: number;
  lng?: number;
  isAirport?: boolean;
}

export const GTA_POPULAR_LOCATIONS: PopularLocationPreset[] = [
  {
    label: "Toronto Pearson International Airport (YYZ) — Terminal 1",
    address: "Toronto Pearson International Airport (YYZ), Terminal 1, Mississauga, ON",
    lat: 43.6817,
    lng: -79.612,
    isAirport: true,
  },
  {
    label: "Toronto Pearson International Airport (YYZ) — Terminal 3",
    address: "Toronto Pearson International Airport (YYZ), Terminal 3, Mississauga, ON",
    lat: 43.6867,
    lng: -79.6197,
    isAirport: true,
  },
  {
    label: "Billy Bishop Toronto City Airport (YTZ)",
    address: "Billy Bishop Toronto City Airport (YTZ), 2 Eireann Quay, Toronto, ON",
    lat: 43.6285,
    lng: -79.3962,
    isAirport: true,
  },
  {
    label: "Downtown Toronto Financial District (Bay St)",
    address: "100 King St W, Toronto, ON M5X 1C9, Canada",
    lat: 43.6487,
    lng: -79.3817,
  },
  {
    label: "The Ritz-Carlton, Toronto",
    address: "181 Wellington St W, Toronto, ON M5V 3G7, Canada",
    lat: 43.6454,
    lng: -79.387,
  },
  {
    label: "Fairmont Royal York, Toronto",
    address: "100 Front St W, Toronto, ON M5J 1E3, Canada",
    lat: 43.6459,
    lng: -79.3814,
  },
  {
    label: "Square One Shopping Centre, Mississauga",
    address: "100 City Centre Dr, Mississauga, ON L5B 2C9, Canada",
    lat: 43.5933,
    lng: -79.6424,
  },
  {
    label: "Markham Civic Centre / Hwy 7",
    address: "101 Town Centre Blvd, Markham, ON L3R 9W3, Canada",
    lat: 43.8561,
    lng: -79.337,
  },
];

function generateSessionToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `r12-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

interface AddressAutocompleteInputProps {
  value: string;
  onChangeText: (value: string) => void;
  onSelectPlace: (place: SelectedPlacePayload) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  inputClassName?: string;
  iconColorClassName?: string;
  showLeadingIcon?: boolean;
  showGpsButton?: boolean;
  isLocating?: boolean;
  onRequestGps?: () => void;
  ariaLabel?: string;
  id?: string;
  name?: string;
  dropdownAlign?: "left" | "right";
  dropdownWidthClass?: string;
}

export default function AddressAutocompleteInput({
  value,
  onChangeText,
  onSelectPlace,
  placeholder = "Airport, Hotel, Postal Code or Street Address",
  required = false,
  disabled = false,
  inputClassName = "",
  iconColorClassName = "text-[var(--accent-gold)]",
  showLeadingIcon = true,
  showGpsButton = false,
  isLocating = false,
  onRequestGps,
  ariaLabel,
  id,
  name,
  dropdownAlign = "left",
  dropdownWidthClass = "w-full",
}: AddressAutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResolvingDetails, setIsResolvingDetails] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const sessionTokenRef = useRef<string>(generateSessionToken());
  const abortControllerRef = useRef<AbortController | null>(null);
  // Suppress re-fetching immediately after selecting an option
  const suppressNextFetchRef = useRef<boolean>(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, []);

  // Debounced Places API (New) autocomplete fetch
  useEffect(() => {
    if (!isOpen) return;
    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }

    const query = value.trim();
    if (query.length < 2) {
      const clearTimer = setTimeout(() => {
        setSuggestions([]);
        setErrorMsg(null);
        setIsLoading(false);
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    const timer = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setErrorMsg(null);

      try {
        const res = await fetch("/api/places/autocomplete/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: query,
            sessionToken: sessionTokenRef.current,
          }),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          setSuggestions([]);
          setErrorMsg(
            data.error ||
              "Unable to fetch live address suggestions right now. Please enter your full address."
          );
          return;
        }

        const list = Array.isArray(data.suggestions) ? data.suggestions : [];
        setSuggestions(list);
        setHighlightedIdx(-1);
        if (list.length === 0) {
          setErrorMsg(null);
        }
      } catch (err: unknown) {
        if ((err as Error)?.name === "AbortError") return;
        setSuggestions([]);
        setErrorMsg("Address search connection interrupted. Please retry or type your full address.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [value, isOpen]);

  const handleChooseSuggestion = useCallback(
    async (suggestion: AutocompleteSuggestion) => {
      suppressNextFetchRef.current = true;
      const chosenText = suggestion.fullText || suggestion.mainText;
      onChangeText(chosenText);
      setIsOpen(false);
      setSuggestions([]);
      setErrorMsg(null);
      setIsResolvingDetails(true);

      const tokenToClose = sessionTokenRef.current;
      // Rotate session token for the next distinct search session
      sessionTokenRef.current = generateSessionToken();

      try {
        const res = await fetch("/api/places/details/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            placeId: suggestion.placeId,
            sessionToken: tokenToClose,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.place) {
          const finalAddr =
            suggestion.types?.includes("airport") && suggestion.mainText
              ? `${suggestion.mainText}, ${data.place.formattedAddress}`
              : data.place.formattedAddress || chosenText;
          onChangeText(finalAddr);
          onSelectPlace({
            address: finalAddr,
            placeId: data.place.placeId || suggestion.placeId,
            lat: data.place.lat,
            lng: data.place.lng,
          });
        } else {
          // Still preserve placeId & selected text cleanly if details lookup degrades
          onSelectPlace({
            address: chosenText,
            placeId: suggestion.placeId,
          });
        }
      } catch {
        onSelectPlace({
          address: chosenText,
          placeId: suggestion.placeId,
        });
      } finally {
        setIsResolvingDetails(false);
      }
    },
    [onChangeText, onSelectPlace]
  );

  const handleChoosePopular = useCallback(
    (preset: PopularLocationPreset) => {
      suppressNextFetchRef.current = true;
      onChangeText(preset.address);
      setIsOpen(false);
      setSuggestions([]);
      setErrorMsg(null);
      onSelectPlace({
        address: preset.address,
        lat: preset.lat,
        lng: preset.lng,
      });
    },
    [onChangeText, onSelectPlace]
  );

  const filteredPopular = GTA_POPULAR_LOCATIONS.filter((loc) => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return loc.label.toLowerCase().includes(q) || loc.address.toLowerCase().includes(q);
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;
    const total = suggestions.length > 0 ? suggestions.length : filteredPopular.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % Math.max(1, total));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? Math.max(0, total - 1) : prev - 1));
    } else if (e.key === "Enter" && highlightedIdx >= 0) {
      e.preventDefault();
      if (suggestions.length > 0 && suggestions[highlightedIdx]) {
        void handleChooseSuggestion(suggestions[highlightedIdx]);
      } else if (filteredPopular[highlightedIdx]) {
        handleChoosePopular(filteredPopular[highlightedIdx]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const listboxId = id ? `${id}-listbox` : `addr-listbox-${name || "places"}`;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        {showLeadingIcon && (
          <MapPin
            className={`pointer-events-none absolute left-3.5 w-4 h-4 flex-shrink-0 ${iconColorClassName}`}
          />
        )}
        <input
          id={id}
          name={name}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-label={ariaLabel || placeholder}
          autoComplete="off"
          required={required}
          disabled={disabled}
          value={value}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setTimeout(() => setIsOpen(false), 160);
          }}
          onChange={(e) => {
            onChangeText(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={inputClassName}
        />

        {(isLoading || isResolvingDetails) && (
          <Loader2
            className={`pointer-events-none absolute ${
              showGpsButton ? "right-9" : "right-3"
            } w-4 h-4 animate-spin text-[var(--accent-gold)]`}
          />
        )}

        {showGpsButton && onRequestGps && (
          <button
            type="button"
            onClick={onRequestGps}
            disabled={isLocating || disabled}
            title="Use Current GPS Location"
            aria-label="Use Current GPS Location"
            className="absolute right-2.5 p-1 text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
          </button>
        )}
      </div>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className={`absolute ${
            dropdownAlign === "right" ? "right-0" : "left-0"
          } ${dropdownWidthClass} mt-1.5 z-30 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl shadow-black/40 max-h-72 overflow-y-auto overscroll-contain`}
        >
          {/* Loading Indicator */}
          {isLoading && (
            <div className="px-3.5 py-2.5 flex items-center gap-2 text-xs text-[var(--text-secondary)] border-b border-[var(--border-subtle)]/60">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-gold)]" />
              <span>Searching Canadian addresses, airports &amp; landmarks...</span>
            </div>
          )}

          {/* Error Feedback (never silently swallow failures) */}
          {errorMsg && (
            <div className="px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-amber-400 bg-amber-500/10 border-b border-amber-500/25">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Live Google Places (New) Suggestions */}
          {suggestions.length > 0 ? (
            <>
              <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--accent-gold)] bg-[var(--bg-secondary)]/80 border-b border-[var(--border-subtle)]">
                Google Maps Live Results
              </div>
              {suggestions.map((s, idx) => {
                const isAirport =
                  s.types?.includes("airport") ||
                  /airport|pearson|yyz|ytz|terminal/i.test(s.fullText);
                return (
                  <button
                    key={s.placeId}
                    type="button"
                    role="option"
                    aria-selected={idx === highlightedIdx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      void handleChooseSuggestion(s);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors flex items-start gap-2.5 border-b border-[var(--border-subtle)]/40 last:border-b-0 cursor-pointer ${
                      idx === highlightedIdx
                        ? "bg-[var(--bg-secondary)] text-[var(--accent-gold)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                    }`}
                  >
                    {isAirport ? (
                      <Plane className="w-3.5 h-3.5 mt-0.5 text-[var(--accent-gold)] flex-shrink-0" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 mt-0.5 text-[var(--accent-gold)] flex-shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[var(--text-primary)] truncate">
                        {s.mainText}
                      </div>
                      {s.secondaryText && (
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {s.secondaryText}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              {!isLoading && value.trim().length >= 2 && !errorMsg && (
                <div className="px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)] border-b border-[var(--border-subtle)]/50">
                  No exact Google Places match for &ldquo;{value.trim()}&rdquo;. Try adding city or postal code, or pick a popular GTA hub below.
                </div>
              )}

              {filteredPopular.length > 0 && (
                <>
                  <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--accent-gold)] bg-[var(--bg-secondary)]/80 border-b border-[var(--border-subtle)]">
                    Popular GTA Airports &amp; Destinations
                  </div>
                  {filteredPopular.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      role="option"
                      aria-selected={idx === highlightedIdx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleChoosePopular(preset);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors flex items-start gap-2.5 border-b border-[var(--border-subtle)]/40 last:border-b-0 cursor-pointer ${
                        idx === highlightedIdx
                          ? "bg-[var(--bg-secondary)] text-[var(--accent-gold)]"
                          : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                      }`}
                    >
                      {preset.isAirport ? (
                        <Plane className="w-3.5 h-3.5 mt-0.5 text-[var(--accent-gold)] flex-shrink-0" />
                      ) : (
                        <Building2 className="w-3.5 h-3.5 mt-0.5 text-[var(--accent-gold)] flex-shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-[var(--text-primary)] truncate">
                          {preset.label}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {preset.address}
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
