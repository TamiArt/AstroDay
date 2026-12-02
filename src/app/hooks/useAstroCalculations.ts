// [ХУК] Централизованные астрологические расчёты с обработкой ошибок
import { useEffect, useRef, useState } from 'react';
import {
  calculateNatalChart,
  NatalChart,
  Aspect
} from '../utils/astrology';
import { calculateTransitAspects } from '../utils/aspectCalculations';
import { calculateFavorableTimeWindows, calculatePlanetaryHour, PlanetaryHourInfo } from '../utils/planetaryHours';
import { calculatePanchang, PanchangData } from '../utils/panchang';
import { UserProfile } from '../utils/storage';
import { createDateInTimezone } from '../utils/timezones';
import { isValidCoordinates, isValidIanaTimezone } from '../utils/locationValidation';

interface UseAstroCalculationsResult {
  natalChart: NatalChart | null;
  currentChart: NatalChart | null;
  aspects: Aspect[];
  panchang: PanchangData | null;
  planetaryHour: string;
  planetaryHourInfo: PlanetaryHourInfo | null;
  favorableWindows: string[];
  isLoading: boolean;
  error: string | null;
  calculationWarnings: string[];
  retry: () => void;
}

interface NatalCache {
  key: string;
  chart: NatalChart;
}

function getNatalCacheKey(profile: UserProfile): string {
  return [
    profile.birthDate,
    profile.birthTime,
    profile.latitude,
    profile.longitude,
    profile.timezone,
  ].join('|');
}

export function useAstroCalculations(profile: UserProfile): UseAstroCalculationsResult {
  const [natalChart, setNatalChart] = useState<NatalChart | null>(null);
  const [currentChart, setCurrentChart] = useState<NatalChart | null>(null);
  const [aspects, setAspects] = useState<Aspect[]>([]);
  const [panchang, setPanchang] = useState<PanchangData | null>(null);
  const [planetaryHour, setPlanetaryHour] = useState<string>('Sun');
  const [planetaryHourInfo, setPlanetaryHourInfo] = useState<PlanetaryHourInfo | null>(null);
  const [favorableWindows, setFavorableWindows] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculationWarnings, setCalculationWarnings] = useState<string[]>([]);
  const natalCacheRef = useRef<NatalCache | null>(null);

  const calculate = (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);
    const warnings: string[] = [];

    try {
      if (!profile.birthDate || !profile.birthTime) {
        throw new Error('Не указаны дата или время рождения');
      }

      if (!isValidCoordinates(profile.latitude, profile.longitude)) {
        throw new Error('Неверные координаты (широта: -90..90, долгота: -180..180)');
      }

      if (!isValidIanaTimezone(profile.timezone)) {
        throw new Error('Неверный часовой пояс места рождения');
      }

      const currentDate = new Date();
      const birthDate = createDateInTimezone(profile.birthDate, profile.birthTime, profile.timezone);

      if (isNaN(birthDate.getTime())) {
        throw new Error('Неверный формат даты или времени рождения');
      }

      const useBirthLocation = profile.currentLocationMode === 'birth';
      const hasCurrentLocation = useBirthLocation || (profile.currentLocationMode === 'current' && Boolean(profile.currentLocation));
      // Место рождения используется для текущих локальных расчётов только после явного выбора пользователя.
      const currentLat = useBirthLocation ? profile.latitude : (profile.currentLocation?.latitude ?? 0);
      const currentLon = useBirthLocation ? profile.longitude : (profile.currentLocation?.longitude ?? 0);
      const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const currentTimezone = useBirthLocation ? profile.timezone : (profile.currentLocation?.timezone ?? (isValidIanaTimezone(deviceTimezone) ? deviceTimezone : profile.timezone));
      if (!hasCurrentLocation) {
        warnings.push('Текущее местоположение не задано. Лунные показатели рассчитаны на текущий момент, день недели — по часовому поясу устройства. Планетарные часы и точные местные временные окна пока не показываются. Укажите, где вы сейчас находитесь.');
      } else if (!useBirthLocation && profile.currentLocation?.timezoneAccuracy === 'estimated-longitude') {
        warnings.push('Часовой пояс текущего места оценён по долготе. Проверьте его в настройках: от него зависят местное время и планетарные часы.');
      } else if (!useBirthLocation && profile.currentLocation?.timezoneAccuracy === 'matched-region') {
        warnings.push('Часовой пояс текущего места выбран по примерной региональной зоне. Проверьте его, если вы находитесь рядом с границей часовых зон.');
      }

      if (!useBirthLocation && profile.currentLocation) {
        const locationUpdatedAt = Date.parse(profile.currentLocation.lastUpdated);
        const locationAgeDays = Number.isFinite(locationUpdatedAt)
          ? (currentDate.getTime() - locationUpdatedAt) / (24 * 60 * 60 * 1000)
          : Number.POSITIVE_INFINITY;
        if (locationAgeDays > 7) {
          warnings.push('Местоположение не обновлялось больше недели. Если вы переехали или путешествуете, обновите его: местные часы и время восхода/заката зависят от координат.');
        }
      }

      if (!isValidCoordinates(currentLat, currentLon)) {
        throw new Error('Неверные координаты текущего местоположения');
      }

      if (!isValidIanaTimezone(currentTimezone)) {
        throw new Error('Неверный часовой пояс текущего местоположения');
      }

      // Натальная карта неизменна, пока не меняются данные рождения.
      // Не пересчитываем её при минутном обновлении транзитов и при смене текущего города.
      const natalCacheKey = getNatalCacheKey(profile);
      let natal: NatalChart;
      if (natalCacheRef.current?.key === natalCacheKey) {
        natal = natalCacheRef.current.chart;
      } else {
        try {
          natal = calculateNatalChart(birthDate, profile.latitude, profile.longitude);
          natalCacheRef.current = { key: natalCacheKey, chart: natal };
        } catch (err) {
          throw new Error(`Ошибка расчёта натальной карты: ${err instanceof Error ? err.message : 'неизвестная ошибка'}`);
        }
      }

      let current: NatalChart;
      try {
        current = calculateNatalChart(currentDate, currentLat, currentLon);
      } catch (err) {
        throw new Error(`Ошибка расчёта текущего положения планет: ${err instanceof Error ? err.message : 'неизвестная ошибка'}`);
      }

      let asp: Aspect[] = [];
      try {
        asp = calculateTransitAspects(natal, current);
      } catch (err) {
        console.warn('Ошибка расчёта аспектов:', err);
        warnings.push('Не удалось рассчитать связи с натальной картой. Эти данные временно скрыты, чтобы не показывать неполный результат.');
      }

      let panch: PanchangData;
      try {
        panch = calculatePanchang(currentDate, { timezone: currentTimezone });
      } catch (err) {
        throw new Error(`Ошибка расчёта панчанга: ${err instanceof Error ? err.message : 'неизвестная ошибка'}`);
      }

      let hour = '—';
      let hourInfo: PlanetaryHourInfo | null = null;
      let windows: string[] = [];
      if (hasCurrentLocation) {
        try {
          hourInfo = calculatePlanetaryHour(currentDate, currentLat, currentLon, currentTimezone);
          if (hourInfo.isFallback) {
            warnings.push('Для этой даты и местности не удалось надёжно определить восход и закат. Планетарные часы и временные окна не показываются как точные.');
            hourInfo = null;
          } else {
            hour = hourInfo.planet;
            windows = calculateFavorableTimeWindows(currentDate, currentLat, currentLon, currentTimezone)
              .filter(window => window.end > currentDate)
              .slice(0, 3)
              .map(window => `${window.label} — ${window.planet}`);
          }
        } catch (err) {
          console.warn('Ошибка определения планетарного часа:', err);
          warnings.push('Не удалось рассчитать местные планетарные часы. Остальные астрологические показатели доступны.');
          hourInfo = null;
          hour = '—';
          windows = [];
        }
      }

      setNatalChart(natal);
      setCurrentChart(current);
      setAspects(asp);
      setPanchang(panch);
      setPlanetaryHour(hour);
      setPlanetaryHourInfo(hourInfo);
      setFavorableWindows(windows);
      setCalculationWarnings(warnings);
      setError(null);
    } catch (err) {
      console.error('Ошибка астрологических расчётов:', err);
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка при расчёте данных');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    calculate(true);
    const interval = window.setInterval(() => calculate(false), 60_000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  return {
    natalChart,
    currentChart,
    aspects,
    panchang,
    planetaryHour,
    planetaryHourInfo,
    favorableWindows,
    isLoading,
    error,
    calculationWarnings,
    retry: () => calculate(true)
  };
}
