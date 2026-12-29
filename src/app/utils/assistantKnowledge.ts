import type { NatalChart, PlanetName } from './astrology';
import type { PanchangData } from './panchang';
import type { UserProfile } from './storage';
import { getPlanetName } from './planetUtils';
import { SIGNS_RU } from './astrology';

export interface AssistantContext {
  profile: UserProfile;
  natalChart: NatalChart;
  currentChart: NatalChart;
  panchang: PanchangData;
  planetaryHour: string;
}

const planetAliases: Array<{ planet: PlanetName; aliases: string[] }> = [
  { planet: 'Sun', aliases: ['солнц', 'сурья'] },
  { planet: 'Moon', aliases: ['лун', 'чандра'] },
  { planet: 'Mars', aliases: ['марс', 'мангал'] },
  { planet: 'Mercury', aliases: ['меркур', 'будх'] },
  { planet: 'Jupiter', aliases: ['юпитер', 'гуру'] },
  { planet: 'Venus', aliases: ['венер', 'шукр'] },
  { planet: 'Saturn', aliases: ['сатурн', 'шани'] },
  { planet: 'Rahu', aliases: ['раху'] },
  { planet: 'Ketu', aliases: ['кету'] },
];

const signLords = ['Марс', 'Венера', 'Меркурий', 'Луна', 'Солнце', 'Меркурий', 'Венера', 'Марс', 'Юпитер', 'Сатурн', 'Сатурн', 'Юпитер'];

function wholeSignHouse(planetSign: number, ascendantSign: number): number {
  return ((planetSign - ascendantSign + 12) % 12) + 1;
}

function planetPositionText(chart: NatalChart, planet: PlanetName): string {
  const position = chart.planets[planet];
  const house = wholeSignHouse(position.sign, chart.ascendant.sign);
  return `${getPlanetName(planet)} находится в знаке ${position.signName} (${SIGNS_RU[position.sign]}), в ${house}-м доме, в накшатре ${position.nakshatraName}, пада ${position.pada}. Это фактическое положение в рассчитанной карте; трактовка зависит также от управительства, аспектов, достоинства и периода.`;
}

function houseContext(chart: NatalChart, house: number): string {
  const signIndex = (chart.ascendant.sign + house - 1) % 12;
  return `${house}-й дом в системе Whole Sign соответствует знаку ${SIGNS_RU[signIndex]}; его традиционный управитель — ${signLords[signIndex]}.`;
}

function currentDayContext(context: AssistantContext): string {
  const { currentChart, panchang, planetaryHour, profile } = context;
  const location = profile.currentLocationMode === 'birth'
    ? `используется подтверждённое место рождения — ${profile.birthPlace}`
    : profile.currentLocationMode === 'current' && profile.currentLocation
      ? `используется подтверждённое текущее место — ${profile.currentLocation.place}`
      : 'источник местоположения не подтверждён';
  const hour = planetaryHour && planetaryHour !== '—' ? getPlanetName(planetaryHour) : 'не рассчитан';
  return `Текущая Луна: ${currentChart.planets.Moon.signName} (накшатра ${currentChart.planets.Moon.nakshatraName}, пада ${currentChart.planets.Moon.pada}). Панчанг: титхи «${panchang.tithi.name}», накшатра «${panchang.nakshatra.name}», йога «${panchang.yoga.name}». Планетарный час: ${hour}. Для локальных расчётов ${location}.`;
}

export interface AssistantReading {
  summary: string;
  action: string;
  details: string[];
}

const PLANET_TOPICS: Record<PlanetName, string> = {
  Sun: 'цели и уверенность', Moon: 'чувства и привычки', Mars: 'инициатива и действия',
  Mercury: 'мышление и общение', Jupiter: 'обучение и развитие', Venus: 'отношения и творчество',
  Saturn: 'ответственность и терпение', Rahu: 'новые цели и опыт', Ketu: 'сосредоточенность и отказ от лишнего',
};
const HOUSE_TOPICS = ['личность', 'деньги', 'общение и навыки', 'дом и семья', 'творчество и дети',
  'работа и привычки', 'партнёрство', 'общие ресурсы', 'обучение', 'карьера', 'доходы и окружение', 'отдых'];

export function buildAssistantReading(question: string, context: AssistantContext): AssistantReading {
  const q = question.toLocaleLowerCase('ru-RU');
  const { natalChart, currentChart, panchang } = context;
  const planetMatch = planetAliases.find(({ aliases }) => aliases.some(alias => q.includes(alias)));
  const today = currentDayContext(context);
  const isCurrent = /(сейчас|сегодня|транзит|текущ)/.test(q);
  const reading = (summary: string, action: string, details: string[]): AssistantReading => ({ summary, action, details });
  if (planetMatch && (/(где|положен|наход|дом|знак|накшатр|расскаж|значен|показыва|моя|мой)/.test(q) || isCurrent)) {
    const planet = planetMatch.planet;
    const position = (isCurrent ? currentChart : natalChart).planets[planet];
    const house = wholeSignHouse(position.sign, natalChart.ascendant.sign);
    const sign = SIGNS_RU[position.sign] ?? position.signName;
    return reading(
      getPlanetName(planet) + (isCurrent ? ' сейчас' : ' в вашей карте') + ': ' + sign + ', ' + house + '-й дом (' + HOUSE_TOPICS[house - 1] + '). Символическая тема — ' + PLANET_TOPICS[planet] + '.',
      'Подумайте, как эта тема связана с вашими реальными задачами в сфере «' + HOUSE_TOPICS[house - 1] + '».',
      [
        isCurrent
          ? 'Текущее положение ' + getPlanetName(planet) + ': знак ' + position.signName + ' (' + sign + '), накшатра ' + position.nakshatraName + ', пада ' + position.pada + '. Дом отсчитывается от Асцендента рождения.'
          : planetPositionText(natalChart, planet),
        'Одна позиция не описывает всю карту. Подробности — в разделах «Натальная карта» и «Транзиты».',
      ],
    );
  }
  if (/(панчанг|титхи|накшатр|йог)/.test(q)) {
    return reading('Панчанг — пять календарных показателей. Сейчас лунный день «' + panchang.tithi.name + '»' + (panchang.tithi.meaning ? ': ' + panchang.tithi.meaning : '') + '.', 'Откройте «Панчанг», чтобы увидеть значение каждого из пяти показателей.', [today, 'Показатели меняются в течение суток. Это не запрет на действия и не гарантия результата.']);
  }
  if (/(работ|карьер|професс|деньг|финанс)/.test(q)) {
    return reading('Ваша карта связывает карьеру с 10-м домом (' + SIGNS_RU[(natalChart.ascendant.sign + 9) % 12] + '), а деньги — со 2-м и 11-м домами.', 'Проверьте, какой навык можно применить на практике или использовать для профессионального развития.', [houseContext(natalChart, 10), houseContext(natalChart, 2), houseContext(natalChart, 11), 'Для персонального вывода учитываются управители, их положение и связи. Это не финансовый совет.']);
  }
  if (/(отнош|партн|люб|брак|совместим)/.test(q)) {
    return reading('Ваша основная сфера партнёрства — 7-й дом (' + SIGNS_RU[(natalChart.ascendant.sign + 6) % 12] + '). В традиции его связывают с близкими отношениями и договорённостями.', 'Обсудите с партнёром один важный для вас вопрос: ожидания, границы или общие планы.', [houseContext(natalChart, 7), planetPositionText(natalChart, 'Moon'), 'Дополнительно рассматривают Венеру, управителя 7-го дома и D9. Это не предсказание качества отношений.']);
  }
  if (/(сегодня|день|делать|план|рекоменд|сейчас)/.test(q)) {
    return reading('Луна сейчас в знаке ' + (SIGNS_RU[currentChart.planets.Moon.sign] ?? currentChart.planets.Moon.signName) + '. Лунный день: ' + panchang.tithi.name + (panchang.tithi.meaning ? ' — ' + panchang.tithi.meaning : '') + '.', 'Выберите одну важную задачу и ближайший проверяемый шаг. Оставьте запас времени.', [today, 'Символические ориентиры не требуют отменять важные дела.']);
  }
  if (/(карта|лагн|натал|рожд)/.test(q)) {
    return reading('Ваш восходящий знак (Асцендент) — ' + (SIGNS_RU[natalChart.ascendant.sign] ?? natalChart.ascendant.signName) + '. Солнце — символ целей, Луна — эмоций и привычек.', 'Начните с вкладки «Обзор» натальной карты, затем откройте нужную планету.', [planetPositionText(natalChart, 'Moon'), planetPositionText(natalChart, 'Sun'), 'Это отправные точки, не полный портрет личности.']);
  }
  return reading('Могу объяснить рассчитанные положения планет, календарные показатели, работу и партнёрство.', 'Попробуйте: «В каком доме мой Марс?» или «Что важно сегодня?».', ['Ответы используют встроенные правила Джйотиш и данные профиля. Если вопрос выходит за их пределы, я не подменяю ответ догадками.']);
}

/** Full text remains available for integrations and programmatic consumers. */
export function buildAssistantAnswer(question: string, context: AssistantContext): string {
  const answer = buildAssistantReading(question, context);
  return [answer.summary, answer.action, ...answer.details].join('\n');
}
