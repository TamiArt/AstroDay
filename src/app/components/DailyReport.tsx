import { Info } from 'lucide-react';
import type { NatalChart, Aspect } from '../utils/astrology';
import type { PanchangData } from '../utils/panchang';
import type { PlanetaryHourInfo } from '../utils/planetaryHours';
import { generatePersonalRecommendations } from '../utils/personalRecommendations';
import { getPlanetIcon, getPlanetName } from '../utils/planetUtils';
import { GlassCard } from './common/GlassCard';
import type { UserProfile } from '../utils/storage';
import { DayHeadline } from './daily-report/DayHeadline';
import { TopRecommendations } from './daily-report/TopRecommendations';
import { FavorableWindows } from './daily-report/FavorableWindows';
import { LocationContext } from './daily-report/LocationContext';

interface DailyReportProps {
  profile: UserProfile;
  natalChart: NatalChart;
  currentChart: NatalChart;
  aspects: Aspect[];
  panchang: PanchangData;
  planetaryHour: string;
  planetaryHourInfo: PlanetaryHourInfo | null;
  favorableWindows: string[];
  onDeepDive: () => void;
  isAwayFromBirthPlace?: boolean;
  currentLocation?: string;
}

const ASPECT_LABELS: Record<Aspect['type'], string> = {
  conjunction: 'соединении',
  sextile: 'секстиле',
  square: 'квадрате',
  trine: 'трине',
  opposition: 'оппозиции',
  special: 'особой связи',
};

const PLANET_TOPICS: Record<string, string> = {
  Sun: 'самоопределение, волю и самовыражение',
  Moon: 'чувства, привычки и внутренний комфорт',
  Mars: 'действия, смелость и личные границы',
  Mercury: 'общение, обучение и обмен информацией',
  Jupiter: 'развитие, обучение и поиск смысла',
  Venus: 'отношения, симпатию и договорённости',
  Saturn: 'ответственность, терпение и долгосрочные задачи',
  Rahu: 'амбиции, новые цели и стремление к необычному',
  Ketu: 'отпускание лишнего и пересмотр приоритетов',
};

const ASPECT_GUIDANCE: Record<Aspect['type'], string> = {
  conjunction: 'Темы двух планет соединяются. Выберите, на чём сосредоточить внимание, чтобы не распыляться.',
  sextile: 'Сочетание возможностей. Подходящий момент, чтобы сделать небольшой шаг, договориться или попробовать новый подход.',
  square: 'Может потребоваться больше терпения. Не торопитесь с выводами и проверяйте важные детали.',
  trine: 'Символически поддерживающее сочетание. Используйте его, чтобы спокойно продвинуть уже начатое дело.',
  opposition: 'Две темы могут требовать внимания одновременно. Ищите баланс и учитывайте позицию другой стороны.',
  special: 'Особая связь в традиции Джйотиш. Воспринимайте её как повод внимательнее отнестись к указанным темам.',
};

function getBasePlanetName(name: string): string {
  return name.replace(/^(Transit|Natal)\s+/i, '');
}

const TRANSIT_SUBJECT: Record<string, string> = {
  Sun: 'транзитное Солнце', Moon: 'транзитная Луна', Mars: 'транзитный Марс',
  Mercury: 'транзитный Меркурий', Jupiter: 'транзитный Юпитер',
  Venus: 'транзитная Венера', Saturn: 'транзитный Сатурн',
  Rahu: 'транзитный Раху', Ketu: 'транзитный Кету',
};
const NATAL_TARGET: Record<string, string> = {
  Sun: 'натальному Солнцу', Moon: 'натальной Луне', Mars: 'натальному Марсу',
  Mercury: 'натальному Меркурию', Jupiter: 'натальному Юпитеру',
  Venus: 'натальной Венере', Saturn: 'натальному Сатурну',
  Rahu: 'натальному Раху', Ketu: 'натальному Кету',
};

function describeAspect(aspect: Aspect): string {
  const first = getPlanetName(getBasePlanetName(aspect.planet1));
  const second = getPlanetName(getBasePlanetName(aspect.planet2));
  const label = ASPECT_LABELS[aspect.type];
  if (aspect.isTransit || aspect.context === 'transit') {
    return `${TRANSIT_SUBJECT[getBasePlanetName(aspect.planet1)] ?? 'Транзитная планета'} в ${label} к ${NATAL_TARGET[getBasePlanetName(aspect.planet2)] ?? 'натальной планете'}.`;
  }
  return `${first} и ${second}: ${label}.`;
}

function getAspectExplanation(aspect: Aspect): string {
  const first = getBasePlanetName(aspect.planet1);
  const second = getBasePlanetName(aspect.planet2);
  const firstTopic = PLANET_TOPICS[first];
  const secondTopic = PLANET_TOPICS[second];
  const topics = firstTopic && secondTopic
    ? `Эта связь объединяет темы: ${firstTopic} и ${secondTopic}. `
    : '';
  return topics + ASPECT_GUIDANCE[aspect.type];
}

export function DailyReport({
  profile,
  natalChart,
  currentChart,
  aspects,
  panchang,
  planetaryHour,
  planetaryHourInfo,
  favorableWindows,
  onDeepDive,
  isAwayFromBirthPlace,
  currentLocation,
}: DailyReportProps) {
  const currentDate = new Date();
  const effectiveHourInfo = planetaryHourInfo ?? {
    planet: planetaryHour,
    start: currentDate,
    end: currentDate,
    isDaytime: true,
    hourNumber: 1,
    sunrise: currentDate,
    sunset: currentDate,
    nextSunrise: currentDate,
    isFallback: true,
  };
  const recommendation = generatePersonalRecommendations({
    profile,
    date: currentDate,
    natalChart,
    currentChart,
    aspects,
    panchang,
    planetaryHour: effectiveHourInfo,
  });
  const visibleAspects = aspects.slice(0, 3);

  return (
    <div className="space-y-6">
      <DayHeadline
        tithi={panchang.tithi}
        moonSign={currentChart.planets.Moon.signName}
        energyLevel={recommendation.energyLevel}
      />

      <TopRecommendations
        tithi={panchang.tithi}
        yoga={panchang.yoga}
        planetaryHour={planetaryHour}
        topAspect={visibleAspects[0] ?? null}
        personalRecommendation={recommendation}
      />

      <GlassCard>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Связи с вашей натальной картой</h2>
          <p className="mt-1 text-sm opacity-65">Коротко о том, какие темы символически выделяются сегодня.</p>
        </div>

        {visibleAspects.length > 0 ? (
          <div className="space-y-3">
            {visibleAspects.map((aspect, index) => (
              <article
                key={`${aspect.planet1}-${aspect.planet2}-${aspect.type}-${index}`}
                className="rounded-2xl bg-secondary/60 p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-xl bg-background/80 px-3 py-2 text-sm font-semibold">
                    <span aria-hidden="true">{getPlanetIcon(getBasePlanetName(aspect.planet1))}</span>
                    {getPlanetName(getBasePlanetName(aspect.planet1))}
                  </span>
                  <span className="text-lg opacity-45" aria-hidden="true">↔</span>
                  <span className="inline-flex items-center gap-2 rounded-xl bg-background/80 px-3 py-2 text-sm font-semibold">
                    <span aria-hidden="true">{getPlanetIcon(getBasePlanetName(aspect.planet2))}</span>
                    {getPlanetName(getBasePlanetName(aspect.planet2))}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium">{describeAspect(aspect)}</p>
                <p className="mt-1 text-sm leading-relaxed opacity-80">
                  {getAspectExplanation(aspect)}
                </p>
                <details className="mt-3 border-t border-border/70 pt-2 text-xs opacity-65">
                  <summary className="cursor-pointer">Техническое название и параметры</summary>
                  <p className="mt-2">
                    Тип связи: {aspect.type}; угол: {aspect.angle}°; орбис: {aspect.orb.toFixed(2)}°;
                    условная сила по модели: {aspect.strength.toFixed(1)}/10.
                  </p>
                  {aspect.description && <p className="mt-1">{aspect.description}</p>}
                </details>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm opacity-70">
            Сейчас нет связей, которые стоит выделить в кратком обзоре. Это не означает, что день лишён важных тем.
          </p>
        )}

        <button
          type="button"
          onClick={onDeepDive}
          className="mt-4 w-full rounded-xl border border-border py-3 text-sm font-medium transition-colors hover:bg-secondary"
        >
          Посмотреть все астрологические связи
        </button>
      </GlassCard>

      <FavorableWindows planetaryHour={planetaryHour} windows={favorableWindows} />

      {isAwayFromBirthPlace && currentLocation && (
        <LocationContext currentLocation={currentLocation} />
      )}

      <div className="flex items-start gap-2 rounded-xl border border-border p-4 text-xs leading-relaxed opacity-70">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Джйотиш предлагает символические ориентиры, а не гарантированные события.
          Используйте рекомендации как подсказки для планирования, учитывая реальные обстоятельства
          и собственное самочувствие. Важные финансовые, медицинские и юридические решения принимайте
          на основе проверяемых фактов и советов профильных специалистов.
        </p>
      </div>
    </div>
  );
}
