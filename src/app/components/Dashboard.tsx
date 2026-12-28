// [РЕФАКТОРИНГ] Использован хук useAstroCalculations и переиспользуемые компоненты
import { lazy, Suspense, useEffect, useState, type ChangeEvent } from 'react';
import { Heart, Info, Download, Trash2, Sparkles, Upload, ChevronUp } from 'lucide-react';
import { UserProfile, exportData, restoreUserArchive, saveDailyFeedback } from '../utils/storage';
import { useAstroCalculations } from '../hooks/useAstroCalculations';
import { ErrorDisplay } from './common/ErrorDisplay';
import { LoadingSpinner } from './common/LoadingSpinner';
import { GlassCard } from './common/GlassCard';
import { LocationBadge } from './LocationBadge';
import { initDB, cleanupOldForecasts } from '../utils/indexedDB';
import { precalculateForecasts } from '../utils/forecastCalculations';
import { formatDateKey } from '../utils/dateUtils';

const AspectsDetailModal = lazy(() => import('./AspectsDetailModal').then(module => ({ default: module.AspectsDetailModal })));
const CurrentMoment = lazy(() => import('./CurrentMoment').then(module => ({ default: module.CurrentMoment })));
const DailyReport = lazy(() => import('./DailyReport').then(module => ({ default: module.DailyReport })));
const DayOverview = lazy(() => import('./DayOverview').then(module => ({ default: module.DayOverview })));
const EnergyTracker = lazy(() => import('./EnergyTracker').then(module => ({ default: module.EnergyTracker })));
const ForecastCalendar = lazy(() => import('./ForecastCalendar').then(module => ({ default: module.ForecastCalendar })));
const LocationSettings = lazy(() => import('./LocationSettings').then(module => ({ default: module.LocationSettings })));
const NatalChartDetailed = lazy(() => import('./NatalChartDetailed').then(module => ({ default: module.NatalChartDetailed })));
const PanchangWidget = lazy(() => import('./PanchangWidget').then(module => ({ default: module.PanchangWidget })));
const RemediesLibrary = lazy(() => import('./RemediesLibrary').then(module => ({ default: module.RemediesLibrary })));
const HomeAssistant = lazy(() => import('./HomeAssistant').then(module => ({ default: module.HomeAssistant })));
const Palmistry = lazy(() => import('./Palmistry').then(module => ({ default: module.Palmistry })));
const JyotishReference = lazy(() => import('./JyotishReference').then(module => ({ default: module.JyotishReference })));
const UnifiedAssistant = lazy(() => import('./UnifiedAssistant').then(module => ({ default: module.UnifiedAssistant })));

interface DashboardProps {
  profile: UserProfile;
  onReset: () => void;
  onProfileUpdate?: (profile: UserProfile) => void;
}

type DashboardView = 'dayoverview' | 'overview' | 'home' | 'panchang' | 'natalchart' | 'remedies' | 'calendar' | 'now' | 'settings' | 'palmistry' | 'reference' | 'assistant';

const NAV_ITEMS: Array<{ id: DashboardView; label: string }> = [
  { id: 'overview', label: 'Сегодня' },
  { id: 'dayoverview', label: 'Обзор дня' },
  { id: 'home', label: 'Дом' },
  { id: 'panchang', label: 'Панчанг' },
  { id: 'natalchart', label: 'Натальная карта' },
  { id: 'reference', label: 'Справочник' },
  { id: 'assistant', label: 'Помощник' },
  { id: 'palmistry', label: 'Хиромантия' },
  { id: 'remedies', label: 'Упайи' },
  { id: 'calendar', label: 'Календарь' },
  { id: 'now', label: 'Сейчас' },
  { id: 'settings', label: 'Настройки' },
];

function ViewFallback() {
  return (
    <div className="min-h-[240px] flex items-center justify-center">
      <LoadingSpinner text="Загрузка раздела..." />
    </div>
  );
}

export function Dashboard({ profile, onReset, onProfileUpdate }: DashboardProps) {
  const [selectedView, setSelectedView] = useState<DashboardView>('overview');
  const [showDeepDive, setShowDeepDive] = useState(false);
  const [dailyMood, setDailyMood] = useState<number | null>(null);
  const [isPrecalculating, setIsPrecalculating] = useState(false);
  const [precalculateProgress, setPrecalculateProgress] = useState({ current: 0, total: 0 });

  const currentDate = new Date();

  useEffect(() => {
    const openReference = () => setSelectedView('reference');
    window.addEventListener('astroday:open-reference', openReference);
    return () => window.removeEventListener('astroday:open-reference', openReference);
  }, []);

  // [ДОБАВЛЕНО] Инициализация IndexedDB и предвычисление прогнозов при старте
  useEffect(() => {
    const initializeForecasts = async () => {
      try {
        // Инициализируем базу данных
        await initDB();

        // Очищаем старые прогнозы
        await cleanupOldForecasts();

        // Предвычисляем прогнозы для ±30 дней
        setIsPrecalculating(true);
        await precalculateForecasts(
          profile,
          30,
          30,
          (current, total) => setPrecalculateProgress({ current, total })
        );
      } catch (error) {
        console.error('Ошибка инициализации прогнозов:', error);
      } finally {
        setIsPrecalculating(false);
      }
    };

    initializeForecasts();
  }, [profile]);

  // [ДОБАВЛЕНО] Используем хук для централизованных расчётов с обработкой ошибок
  const {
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
    retry
  } = useAstroCalculations(profile);

  const handleMoodSelect = (mood: number) => {
    try {
      saveDailyFeedback({ date: formatDateKey(currentDate, currentTimezone), mood });
      setDailyMood(mood);
    } catch (storageError) {
      const message = storageError instanceof Error ? storageError.message : 'Не удалось сохранить настроение.';
      alert(message);
    }
  };

  const handleArchiveImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !onProfileUpdate) return;

    try {
      const json = await file.text();
      const restored = restoreUserArchive(json);
      onProfileUpdate?.(restored.profile);
      alert(restored.legacyProfileOnly
        ? 'Старый файл профиля восстановлен. Остальные данные браузера не изменялись.'
        : `Архив восстановлен. Разделы: ${restored.restoredSections.join(', ')}. Прогнозы будут пересчитаны под восстановленный профиль.`);
    } catch (importError) {
      const message = importError instanceof Error ? importError.message : 'Не удалось восстановить архив.';
      alert(message);
    }
  };

  // [ДОБАВЛЕНО] Показываем состояние загрузки
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <LoadingSpinner text="Расчёт астрологических данных..." size="lg" />
      </div>
    );
  }

  // [ДОБАВЛЕНО] Показываем ошибку с возможностью повтора
  if (error || !natalChart || !currentChart || !panchang) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard className="max-w-md">
          <h2 className="mb-4">Ошибка расчёта данных</h2>
          <ErrorDisplay
            error={error || 'Не удалось рассчитать астрологические данные'}
            onRetry={retry}
            className="mb-6"
          />
          <button
            onClick={onReset}
            className="w-full px-6 py-3 rounded-xl border border-border hover:bg-secondary transition-colors"
          >
            Вернуться к настройкам
          </button>
        </GlassCard>
      </div>
    );
  }

  const usingBirthLocation = profile.currentLocationMode === 'birth';
  const usingCurrentLocation = profile.currentLocationMode === 'current' && Boolean(profile.currentLocation);
  const currentLat = usingBirthLocation ? profile.latitude : (usingCurrentLocation ? profile.currentLocation!.latitude : 0);
  const currentLon = usingBirthLocation ? profile.longitude : (usingCurrentLocation ? profile.currentLocation!.longitude : 0);
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const currentTimezone = usingBirthLocation ? profile.timezone : (usingCurrentLocation ? profile.currentLocation!.timezone : (deviceTimezone || profile.timezone));

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <div
        className="sticky top-0 z-10 p-6 mb-6"
        style={{
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--glass-border)'
        }}
      >
        <div className="max-w-6xl mx-auto flex justify-between items-center gap-4">
          <div className="flex-1">
            <h1 className="flex items-center gap-2">
              <Sparkles className="w-6 h-6" style={{ color: 'var(--neon-purple)' }} />
              Привет, {profile.name}!
            </h1>
            <p className="opacity-70 mt-1">
              {currentDate.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: currentTimezone })}
            </p>
          </div>

          {/* [ДОБАВЛЕНО] Индикатор текущего местоположения */}
          <LocationBadge
            profile={profile}
            onClick={() => setSelectedView('settings')}
          />

          <button
            onClick={onReset}
            className="p-3 rounded-xl hover:bg-secondary transition-colors"
            title="Настройки"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="max-w-6xl mx-auto px-6 mb-6">
        <div
          className="flex flex-wrap w-fit max-w-full rounded-2xl p-1 gap-1"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)'
          }}
        >
          {NAV_ITEMS.map((view) => (
            <button
              key={view.id}
              onClick={() => setSelectedView(view.id)}
              className={`px-4 sm:px-6 py-3 rounded-xl transition-all whitespace-nowrap ${
                selectedView === view.id
                  ? 'bg-primary text-primary-foreground shadow-lg'
                  : 'hover:bg-secondary/50'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 space-y-6">
        {/* [ДОБАВЛЕНО] Обзор дня с диаграммой сфер */}
        {selectedView === 'dayoverview' && (
          <Suspense fallback={<ViewFallback />}>
            <DayOverview
              natalChart={natalChart}
              currentChart={currentChart}
              aspects={aspects}
              panchang={panchang}
              timezone={currentTimezone}
            />
          </Suspense>
        )}

        {selectedView === 'overview' && calculationWarnings.length > 0 && (
          <GlassCard variant="accent" className="mb-4">
            <div className="space-y-2">
              <p className="font-semibold">Что важно знать о точности сегодняшнего расчёта</p>
              {calculationWarnings.map((warning) => (
                <p key={warning} className="text-sm leading-relaxed opacity-80">{warning}</p>
              ))}
              {profile.currentLocationMode !== 'birth' && !profile.currentLocation && (
                <button
                  type="button"
                  onClick={() => setSelectedView('settings')}
                  className="mt-1 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Указать текущее местоположение
                </button>
              )}
            </div>
          </GlassCard>
        )}

        {selectedView === 'overview' && (
          <Suspense fallback={<ViewFallback />}>
            <EnergyTracker profile={profile} days={7} />
            <DailyReport
              profile={profile}
              natalChart={natalChart}
              currentChart={currentChart}
              aspects={aspects}
              panchang={panchang}
              planetaryHour={planetaryHour}
              planetaryHourInfo={planetaryHourInfo}
              favorableWindows={favorableWindows}
              onDeepDive={() => setShowDeepDive(true)}
              isAwayFromBirthPlace={usingCurrentLocation}
              currentLocation={usingCurrentLocation ? profile.currentLocation?.place : undefined}
            />
          </Suspense>
        )}

        {selectedView === 'panchang' && (
          <Suspense fallback={<ViewFallback />}>
            <PanchangWidget
              panchang={panchang}
              date={currentDate}
              timezone={currentTimezone}
/>
          </Suspense>
        )}

        {selectedView === 'natalchart' && (
          <Suspense fallback={<ViewFallback />}>
            <NatalChartDetailed natalChart={natalChart} profile={profile} currentMoment={currentChart.date} />
          </Suspense>
        )}

        {selectedView === 'reference' && (
          <Suspense fallback={<ViewFallback />}><JyotishReference /></Suspense>
        )}

        {selectedView === 'assistant' && (
          <Suspense fallback={<ViewFallback />}>
            <UnifiedAssistant profile={profile} natalChart={natalChart} currentChart={currentChart} panchang={panchang} planetaryHour={planetaryHour} />
          </Suspense>
        )}

        {selectedView === 'palmistry' && (
          <Suspense fallback={<ViewFallback />}>
            <Palmistry />
          </Suspense>
        )}

        {selectedView === 'home' && (
          <Suspense fallback={<ViewFallback />}>
            <HomeAssistant
              profile={profile}
              natalChart={natalChart}
              currentChart={currentChart}
              panchang={panchang}
              planetaryHour={planetaryHour}
            />
          </Suspense>
        )}

        {selectedView === 'remedies' && (
          <Suspense fallback={<ViewFallback />}>
            <RemediesLibrary />
          </Suspense>
        )}

        {selectedView === 'calendar' && (
          <>
            {isPrecalculating && (
              <div className="mb-6 p-5 rounded-2xl bg-primary/10 border border-primary/30">
                <div className="flex items-center gap-3 mb-3">
                  <LoadingSpinner size="sm" />
                  <div>
                    <p className="mb-1">Предвычисляем прогнозы...</p>
                    <p className="text-sm opacity-70">
                      {precalculateProgress.current} из {precalculateProgress.total}
                    </p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${precalculateProgress.total > 0 ? (precalculateProgress.current / precalculateProgress.total) * 100 : 0}%`,
                      background: 'linear-gradient(90deg, var(--neon-purple), var(--neon-pink))'
                    }}
                  />
                </div>
              </div>
            )}
            <Suspense fallback={<ViewFallback />}>
              <ForecastCalendar profile={profile} natalChart={natalChart} />
            </Suspense>
          </>
        )}

        {selectedView === 'now' && !profile.currentLocation && profile.currentLocationMode !== 'birth' && (
          <GlassCard variant="accent">
            <h2 className="font-semibold">Укажите, где вы сейчас находитесь</h2>
            <p className="mt-2 text-sm leading-relaxed opacity-80">
              Для расчёта текущего планетарного часа нужны координаты места, где вы находитесь, и его часовой пояс.
              Приложение не будет подменять их местом рождения.
            </p>
            <button
              type="button"
              onClick={() => setSelectedView('settings')}
              className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
            >
              Настроить местоположение
            </button>
          </GlassCard>
        )}

        {selectedView === 'now' && (profile.currentLocation || profile.currentLocationMode === 'birth') && (
          <Suspense fallback={<ViewFallback />}>
            <CurrentMoment
              profile={profile}
              natalChart={natalChart}
              currentChart={currentChart}
              aspects={aspects}
              latitude={currentLat}
              longitude={currentLon}
              timezone={currentTimezone}
            />
          </Suspense>
        )}

        {selectedView === 'settings' && (
          <Suspense fallback={<ViewFallback />}>
          <div className="space-y-6">
            {/* Location Settings */}
            {onProfileUpdate && (
              <LocationSettings
                profile={profile}
                onUpdate={(updatedProfile) => {
                  onProfileUpdate(updatedProfile);
                }}
              />
            )}

            {/* Profile and Data */}
            <div
              className="rounded-3xl p-8"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                boxShadow: '0 8px 32px rgba(107, 76, 230, 0.15)'
              }}
            >
              <h2 className="mb-6">Настройки и данные</h2>

              <div className="space-y-4">
              <div className="p-4 rounded-xl bg-secondary/50">
                <h3 className="mb-2">Ваш профиль</h3>
                <div className="space-y-2 opacity-80">
                  <p>Дата рождения: {profile.birthDate}</p>
                  <p>Время рождения: {profile.birthTime}</p>
                  <p>Место: {profile.birthPlace}</p>
                  <p>Координаты: {profile.latitude.toFixed(4)}, {profile.longitude.toFixed(4)}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-accent/30 bg-accent/10">
                <div className="flex gap-3 mb-3">
                  <Info className="w-5 h-5 flex-shrink-0" />
                  <div>
                    <h3 className="mb-1">Приватность</h3>
                    <p className="opacity-80">
                      Профиль и расчёты хранятся локально в этом браузере. Для поиска места и определения названия по координатам приложение обращается к OpenStreetMap Nominatim: сервис получает поисковый запрос или координаты, но не весь профиль.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={async () => {
                    const { exportDailyReportToPDF } = await import('../utils/pdfExport');
                    exportDailyReportToPDF(
                      profile.name,
                      currentDate,
                      natalChart,
                      currentChart,
                      aspects,
                      panchang
                    );
                  }}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  style={{ boxShadow: '0 4px 16px rgba(107, 76, 230, 0.3)' }}
                >
                  <Download className="w-4 h-4" />
                  Экспортировать отчёт в PDF
                </button>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      try {
                        const data = exportData();
                        const blob = new Blob([data], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'astroday-archive.json';
                        a.click();
                        URL.revokeObjectURL(url);
                      } catch (exportError) {
                        const message = exportError instanceof Error ? exportError.message : 'Не удалось создать архив.';
                        alert(message);
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border border-border hover:bg-secondary transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Скачать архив
                  </button>

                  <label
                    className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border border-border hover:bg-secondary transition-colors cursor-pointer ${
                      onProfileUpdate ? '' : 'opacity-50 pointer-events-none'
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    Восстановить архив
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={handleArchiveImport}
                      disabled={!onProfileUpdate}
                    />
                  </label>

                  <button
                    onClick={() => {
                      if (confirm('Вы уверены? Все данные будут удалены.')) {
                        onReset();
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                    Удалить профиль
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
          </Suspense>
        )}

        {/* Mood Feedback */}
        {selectedView === 'overview' && !dailyMood && (
          <div
            className="rounded-3xl p-6"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)'
            }}
          >
            <h3 className="mb-4">Как ваше настроение сегодня?</h3>
            <div className="flex gap-3 justify-center">
              {[1, 2, 3, 4, 5].map((mood) => (
                <button
                  key={mood}
                  onClick={() => handleMoodSelect(mood)}
                  className="p-4 rounded-xl hover:bg-secondary transition-all hover:scale-110"
                  title={['Плохо', 'Не очень', 'Нормально', 'Хорошо', 'Отлично'][mood - 1]}
                >
                  <Heart
                    className="w-8 h-8"
                    fill={mood <= 2 ? 'none' : 'currentColor'}
                    style={{
                      color: mood === 5 ? 'var(--neon-pink)' : mood >= 4 ? 'var(--neon-purple)' : 'var(--foreground)'
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* [ДОБАВЛЕНО] Модальное окно с детальными аспектами */}
      {showDeepDive && natalChart && currentChart && (
        <Suspense fallback={null}>
          <AspectsDetailModal
            aspects={aspects}
            onClose={() => setShowDeepDive(false)}
          />
        </Suspense>
      )}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Наверх страницы"
        title="Наверх"
        className="fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-lg backdrop-blur transition hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ChevronUp className="h-5 w-5" />
      </button>
    </div>
  );
}
