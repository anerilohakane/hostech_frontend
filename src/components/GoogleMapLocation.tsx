import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IonButton, IonIcon, IonInput, IonSpinner } from '@ionic/react';
import {
  locationOutline,
  locateOutline,
  navigateOutline,
  openOutline,
  searchOutline,
  checkmarkCircleOutline,
} from 'ionicons/icons';
import {
  LocationSuggestion,
  reverseGeocodeHybrid,
  searchLocationsHybrid,
} from '../utils/locationSearch';

export interface LocationValue {
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  mapUrl?: string;
}

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
let googleMapsLoaderPromise: Promise<any> | null = null;

function loadGoogleMapsSdk(apiKey: string): Promise<any> {
  if (!apiKey) return Promise.reject(new Error('No Google Maps API key configured.'));
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR'));
  if (window.google?.maps) return Promise.resolve(window.google);
  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-hosttech-gmaps="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Maps script')));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.dataset.hosttechGmaps = 'true';
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        reject(new Error('Google Maps object unavailable after load'));
      }
    };
    script.onerror = () => {
      googleMapsLoaderPromise = null;
      reject(new Error('Unable to load Google Maps SDK'));
    };
    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

export function hasValidCoordinates(lat?: number | string, lng?: number | string): boolean {
  if (lat === undefined || lat === null || lat === '' || lng === undefined || lng === null || lng === '') {
    return false;
  }
  const nLat = Number(lat);
  const nLng = Number(lng);
  return Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
}

export function formatLocationQuery(loc: LocationValue & { name?: string }): string {
  if (hasValidCoordinates(loc.latitude, loc.longitude)) {
    return `${Number(loc.latitude).toFixed(6)},${Number(loc.longitude).toFixed(6)}`;
  }
  const parts = [loc.name, loc.address, loc.city, loc.state, loc.pincode]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
  return parts.join(', ');
}

export function buildGoogleMapsSearchUrl(loc: LocationValue & { name?: string }): string {
  if (loc.mapUrl && /^https?:\/\//i.test(loc.mapUrl.trim())) {
    return loc.mapUrl.trim();
  }
  const q = formatLocationQuery(loc);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || 'Bengaluru, India')}`;
}

export function buildGoogleMapsDirectionsUrl(loc: LocationValue & { name?: string }): string {
  const q = formatLocationQuery(loc);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q || 'Bengaluru, India')}`;
}

export function buildGoogleMapsEmbedUrl(loc: LocationValue & { name?: string }): string {
  const q = formatLocationQuery(loc);
  return `https://maps.google.com/maps?q=${encodeURIComponent(q || 'Bengaluru, India')}&z=16&output=embed`;
}

function parseGoogleAddressComponents(components: any[] = []): Partial<LocationValue> {
  const findComp = (types: string[]) =>
    components.find((c: any) => types.some((t) => Array.isArray(c.types) && c.types.includes(t)))?.long_name || '';

  const streetNumber = findComp(['street_number']);
  const route = findComp(['route']);
  const sublocality = findComp(['sublocality_level_2', 'sublocality_level_1', 'sublocality', 'neighborhood']);
  const city = findComp(['locality', 'administrative_area_level_2']);
  const state = findComp(['administrative_area_level_1']);
  const pincode = findComp(['postal_code']);

  const lineParts = [[streetNumber, route].filter(Boolean).join(' '), sublocality].filter(Boolean);
  return {
    ...(lineParts.length ? { address: lineParts.join(', ') } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(pincode && /^[1-9][0-9]{5}$/.test(pincode) ? { pincode } : {}),
  };
}

interface GoogleMapLocationPickerProps {
  value: LocationValue;
  onChange: (updates: Partial<LocationValue>) => void;
  propertyName?: string;
  compact?: boolean;
  /** Whether the parent state field is still an untouched default (so a picked location can update it). */
  allowStateOverride?: boolean;
}

export const GoogleMapLocationPicker: React.FC<GoogleMapLocationPickerProps> = ({
  value,
  onChange,
  propertyName,
  compact = false,
  allowStateOverride = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorNote, setErrorNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [selectedSuggestedStreet, setSelectedSuggestedStreet] = useState<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const allowStateOverrideRef = useRef(allowStateOverride);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    allowStateOverrideRef.current = allowStateOverride;
  }, [allowStateOverride]);

  const hasCoords = hasValidCoordinates(value.latitude, value.longitude);

  /**
   * Fills ONLY remaining empty fields (address, city, state, pincode) while always updating map coordinates.
   */
  const applySelectedSuggestion = useCallback((loc: Partial<LocationSuggestion>) => {
    const current = valueRef.current;
    const updates: Partial<LocationValue> = {};
    const filledNames: string[] = [];

    if (!current.address?.trim() && loc.address?.trim()) {
      updates.address = loc.address.trim();
      filledNames.push('Street Address');
      setSelectedSuggestedStreet(null);
    } else if (
      loc.address?.trim() &&
      current.address?.trim() &&
      loc.address.trim().toLowerCase() !== current.address.trim().toLowerCase()
    ) {
      setSelectedSuggestedStreet(loc.address.trim());
    } else {
      setSelectedSuggestedStreet(null);
    }

    if (!current.city?.trim() && loc.city?.trim()) {
      updates.city = loc.city.trim();
      filledNames.push(`City (${loc.city.trim()})`);
    }

    if (!current.pincode?.trim() && loc.pincode?.trim()) {
      updates.pincode = loc.pincode.trim();
      filledNames.push(`Pincode (${loc.pincode.trim()})`);
    }

    if ((!current.state?.trim() || allowStateOverrideRef.current) && loc.state?.trim()) {
      if (loc.state.trim() !== current.state?.trim()) {
        updates.state = loc.state.trim();
        filledNames.push(`State (${loc.state.trim()})`);
      }
    }

    if (loc.latitude !== undefined && loc.longitude !== undefined) {
      updates.latitude = loc.latitude;
      updates.longitude = loc.longitude;
      updates.mapUrl =
        loc.mapUrl || `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
    }

    onChangeRef.current(updates);
    lookupSeqRef.current += 1;
    setSuggestions([]);
    setErrorNote(null);

    if (filledNames.length > 0) {
      setStatusNote(`Location selected • Auto-filled ${filledNames.join(', ')}.`);
    } else if (loc.latitude !== undefined) {
      setStatusNote(`Location pinned at ${Number(loc.latitude).toFixed(5)}, ${Number(loc.longitude).toFixed(5)}.`);
    }
  }, []);

  const reverseGeocodeWithGoogleOrFallback = async (lat: number, lng: number) => {
    if (window.google?.maps?.Geocoder) {
      try {
        const geocoder = new window.google.maps.Geocoder();
        const res = await geocoder.geocode({ location: { lat, lng } });
        const first = res?.results?.[0];
        if (first) {
          const parsed = parseGoogleAddressComponents(first.address_components);
          return {
            address: parsed.address || first.formatted_address,
            city: parsed.city,
            state: parsed.state,
            pincode: parsed.pincode,
          };
        }
      } catch {
        // Fallback below
      }
    }

    const res = await reverseGeocodeHybrid(lat, lng);
    return {
      address: res.address,
      city: res.city,
      state: res.state,
      pincode: res.pincode,
    };
  };

  useEffect(() => {
    let cancelled = false;
    if (!GOOGLE_MAPS_API_KEY) return;

    loadGoogleMapsSdk(GOOGLE_MAPS_API_KEY)
      .then((google) => {
        if (cancelled || !mapContainerRef.current) return;

        const initialLat = hasValidCoordinates(valueRef.current.latitude, valueRef.current.longitude)
          ? Number(valueRef.current.latitude)
          : 18.5204;
        const initialLng = hasValidCoordinates(valueRef.current.latitude, valueRef.current.longitude)
          ? Number(valueRef.current.longitude)
          : 73.8567;

        const map = new google.maps.Map(mapContainerRef.current, {
          center: { lat: initialLat, lng: initialLng },
          zoom: hasValidCoordinates(valueRef.current.latitude, valueRef.current.longitude) ? 16 : 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        const marker = new google.maps.Marker({
          position: { lat: initialLat, lng: initialLng },
          map,
          draggable: true,
          title: propertyName || 'PG Location Pin',
        });

        const applyCoordinates = async (lat: number, lng: number) => {
          const cleanLat = Number(lat.toFixed(7));
          const cleanLng = Number(lng.toFixed(7));
          const addrUpdates = await reverseGeocodeWithGoogleOrFallback(cleanLat, cleanLng);
          applySelectedSuggestion({
            ...addrUpdates,
            latitude: cleanLat,
            longitude: cleanLng,
            mapUrl: `https://www.google.com/maps/search/?api=1&query=${cleanLat},${cleanLng}`,
          });
        };

        map.addListener('click', (evt: any) => {
          if (!evt?.latLng) return;
          const lat = evt.latLng.lat();
          const lng = evt.latLng.lng();
          marker.setPosition({ lat, lng });
          map.panTo({ lat, lng });
          void applyCoordinates(lat, lng);
        });

        marker.addListener('dragend', (evt: any) => {
          if (!evt?.latLng) return;
          const lat = evt.latLng.lat();
          const lng = evt.latLng.lng();
          map.panTo({ lat, lng });
          void applyCoordinates(lat, lng);
        });

        mapInstanceRef.current = map;
        markerInstanceRef.current = marker;
        setSdkReady(true);
      })
      .catch(() => {
        setSdkReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applySelectedSuggestion, propertyName]);

  // Keep Google Maps JS marker synced when coordinates update via GPS or suggestion click
  useEffect(() => {
    if (!sdkReady || !mapInstanceRef.current || !markerInstanceRef.current) return;
    if (!hasValidCoordinates(value.latitude, value.longitude)) return;
    const pos = { lat: Number(value.latitude), lng: Number(value.longitude) };
    markerInstanceRef.current.setPosition(pos);
    mapInstanceRef.current.panTo(pos);
    if ((mapInstanceRef.current.getZoom?.() || 0) < 15) {
      mapInstanceRef.current.setZoom(16);
    }
  }, [sdkReady, value.latitude, value.longitude]);

  const handleUseCurrentLocation = () => {
    setErrorNote(null);
    setStatusNote(null);
    setSuggestions([]);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorNote('Location services are not available on this device.');
      return;
    }

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(7));
        const lng = Number(position.coords.longitude.toFixed(7));
        const addrUpdates = await reverseGeocodeWithGoogleOrFallback(lat, lng);
        applySelectedSuggestion({
          ...addrUpdates,
          latitude: lat,
          longitude: lng,
          mapUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        });
        setBusy(false);
      },
      (err) => {
        setBusy(false);
        if (err.code === 1) {
          setErrorNote('Location permission denied. Enable GPS permission or search an address below.');
        } else if (err.code === 3) {
          setErrorNote('Location request timed out. Try again or search an address below.');
        } else {
          setErrorNote('Unable to detect GPS coordinates right now. You can search an address instead.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const runAddressLookup = useCallback(async (rawQuery: string, autoTriggered = false) => {
    const query = rawQuery.trim();
    if (query.length < 3) {
      if (!autoTriggered) {
        setErrorNote('Enter an area, street, landmark, or PG address to find matching locations.');
      }
      return;
    }

    const requestSeq = ++lookupSeqRef.current;
    setBusy(true);
    if (!autoTriggered) {
      setErrorNote(null);
      setStatusNote(null);
    }

    try {
      let found: LocationSuggestion[] = [];

      if (window.google?.maps?.Geocoder) {
        try {
          const geocoder = new window.google.maps.Geocoder();
          const res = await geocoder.geocode({ address: query });
          if (Array.isArray(res?.results) && res.results.length > 0) {
            found = res.results.slice(0, 5).map((r: any, idx: number) => {
              const lat = Number(Number(r.geometry.location.lat()).toFixed(7));
              const lng = Number(Number(r.geometry.location.lng()).toFixed(7));
              const parsed = parseGoogleAddressComponents(r.address_components);
              return {
                id: `gm_${r.place_id || idx}`,
                title: r.formatted_address?.split(',')[0] || parsed.address || 'Selected Location',
                subtitle: r.formatted_address || [parsed.city, parsed.state, parsed.pincode].filter(Boolean).join(', '),
                address: parsed.address || r.formatted_address || '',
                city: parsed.city || '',
                state: parsed.state || '',
                pincode: parsed.pincode || '',
                latitude: lat,
                longitude: lng,
                mapUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
              };
            });
          }
        } catch {
          // Fall through to hybrid geocoder
        }
      }

      if (found.length === 0) {
        found = await searchLocationsHybrid(query, valueRef.current.city);
      }

      if (lookupSeqRef.current !== requestSeq) {
        return;
      }

      if (found.length > 0) {
        setSuggestions(found);
        setErrorNote(null);
        if (!autoTriggered) {
          setStatusNote('Tap a matching address below to pin it on Google Maps and fill empty fields.');
        }
      } else {
        setSuggestions([]);
        if (!autoTriggered) {
          setErrorNote('No exact match found. Try adding landmark, area, or city (e.g. "Narhe, Pune").');
        }
      }
    } catch {
      if (!autoTriggered) {
        setErrorNote('Could not reach location search right now. Map preview still uses your typed address.');
      }
    } finally {
      setBusy(false);
    }
  }, []);

  // Debounced auto-suggestions when typing in Map Search OR typing Street Address while City/Pincode is still empty
  const effectiveLookupInput = useMemo(() => {
    if (searchQuery.trim().length >= 3) return searchQuery.trim();
    const typedAddr = value.address?.trim() || '';
    if (typedAddr.length >= 4 && (!value.city?.trim() || !value.pincode?.trim())) {
      return [typedAddr, value.city].filter(Boolean).join(', ');
    }
    return '';
  }, [searchQuery, value.address, value.city, value.pincode]);

  useEffect(() => {
    if (!effectiveLookupInput) {
      if (!searchQuery.trim()) setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void runAddressLookup(effectiveLookupInput, true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [effectiveLookupInput, searchQuery, runAddressLookup]);

  const handleManualLocateClick = () => {
    const query =
      searchQuery.trim() ||
      [propertyName, value.address, value.city, value.state, value.pincode].filter(Boolean).join(', ');
    void runAddressLookup(query, false);
  };

  const embedUrl = useMemo(
    () =>
      buildGoogleMapsEmbedUrl({
        address: value.address,
        city: value.city,
        state: value.state,
        pincode: value.pincode,
        latitude: value.latitude,
        longitude: value.longitude,
        mapUrl: value.mapUrl,
        name: searchQuery.trim() || propertyName,
      }),
    [
      value.latitude,
      value.longitude,
      value.address,
      value.city,
      value.state,
      value.pincode,
      value.mapUrl,
      searchQuery,
      propertyName,
    ]
  );

  const externalMapUrl = useMemo(
    () =>
      buildGoogleMapsSearchUrl({
        address: value.address,
        city: value.city,
        state: value.state,
        pincode: value.pincode,
        latitude: value.latitude,
        longitude: value.longitude,
        mapUrl: value.mapUrl,
        name: searchQuery.trim() || propertyName,
      }),
    [
      value.latitude,
      value.longitude,
      value.address,
      value.city,
      value.state,
      value.pincode,
      value.mapUrl,
      searchQuery,
      propertyName,
    ]
  );

  const hasPreviewTarget = Boolean(
    hasCoords || searchQuery.trim() || value.address?.trim() || value.city?.trim() || value.pincode?.trim()
  );

  return (
    <div
      style={{
        background: '#f8fafc',
        border: '1px solid #cbd5e1',
        borderRadius: '14px',
        padding: compact ? '12px' : '14px',
        marginTop: '12px',
        marginBottom: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <IonIcon icon={locationOutline} style={{ color: '#326d75', fontSize: '18px' }} />
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
            Google Maps Location
          </span>
          {hasCoords && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: '#dcfce7',
                color: '#15803d',
                fontSize: '10px',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '999px',
              }}
            >
              <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '12px' }} />
              PINNED
            </span>
          )}
        </div>

        <IonButton
          type="button"
          size="small"
          fill="outline"
          disabled={busy}
          onClick={handleUseCurrentLocation}
          style={{
            '--border-color': '#326d75',
            '--color': '#326d75',
            '--border-radius': '10px',
            fontWeight: 700,
            fontSize: '11px',
            margin: 0,
            height: '32px',
          }}
        >
          {busy ? (
            <IonSpinner name="crescent" style={{ width: '14px', height: '14px', marginRight: '6px' }} />
          ) : (
            <IonIcon icon={locateOutline} slot="start" />
          )}
          Use GPS Location
        </IonButton>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <div
          style={{
            flex: 1,
            minWidth: 0,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '0 10px',
          }}
        >
          <IonInput
            placeholder="Search PG, landmark, area, or city..."
            value={searchQuery}
            onIonInput={(e) => setSearchQuery(String(e.detail.value ?? ''))}
            onIonChange={(e) => setSearchQuery(String(e.detail.value ?? ''))}
            style={{ '--padding-top': '8px', '--padding-bottom': '8px', fontSize: '13px' }}
          />
        </div>
        <IonButton
          type="button"
          size="small"
          disabled={busy}
          onClick={handleManualLocateClick}
          style={{
            '--background': '#326d75',
            '--color': '#ffffff',
            '--border-radius': '10px',
            height: '38px',
            fontWeight: 700,
            margin: 0,
            flexShrink: 0,
          }}
        >
          <IonIcon icon={searchOutline} slot="start" />
          Locate
        </IonButton>
      </div>

      {/* Clickable Suggested Locations List */}
      {suggestions.length > 0 && (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #99d5cf',
            borderRadius: '12px',
            overflow: 'hidden',
            marginBottom: '10px',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div
            style={{
              padding: '7px 10px',
              background: '#f0fdfa',
              borderBottom: '1px solid #ccfbf1',
              fontSize: '11px',
              fontWeight: 800,
              color: '#115e59',
            }}
          >
            Tap a matching location to pin & fill empty fields:
          </div>
          {suggestions.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => applySelectedSuggestion(item)}
              style={{
                width: '100%',
                textAlign: 'left',
                background: '#ffffff',
                border: 'none',
                borderBottom: idx < suggestions.length - 1 ? '1px solid #f1f5f9' : 'none',
                padding: '9px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.title}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: '#64748b',
                    marginTop: '2px',
                    lineHeight: 1.3,
                  }}
                >
                  {item.subtitle || [item.address, item.city, item.state, item.pincode].filter(Boolean).join(', ')}
                </div>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#326d75',
                  background: '#f0fdfa',
                  border: '1px solid #99d5cf',
                  borderRadius: '8px',
                  padding: '4px 8px',
                  flexShrink: 0,
                }}
              >
                Select
              </span>
            </button>
          ))}
        </div>
      )}

      {statusNote && (
        <div style={{ fontSize: '11px', color: '#15803d', fontWeight: 700, marginBottom: '8px' }}>
          {statusNote}
        </div>
      )}

      {selectedSuggestedStreet && (
        <div style={{ marginBottom: '8px' }}>
          <button
            type="button"
            onClick={() => {
              onChangeRef.current({ address: selectedSuggestedStreet });
              setSelectedSuggestedStreet(null);
            }}
            style={{
              background: '#ffffff',
              border: '1px dashed #326d75',
              borderRadius: '8px',
              padding: '5px 9px',
              fontSize: '11px',
              fontWeight: 700,
              color: '#326d75',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Update Street Address to “{selectedSuggestedStreet}”
          </button>
        </div>
      )}

      {errorNote && (
        <div style={{ fontSize: '11px', color: '#b45309', fontWeight: 600, marginBottom: '8px' }}>
          {errorNote}
        </div>
      )}

      {GOOGLE_MAPS_API_KEY && (
        <div
          ref={mapContainerRef}
          style={{
            width: '100%',
            height: sdkReady ? (compact ? '180px' : '220px') : '0px',
            borderRadius: '12px',
            overflow: 'hidden',
            border: sdkReady ? '1px solid #cbd5e1' : 'none',
            marginBottom: sdkReady ? '10px' : '0px',
          }}
        />
      )}

      {!sdkReady && hasPreviewTarget && (
        <div
          style={{
            width: '100%',
            height: compact ? '180px' : '210px',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            background: '#e2e8f0',
            marginBottom: '10px',
          }}
        >
          <iframe
            title="HostTech PG Google Map Preview"
            src={embedUrl}
            style={{ width: '100%', height: '100%', border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}

      {!sdkReady && !hasPreviewTarget && (
        <div
          style={{
            padding: '14px 12px',
            borderRadius: '10px',
            border: '1px dashed #94a3b8',
            background: '#ffffff',
            textAlign: 'center',
            fontSize: '12px',
            color: '#64748b',
            marginBottom: '8px',
          }}
        >
          Tap <strong>Use GPS Location</strong> or search above to pin your PG and fill address details.
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '11px', color: '#475569', fontWeight: 600 }}>
          {hasCoords
            ? `GPS: ${Number(value.latitude).toFixed(5)}, ${Number(value.longitude).toFixed(5)}`
            : 'Map preview syncs automatically with your address'}
        </span>

        {hasPreviewTarget && (
          <a
            href={externalMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#326d75',
              textDecoration: 'none',
            }}
          >
            <IonIcon icon={openOutline} style={{ fontSize: '14px' }} />
            Open in Google Maps
          </a>
        )}
      </div>
    </div>
  );
};

interface GoogleMapPreviewCardProps extends LocationValue {
  name?: string;
  height?: number;
  title?: string;
  showDirections?: boolean;
  onEditLocation?: () => void;
}

export const GoogleMapPreviewCard: React.FC<GoogleMapPreviewCardProps> = ({
  name,
  address,
  city,
  state,
  pincode,
  latitude,
  longitude,
  mapUrl,
  height = 190,
  title = 'PG Location on Google Maps',
  showDirections = true,
  onEditLocation,
}) => {
  const loc = { name, address, city, state, pincode, latitude, longitude, mapUrl };
  const hasCoords = hasValidCoordinates(latitude, longitude);
  const fullAddress = [address, city, state, pincode]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean)
    .join(', ');

  if (!hasCoords && !fullAddress) {
    return null;
  }

  const embedUrl = buildGoogleMapsEmbedUrl(loc);
  const searchUrl = buildGoogleMapsSearchUrl(loc);
  const directionsUrl = buildGoogleMapsDirectionsUrl(loc);

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: '14px',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '10px',
          marginBottom: '10px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <IonIcon icon={locationOutline} style={{ color: '#326d75', fontSize: '17px', flexShrink: 0 }} />
            <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
          </div>
          {fullAddress && (
            <p style={{ margin: '4px 0 0 23px', fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
              {fullAddress}
            </p>
          )}
        </div>

        {onEditLocation && (
          <IonButton
            type="button"
            size="small"
            fill="outline"
            onClick={onEditLocation}
            style={{
              '--border-color': '#326d75',
              '--color': '#326d75',
              '--border-radius': '10px',
              fontSize: '11px',
              fontWeight: 700,
              margin: 0,
              height: '30px',
              flexShrink: 0,
            }}
          >
            Update Pin
          </IonButton>
        )}
      </div>

      <div
        style={{
          width: '100%',
          height: `${height}px`,
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #cbd5e1',
          background: '#e2e8f0',
        }}
      >
        <iframe
          title={`${name || 'PG'} Google Map`}
          src={embedUrl}
          style={{ width: '100%', height: '100%', border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginTop: '10px',
          flexWrap: 'wrap',
        }}
      >
        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            flex: 1,
            minWidth: '130px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '9px 12px',
            borderRadius: '10px',
            border: '1px solid #326d75',
            color: '#326d75',
            background: '#f0fdfa',
            fontSize: '12px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          <IonIcon icon={openOutline} style={{ fontSize: '15px' }} />
          View on Google Maps
        </a>

        {showDirections && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: 1,
              minWidth: '130px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '9px 12px',
              borderRadius: '10px',
              background: '#326d75',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              textDecoration: 'none',

            }}
          >
            <IonIcon icon={navigateOutline} style={{ fontSize: '15px' }} />
            Get Directions
          </a>
        )}
      </div>
    </div>
  );
};
