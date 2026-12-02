import { type Aspect, calculateDasha, getCurrentAntardasha, getPlanetHouse, type NatalChart } from './astrology';
import { buildAstroInfluenceFacts, type PanchangSignal } from './astroInfluenceEngine';
import { calculatePersonalEnergyLevel } from './energyUtils';
import type { PanchangData } from './panchang';
import type { PlanetaryHourInfo } from './planetaryHours';
import { getPlanetName } from './planetUtils';
import { composePersonalRecommendationText } from './recommendationComposer';
import { getUpayaForDay, type Upaya } from './remedies';
import type { UserProfile } from './storage';

export interface DataPrecisionInfo {
  level: 'high' | 'medium' | 'low';
  notes: string[];
}

export interface PersonalRecommendationResult {
  mainRecommendation: string;
  avoidRecommendation: string;
  bestAreas: string[];
  microUpaya: Upaya;
  reasoning: string[];
  precision: DataPrecisionInfo;
  energyLevel: number;
  dashaPlanet: string;
  antardashaPlanet?: string;
}

export interface PersonalRecommendationContext {
  profile: UserProfile;
  date: Date;
  natalChart: NatalChart;
  currentChart: NatalChart;
  aspects: Aspect[];
  panchang: PanchangData;
  planetaryHour: PlanetaryHourInfo | null;
}

const PLANET_AREAS: Record<string, { action: string; avoid: string; areas: string[] }> = {
  Sun: {
    action: 'выберите одно заметное действие, где нужны уверенность, ясность и личная позиция',
    avoid: 'не спорьте из желания доказать правоту',
    areas: ['Карьера', 'Самопрезентация', 'Решения'],
  },
  Moon: {
    action: 'сначала стабилизируйте эмоциональный фон, затем переходите к делам',
    avoid: 'не принимайте решения на эмоциональной волне',
    areas: ['Дом', 'Семья', 'Восстановление'],
  },
  Mars: {
    action: 'направьте энергию в конкретное физическое или рабочее действие',
    avoid: 'не подогревайте конфликт и не ускоряйте то, что требует паузы',
    areas: ['Энергия', 'Спорт', 'Смелые шаги'],
  },
  Mercury: {
    action: 'используйте день для переговоров, документов, обучения и ясного планирования',
    avoid: 'не распыляйтесь на слишком много задач одновременно',
    areas: ['Общение', 'Обучение', 'Документы'],
  },
  Jupiter: {
    action: 'делайте шаг, который расширяет возможности: обучение, наставник, стратегия, щедрость',
    avoid: 'не обещайте больше, чем реально сможете выполнить',
    areas: ['Рост', 'Финансы', 'Наставничество'],
  },
  Venus: {
    action: 'выбирайте мягкое согласование, отношения, красоту и восстановление гармонии',
    avoid: 'не покупайте и не соглашайтесь только из желания понравиться',
    areas: ['Отношения', 'Творчество', 'Комфорт'],
  },
  Saturn: {
    action: 'закройте старую задачу, наведите порядок и укрепите долгосрочную структуру',
    avoid: 'не уходите в самокритику и ощущение тяжести',
    areas: ['Дисциплина', 'Карьера', 'Долгосрочные планы'],
  },
  Rahu: {
    action: 'используйте нестандартный подход, но проверяйте факты перед резким шагом',
    avoid: 'не гонитесь за быстрым эффектом ценой устойчивости',
    areas: ['Амбиции', 'Технологии', 'Новые возможности'],
  },
  Ketu: {
    action: 'упростите день, уберите лишнее и доверьтесь опыту, который уже есть',
    avoid: 'не отстраняйтесь от важных практических обязанностей',
    areas: ['Духовность', 'Очищение', 'Завершение'],
  },
};

const HOUSE_THEMES: Record<number, string> = {
  1: 'тело, самочувствие и личная инициатива',
  2: 'деньги, речь и семейные ресурсы',
  3: 'общение, навыки и смелые небольшие шаги',
  4: 'дом, внутренний покой и опора',
  5: 'творчество, дети, обучение и радость',
  6: 'работа, здоровье, дисциплина и бытовые задачи',
  7: 'партнёрство, договорённости и открытый диалог',
  8: 'глубокие перемены, тайные процессы и осторожность',
  9: 'смысл, наставники, вера и дальние горизонты',
  10: 'карьера, статус и видимый результат',
  11: 'доходы, друзья, поддержка и планы на будущее',
  12: 'отдых, завершение, уединение и духовная практика',
};

const VARGA_HINTS = {
  D12: {
    1: 'D12 подчёркивает личную ответственность перед родом и телом.',
    4: 'D12 выводит на первый план дом, родителей и внутреннюю опору.',
    5: 'D12 показывает: повторяющиеся семейные сценарии сегодня требуют внимания.',
    8: 'D12 просит бережно относиться к наследственным и семейным темам.',
    12: 'D12 лучше проживать через прощение, завершение и мягкое отпускание.',
  },
  D20: {
    1: 'D20 усиливает волю и способность вести за собой через личный пример.',
    5: 'D20 поддерживает мантры, обучение и практику, где нужен огонь сердца.',
    7: 'D20 показывает: сила и лидерские качества проявляются особенно сильно.',
    9: 'D20 раскрывает духовную смелость через наставника, веру и дисциплину.',
    12: 'D20 рекомендует уединённую практику вместо борьбы за внешний результат.',
  },
  D24: {
    1: 'D24 помогает через самостоятельное обучение и ясную цель практики.',
    4: 'D24 поддерживает спокойную учёбу дома, чтение и работу с памятью.',
    8: 'D24 даёт глубину: полезны исследование, тишина и работа с внутренними блоками.',
    9: 'D24 усиливает знание через учителя, традицию и регулярную практику.',
    12: 'D24 показывает: духовные практики и медитация помогут сбалансировать энергию.',
  },
} as const;

export function getDataPrecision(profile: UserProfile): DataPrecisionInfo {
  const notes: string[] = [];
  const uncertainty = profile.timeUncertainty ?? 0;

  if (uncertainty > 0) {
    notes.push(`Время рождения указано с погрешностью ±${uncertainty} мин: Лагна, дома и варги трактуются осторожнее.`);
  }

  if (profile.timezoneAccuracy === 'estimated-longitude') {
    notes.push('Часовой пояс места рождения оценён по долготе. Проверьте исторический часовой пояс на дату рождения: ошибка здесь сдвигает Асцендент и дома.');
  } else if (profile.timezoneAccuracy === 'matched-region') {
    notes.push('Часовой пояс места рождения выбран по примерной региональной зоне. Сверьте его с историческим временем города на дату рождения.');
  }

  if (!profile.currentLocation) {
    notes.push('Текущее местоположение не задано: планетарные часы и местные временные окна не используются. Часовой пояс для даты дня берётся с устройства.');
  } else {
    const updatedAt = Date.parse(profile.currentLocation.lastUpdated);
    if (!Number.isFinite(updatedAt) || Date.now() - updatedAt > 7 * 24 * 60 * 60 * 1000) {
      notes.push('Данные текущего местоположения устарели или не подтверждены. Обновите их, если вы переехали или путешествуете.');
    }
  }

  if (profile.currentLocation?.timezoneAccuracy === 'estimated-longitude') {
    notes.push('Часовой пояс текущего места оценён по долготе. Проверьте его: местные часы и временные окна могут быть сдвинуты.');
  } else if (profile.currentLocation?.timezoneAccuracy === 'matched-region') {
    notes.push('Часовой пояс текущего места определён по региональной оценке. Проверьте его в настройках, особенно если вы рядом с границей часовых зон.');
  }

  if (uncertainty > 10 || notes.length >= 2) {
    return { level: 'low', notes };
  }

  if (uncertainty > 0 || notes.length > 0) {
    return { level: 'medium', notes };
  }

  return { level: 'high', notes: ['Обязательные исходные данные заполнены. Это оценка полноты входных данных, а не точности предсказаний: астрологические выводы остаются символическими.'] };
}

export function getCurrentDashaForChart(natalChart: NatalChart, date: Date) {
  const moonNakshatra = Math.floor(natalChart.planets.Moon.siderealLon / (360 / 27));
  const dasha = calculateDasha(natalChart.date, moonNakshatra, date, natalChart.planets.Moon.siderealLon);
  return {
    dasha,
    antardasha: getCurrentAntardasha(dasha, date),
  };
}

function getPlanetHouseText(planet: string, chart: NatalChart): string | null {
  const position = chart.planets[planet as keyof typeof chart.planets];
  if (!position || !chart.houses) return null;

  const house = getPlanetHouse(position.sign, chart.houses);
  return `${getPlanetName(planet)} в вашей карте связан с ${house}-м домом: ${HOUSE_THEMES[house]}`;
}

function getMoonTransitText(currentMoonHouse: number | null): string | null {
  if (currentMoonHouse === null) return null;
  return `транзитный ${getPlanetName('Moon')} сейчас активирует ваш ${currentMoonHouse}-й дом: ${HOUSE_THEMES[currentMoonHouse]}`;
}

function getAspectTypeText(aspect: Aspect): string {
  if (aspect.type === 'trine' || aspect.type === 'sextile') return 'поддерживающий аспект';
  if (aspect.type === 'square' || aspect.type === 'opposition') return 'напряжённый аспект';
  return 'фокусирующий аспект';
}

function getAspectReason(aspect: Aspect): string {
  const context = aspect.context === 'transit' || aspect.isTransit
    ? `транзитный ${getPlanetName(aspect.planet1)} касается натального ${getPlanetName(aspect.planet2)}`
    : `натальные ${getPlanetName(aspect.planet1)} и ${getPlanetName(aspect.planet2)} связаны между собой`;

  return `${context}: ${getAspectTypeText(aspect)}, сила ${aspect.strength}/100`;
}

function getAspectAdvice(aspect: Aspect | null): string | null {
  if (!aspect) return null;

  if (aspect.type === 'trine' || aspect.type === 'sextile') {
    return `используйте поддержку ${getPlanetName(aspect.planet1)} и ${getPlanetName(aspect.planet2)} через мягкий, но конкретный шаг`;
  }

  if (aspect.type === 'square' || aspect.type === 'opposition') {
    return `не форсируйте темы ${getPlanetName(aspect.planet1)} и ${getPlanetName(aspect.planet2)}: сначала пауза, затем действие`;
  }

  return `соберите темы ${getPlanetName(aspect.planet1)} и ${getPlanetName(aspect.planet2)} в один ясный фокус`;
}

function getVargaHints(planet: string, chart: NatalChart): string[] {
  const position = chart.planets[planet as keyof typeof chart.planets];
  if (!position?.vargas) return [];

  const hints: string[] = [];
  const d12Hint = VARGA_HINTS.D12[position.vargas.D12 as keyof typeof VARGA_HINTS.D12];
  const d20Hint = VARGA_HINTS.D20[position.vargas.D20 as keyof typeof VARGA_HINTS.D20];
  const d24Hint = VARGA_HINTS.D24[position.vargas.D24 as keyof typeof VARGA_HINTS.D24];

  if (d12Hint) hints.push(`${getPlanetName(planet)}: ${d12Hint}`);
  if (d20Hint) hints.push(`${getPlanetName(planet)}: ${d20Hint}`);
  if (d24Hint) hints.push(`${getPlanetName(planet)}: ${d24Hint}`);

  return hints;
}

function getPanchangFocus(panchang: PanchangData, signal: PanchangSignal): string {
  if (signal === 'purnima') return 'в традиции Пурниму (полнолуние) связывают с завершением и подведением итогов';
  if (signal === 'amavasya') return 'новолуние в традиции связывают с обновлением намерений и началом цикла';
  if (signal === 'ekadashi') return 'Экадаши традиционно связывают с постом, дисциплиной и духовными практиками';
  if (signal === 'supportive-yoga') return `${panchang.yoga.name} в традиции связывают с созидательным настроем; это не гарантия результата`;
  if (signal === 'difficult-yoga') return `${panchang.yoga.name} традиционно трактуют как повод действовать осмотрительно; это не предсказание неудачи`;
  return `${panchang.tithi.name}: традиционное значение — ${panchang.tithi.meaning.toLowerCase()}`;
}

export function generatePersonalRecommendations(
  context: PersonalRecommendationContext
): PersonalRecommendationResult {
  const { profile, date, natalChart, currentChart, aspects, panchang, planetaryHour } = context;
  const precision = getDataPrecision(profile);
  const facts = buildAstroInfluenceFacts({ date, natalChart, currentChart, aspects, panchang, planetaryHour });
  const {
    dasha,
    antardasha,
    strongestAspect,
    currentMoonSign,
    currentMoonHouse,
    planetaryHourPlanet: hourPlanet,
    panchangSignal,
  } = facts;
  const hourContext = PLANET_AREAS[hourPlanet] || PLANET_AREAS.Sun;
  const dashaContext = PLANET_AREAS[dasha.planet] || PLANET_AREAS.Sun;
  const dashaHouseText = getPlanetHouseText(dasha.planet, natalChart);
  const hourHouseText = getPlanetHouseText(hourPlanet, natalChart);
  const moonTransitText = getMoonTransitText(currentMoonHouse);
  const aspectAdvice = getAspectAdvice(strongestAspect);
  const panchangFocus = getPanchangFocus(panchang, panchangSignal);
  const vargaHints = Array.from(new Set([
    ...getVargaHints(dasha.planet, natalChart),
    ...getVargaHints(hourPlanet, natalChart),
  ])).slice(0, 3);

  const energyLevel = calculatePersonalEnergyLevel(
    date,
    currentChart.planets.Moon.siderealLon,
    panchang.tithi.index,
    {
      ascendantSign: natalChart.ascendant.signName,
      natalMoonSign: natalChart.planets.Moon.signName,
      currentMoonSign,
      dashaPlanet: dasha.planet,
      strongestAspectStrength: strongestAspect?.strength,
      timeUncertainty: profile.timeUncertainty,
    }
  );

  const textBundle = composePersonalRecommendationText({
    precisionLevel: precision.level,
    hourPlanet,
    hasPlanetaryHour: Boolean(planetaryHour),
    dashaPlanet: dasha.planet,
    antardashaPlanet: antardasha?.planet,
    hourAction: hourContext.action,
    hourAvoid: hourContext.avoid,
    dashaAction: dashaContext.action,
    dashaAreas: dashaContext.areas,
    hourAreas: hourContext.areas,
    dashaHouseText,
    hourHouseText,
    moonTransitText,
    panchangFocus,
    aspectReason: strongestAspect ? getAspectReason(strongestAspect) : null,
    aspectAdvice,
    vargaHints,
    energyLevel,
    currentMoonSign,
    difficultYogaName: facts.isDifficultYoga ? panchang.yoga.name : null,
    tenseAspectText: strongestAspect && (strongestAspect.type === 'square' || strongestAspect.type === 'opposition')
      ? `напряжение ${getPlanetName(strongestAspect.planet1)} и ${getPlanetName(strongestAspect.planet2)} лучше не переводить в спор`
      : null,
  });
  const microUpaya = getUpayaForDay(date, hourPlanet);

  return {
    mainRecommendation: textBundle.mainRecommendation,
    avoidRecommendation: textBundle.avoidRecommendation,
    bestAreas: textBundle.bestAreas,
    microUpaya,
    reasoning: textBundle.reasoning,
    precision,
    energyLevel,
    dashaPlanet: dasha.planet,
    antardashaPlanet: antardasha?.planet,
  };
}
