/**
 * Geocoding utilities.
 *
 * The browser talks only to the same-origin AstroDay endpoint. The server
 * endpoint calls Nominatim with an identifying User-Agent and shared caching.
 */

import { findTimezoneByCoordinates, findTimezoneInfoByCoordinates, getTimezoneDisplayName } from './timezones';

export interface GeocodingResult {
  latitude: number;
  longitude: number;
  displayName: string;
  timezone: string;
  timezoneAccuracy: 'matched-region' | 'estimated-longitude';
}

interface NominatimSearchItem {
  lat: string;
  lon: string;
  display_name: string;
}

interface GeocodingApiError {
  error?: string;
}

const GEOCODING_API_PATH = '/api/geocoding';

async function readApiError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = (await response.json()) as GeocodingApiError;
    if (body.error) return new Error(body.error);
  } catch {
    // Use a stable message if the server did not return JSON.
  }

  if (response.status === 429 || response.status === 503) {
    return new Error('Сервис поиска временно ограничил запросы. Подождите немного и попробуйте снова.');
  }
  return new Error(fallback);
}

/**
 * Search is submitted explicitly by the user; this is not autocomplete.
 * Requests go to our same-origin API so upstream errors are returned as
 * ordinary JSON instead of being hidden by browser CORS handling.
 */
export async function geocodePlace(query: string, signal?: AbortSignal): Promise<GeocodingResult[]> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) throw new Error('Введите название места');

  const params = new URLSearchParams({ mode: 'search', q: trimmedQuery });
  try {
    const response = await fetch(`${GEOCODING_API_PATH}?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw await readApiError(response, 'Не удалось найти место. Попробуйте ещё раз.');
    }

    const data = (await response.json()) as NominatimSearchItem[];
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Место не найдено. Попробуйте другое название');
    }

    return data.map((item) => {
      const latitude = Number.parseFloat(item.lat);
      const longitude = Number.parseFloat(item.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error('Сервис геокодирования вернул некорректные координаты');
      }

      const timezoneInfo = findTimezoneInfoByCoordinates(latitude, longitude);
      return {
        latitude,
        longitude,
        displayName: item.display_name,
        timezone: timezoneInfo.timezone,
        timezoneAccuracy: timezoneInfo.accuracy,
      };
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    console.error('Geocoding error:', error);
    throw error;
  }
}

/** Get timezone from coordinates. */
export function getTimezoneFromCoordinates(latitude: number, longitude: number): string {
  return findTimezoneByCoordinates(latitude, longitude);
}

export function getTimezoneInfoFromCoordinates(latitude: number, longitude: number) {
  return findTimezoneInfoByCoordinates(latitude, longitude);
}

/** Get historical timezone offset for a specific date and location. */
export function getHistoricalTimezone(latitude: number, longitude: number, _date?: Date): string {
  return findTimezoneByCoordinates(latitude, longitude);
}

/** Reverse geocode through the same-origin API; fall back to coordinates on failure. */
export async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Некорректные координаты для определения адреса');
  }

  const params = new URLSearchParams({
    mode: 'reverse',
    lat: String(latitude),
    lon: String(longitude),
  });

  try {
    const response = await fetch(`${GEOCODING_API_PATH}?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw await readApiError(response, 'Не удалось определить название места.');
    }

    const data = (await response.json()) as { display_name?: string };
    return data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
  }
}

/** Get timezone information for display. */
export function getTimezoneInfo(timezone: string, date?: Date): string {
  return getTimezoneDisplayName(timezone, date);
}
