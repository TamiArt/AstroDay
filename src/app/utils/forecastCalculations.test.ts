import assert from 'node:assert/strict';
import { calculateDayForecast, getForecastProfileKey, getForecastTimezone } from './forecastCalculations';
import { formatDateKey } from './dateUtils';
import type { UserProfile } from './storage';

const baseProfile: UserProfile = {
  name: 'Test',
  birthDate: '1990-01-01',
  birthTime: '12:00',
  birthPlace: 'London',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
  timezoneAccuracy: 'manual',
};

const first = getForecastProfileKey(baseProfile);
assert.equal(getForecastTimezone(baseProfile), Intl.DateTimeFormat().resolvedOptions().timeZone, 'Without a saved current location, forecasts must use the device timezone, not the birth timezone');
const second = getForecastProfileKey({ ...baseProfile });
assert.equal(first, second, 'Equivalent profiles must produce the same cache key');

const moved = getForecastProfileKey({
  ...baseProfile,
  currentLocationMode: 'current',
  currentLocation: {
    place: 'Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    timezone: 'Europe/Paris',
    timezoneAccuracy: 'manual',
    lastUpdated: '2026-08-19T00:00:00.000Z',
  },
});
assert.notEqual(first, moved, 'Current location changes must invalidate forecast cache');
const unconfirmedSavedPlace = { ...baseProfile, currentLocation: { place: 'Paris', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', timezoneAccuracy: 'manual' as const, lastUpdated: '2026-08-19T00:00:00.000Z' } };
assert.equal(getForecastTimezone(unconfirmedSavedPlace), Intl.DateTimeFormat().resolvedOptions().timeZone, 'A saved place must not be used until the user confirms it');
const selectedBirthPlace = { ...unconfirmedSavedPlace, currentLocationMode: 'birth' as const };
assert.equal(getForecastTimezone(selectedBirthPlace), baseProfile.timezone, 'Explicit birth-place selection must use the birth timezone');
const differentSavedPlace = { ...selectedBirthPlace, currentLocation: { ...selectedBirthPlace.currentLocation, place: 'Tokyo', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo' } };
assert.equal(getForecastProfileKey(selectedBirthPlace), getForecastProfileKey(differentSavedPlace), 'Unselected saved coordinates must not affect forecasts when birth place is selected');

const residenceTimezone = getForecastProfileKey({
  ...baseProfile,
  currentLocationMode: 'current',
  currentLocation: {
    place: 'London',
    latitude: baseProfile.latitude,
    longitude: baseProfile.longitude,
    timezone: 'America/Los_Angeles',
    timezoneAccuracy: 'manual',
    lastUpdated: '2026-08-19T00:00:00.000Z',
  },
});
const otherResidenceTimezone = getForecastProfileKey({
  ...baseProfile,
  currentLocationMode: 'current',
  currentLocation: {
    place: 'London',
    latitude: baseProfile.latitude,
    longitude: baseProfile.longitude,
    timezone: 'Europe/London',
    timezoneAccuracy: 'manual',
    lastUpdated: '2026-08-19T00:00:00.000Z',
  },
});
assert.notEqual(residenceTimezone, otherResidenceTimezone, 'Residence timezone changes must invalidate forecast cache');

const sameInstant = new Date('2026-11-22T01:00:00.000Z');
assert.equal(formatDateKey(sameInstant, 'America/Los_Angeles'), '2026-11-21', 'Calendar date must follow residence timezone');
assert.equal(formatDateKey(sameInstant, 'Europe/Moscow'), '2026-11-22', 'Different residence timezones may have different local dates');

const uncertain = getForecastProfileKey({ ...baseProfile, timeUncertainty: 15 });
assert.notEqual(first, uncertain, 'Birth-time uncertainty changes must invalidate forecast cache');

console.log('forecastCalculations tests passed');

const locationFreeForecast = await calculateDayForecast(new Date('2026-12-02T18:00:00.000Z'), baseProfile);
assert.match(locationFreeForecast.planetaryHour, /Не рассчитан/);
assert.equal(locationFreeForecast.favorableHours.length, 0, 'No local time windows without current coordinates');
assert.ok(locationFreeForecast.precisionNotes?.some((note) => note.includes('Текущее местоположение не задано')));
console.log('location-free forecast tests passed');
const unconfirmedPlaceForecast = await calculateDayForecast(new Date('2026-12-02T18:00:00.000Z'), unconfirmedSavedPlace);
assert.match(unconfirmedPlaceForecast.planetaryHour, /Не рассчитан/);
assert.equal(unconfirmedPlaceForecast.favorableHours.length, 0, 'Saved coordinates without confirmation must not enable local timing');
console.log('unconfirmed-location forecast tests passed');
