// [УТИЛИТА] Расчёт астрологических прогнозов для календаря
import { calculateNatalChart, NatalChart } from './astrology';
import { calculateTransitAspects } from './aspectCalculations';
import { calculateFavorableTimeWindows, calculatePlanetaryHour, type PlanetaryHourInfo } from './planetaryHours';
import { calculatePanchang } from './panchang';
import { getEnergyColor, getEnergyLabel } from './energyUtils';
import { generatePersonalRecommendations } from './personalRecommendations';
import { UserProfile } from './storage';
import { DayForecast, saveForecast, getForecast } from './indexedDB';
import { formatDateKey } from './dateUtils';
import { createDateInTimezone } from './timezones';
import { isValidIanaTimezone } from './locationValidation';

export const FORECAST_CALC_VERSION = 'personalized-v7-location-choice';

interface ForecastCalculationContext {
  natalChart: NatalChart;
  currentLat: number | null;
  currentLon: number | null;
  currentTimezone: string;
}

function stableHash(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

export function getForecastTimezone(profile: UserProfile): string {
  if (profile.currentLocationMode === 'birth') return profile.timezone;
  const savedTimezone = profile.currentLocationMode === 'current' ? profile.currentLocation?.timezone : undefined;
  if (savedTimezone && isValidIanaTimezone(savedTimezone)) return savedTimezone;
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (isValidIanaTimezone(deviceTimezone)) return deviceTimezone;
  return isValidIanaTimezone(profile.timezone) ? profile.timezone : 'UTC';
}

export function getForecastProfileKey(profile: UserProfile): string {
  return stableHash(JSON.stringify({
    currentTimezone: getForecastTimezone(profile),
    currentLocationMode: profile.currentLocationMode ?? 'unselected',
    birthDate: profile.birthDate,
    birthTime: profile.birthTime,
    birthPlace: profile.birthPlace,
    latitude: Number(profile.latitude.toFixed(4)),
    longitude: Number(profile.longitude.toFixed(4)),
    timezone: profile.timezone,
    timeUncertainty: profile.timeUncertainty ?? 0,
    timezoneAccuracy: profile.timezoneAccuracy ?? 'manual',
    currentLocation: profile.currentLocationMode === 'current' && profile.currentLocation ? {
      latitude: Number(profile.currentLocation.latitude.toFixed(4)),
      longitude: Number(profile.currentLocation.longitude.toFixed(4)),
      timezone: profile.currentLocation.timezone,
      timezoneAccuracy: profile.currentLocation.timezoneAccuracy ?? 'manual'
    } : null,
    calcVersion: FORECAST_CALC_VERSION
  }));
}

function prepareForecastContext(profile: UserProfile): ForecastCalculationContext {
  const useBirthLocation = profile.currentLocationMode === 'birth';
  const useCurrentLocation = profile.currentLocationMode === 'current' && Boolean(profile.currentLocation);
  const currentLat = useBirthLocation ? profile.latitude : (useCurrentLocation ? profile.currentLocation!.latitude : null);
  const currentLon = useBirthLocation ? profile.longitude : (useCurrentLocation ? profile.currentLocation!.longitude : null);
  const currentTimezone = getForecastTimezone(profile);
  const birthMoment = createDateInTimezone(profile.birthDate, profile.birthTime, profile.timezone);
  return { natalChart: calculateNatalChart(birthMoment, profile.latitude, profile.longitude), currentLat, currentLon, currentTimezone };
}

export async function calculateDayForecast(date: Date, profile: UserProfile, preparedContext?: ForecastCalculationContext): Promise<DayForecast> {
  const context = preparedContext ?? prepareForecastContext(profile);
  const { natalChart, currentLat, currentLon, currentTimezone } = context;
  const dateKey = formatDateKey(date, currentTimezone);
  const forecastMoment = createDateInTimezone(dateKey, '12:00', currentTimezone);
  // Transit longitudes are geocentric; without a current location do not reuse birth coordinates.
  // Zero coordinates are only a neutral calculation anchor here; local angles and timing are not displayed.
  const transitChart = calculateNatalChart(forecastMoment, currentLat ?? 0, currentLon ?? 0);
  const aspects = calculateTransitAspects(natalChart, transitChart);
  const panchang = calculatePanchang(forecastMoment, { timezone: currentTimezone });
  const hasCurrentLocation = currentLat !== null && currentLon !== null;
  let planetaryHour: PlanetaryHourInfo | null = null;
  if (hasCurrentLocation) {
    const calculatedHour = calculatePlanetaryHour(forecastMoment, currentLat, currentLon, currentTimezone);
    if (!calculatedHour.isFallback) planetaryHour = calculatedHour;
  }
  const personalRecommendation = generatePersonalRecommendations({ profile, date: forecastMoment, natalChart, currentChart: transitChart, aspects, panchang, planetaryHour });
  const energyLevel = personalRecommendation.energyLevel;
  const color = getEnergyColor(energyLevel);
  const label = getEnergyLabel(energyLevel);
  let icon = '✨';
  if (panchang.tithi.index === 14) icon = '🌕';
  else if (panchang.tithi.index === 29) icon = '🌑';
  else if (panchang.tithi.index === 10 || panchang.tithi.index === 25) icon = '🙏';
  else if (energyLevel >= 70) icon = '🔥';
  else if (energyLevel < 40) icon = '🌙';
  let warning: string | undefined;
  if (['Атиганда', 'Шула', 'Ганда', 'Вьягхата', 'Вьятипата', 'Вайдхрити'].includes(panchang.yoga.name)) warning = `${panchang.yoga.name} — будьте осторожны`;
  const localTimingAvailable = hasCurrentLocation && planetaryHour !== null;
  const favorableHours = localTimingAvailable
    ? calculateFavorableTimeWindows(forecastMoment, currentLat, currentLon, currentTimezone).map(window => `${window.label} — ${window.planet}`)
    : [];
  return { date: dateKey, profileKey: getForecastProfileKey(profile), calcVersion: FORECAST_CALC_VERSION, energyLevel, moonSign: transitChart.planets.Moon.signName, tithi: panchang.tithi.name, yoga: panchang.yoga.name, planetaryHour: planetaryHour ? `${planetaryHour.planet}: ${planetaryHour.isDaytime ? 'дневной' : 'ночной'} час` : 'Не рассчитан — укажите текущее местоположение', topRecommendation: personalRecommendation.mainRecommendation, avoidRecommendation: personalRecommendation.avoidRecommendation, reasoning: personalRecommendation.reasoning, bestAreas: personalRecommendation.bestAreas, microUpaya: personalRecommendation.microUpaya.title, precisionNotes: [...personalRecommendation.precision.notes, ...(!hasCurrentLocation ? ['Текущее местоположение не задано: местные планетарные часы и временные окна не рассчитываются.'] : !localTimingAvailable ? ['Для этой даты не удалось надёжно определить восход и закат: местные планетарные часы и временные окна скрыты.'] : [])], warning, favorableHours, color, icon, label, timestamp: Date.now() };
}

export async function precalculateForecasts(
  profile: UserProfile,
  daysBack = 30,
  daysForward = 30,
  onProgress?: (current: number, total: number) => void,
  shouldCancel?: () => boolean,
): Promise<void> {
  const today = new Date();
  const total = daysBack + daysForward + 1;
  const profileKey = getForecastProfileKey(profile);
  const context = prepareForecastContext(profile);
  const [year, month, day] = formatDateKey(today, context.currentTimezone).split('-').map(Number);
  for (let i = -daysBack; i <= daysForward; i++) {
    if (shouldCancel?.()) return;
    const calendarDate = new Date(Date.UTC(year, month - 1, day + i));
    const dateStr = calendarDate.toISOString().slice(0, 10);
    const date = createDateInTimezone(dateStr, '12:00', context.currentTimezone);
    const cached = await getForecast(dateStr, profileKey, FORECAST_CALC_VERSION);
    if (shouldCancel?.()) return;
    if (!cached) {
      try {
        const forecast = await calculateDayForecast(date, profile, context);
        if (shouldCancel?.()) return;
        await saveForecast(forecast);
      } catch (error) {
        console.error(`Ошибка расчёта прогноза для ${dateStr}:`, error);
      }
    }
    onProgress?.(i + daysBack + 1, total);
  }
}

export async function getOrCalculateForecast(date: Date, profile: UserProfile): Promise<DayForecast> {
  const timezone = getForecastTimezone(profile);
  const dateStr = formatDateKey(date, timezone);
  const profileKey = getForecastProfileKey(profile);
  const cached = await getForecast(dateStr, profileKey, FORECAST_CALC_VERSION);
  if (cached) return cached;
  const forecast = await calculateDayForecast(date, profile);
  await saveForecast(forecast);
  return forecast;
}
