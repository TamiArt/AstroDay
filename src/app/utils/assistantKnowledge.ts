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

export function buildAssistantAnswer(question: string, context: AssistantContext): string {
  const q = question.toLocaleLowerCase('ru-RU');
  const { natalChart } = context;
  const today = currentDayContext(context);
  const natalMoon = natalChart.planets.Moon;
  const natalMoonHouse = wholeSignHouse(natalMoon.sign, natalChart.ascendant.sign);
  const planetMatch = planetAliases.find(({ aliases }) => aliases.some(alias => q.includes(alias)));
  if (planetMatch && /(где|положен|наход|дом|знак|накшатр|расскаж|значен)/.test(q)) {
    if (/(сейчас|сегодня|транзит|текущ)/.test(q)) {
      const transitPosition = context.currentChart.planets[planetMatch.planet];
      return 'Текущее положение ' + getPlanetName(planetMatch.planet) + ': знак ' + transitPosition.signName + ' (' + SIGNS_RU[transitPosition.sign] + '), накшатра ' + transitPosition.nakshatraName + ', пада ' + transitPosition.pada + '. Это положение на текущий момент; дом транзита нужно оценивать относительно натальной карты, а не Асцендента текущего неба. ' + today;
    }
    return `${planetPositionText(natalChart, planetMatch.planet)} Лагна: ${natalChart.ascendant.signName} (${SIGNS_RU[natalChart.ascendant.sign]}). ${today} Помните: одна позиция не описывает всю карту.`;
  }
  if (/(сегодня|день|делать|план|рекоменд|сейчас)/.test(q)) {
    return `${today} Практический шаг: выберите одну приоритетную задачу, определите ближайшее проверяемое действие и оставьте запас времени. Астрологические показатели можно использовать как символическую рамку для рефлексии, но не как гарантию результата или основание отменять важные дела.`;
  }
  if (/(работ|карьер|професс|деньг|финанс)/.test(q)) {
    return `Для предварительного разбора работы и ресурсов важен 10-й дом (карьера и ответственность в традиционной системе): ${houseContext(natalChart, 10)} Для денег дополнительно рассматривают 2-й и 11-й дома: ${houseContext(natalChart, 2)} ${houseContext(natalChart, 11)} Чтобы сделать вывод именно по вашей карте, нужно оценить управителей этих домов, их положения, связи и действующую Дашу. Этот краткий ответ не является финансовой рекомендацией. ${today}`;
  }
  if (/(отнош|партн|люб|брак|совместим)/.test(q)) {
    return `Для темы партнёрства в традиционном Джйотиш прежде всего изучают 7-й дом: ${houseContext(natalChart, 7)} Дополнительно анализируют Венеру, управителя 7-го дома и соответствующие показатели D9. Натальная Луна находится в ${natalMoon.signName} (${SIGNS_RU[natalMoon.sign]}), в ${natalMoonHouse}-м доме. Это не предсказывает отношения и не заменяет совместный анализ двух карт. ${today}`;
  }
  if (/(луна|накшатр|панчанг|титхи|йог)/.test(q)) {
    return `Натальная Луна: ${planetPositionText(natalChart, 'Moon')} ${today} Панчанг описывает традиционные качества лунного дня; используйте его как культурно-астрологическую рамку, а не как запрет или гарантию событий.`;
  }
  if (/(карта|лагн|натал|рожд)/.test(q)) {
    return `В вашей карте Лагна — ${natalChart.ascendant.signName} (${SIGNS_RU[natalChart.ascendant.sign]}). ${planetPositionText(natalChart, 'Moon')} ${planetPositionText(natalChart, 'Sun')} Это отправные точки, а не полный портрет. Для подробного разбора откройте соответствующие вкладки натальной карты. ${today}`;
  }
  return `Я могу разобрать положение конкретной планеты, сегодняшний панчанг, темы работы и ресурсов или партнёрства. Например: «В каком доме мой Марс?», «Что показывает Луна сегодня?» или «Какие дома связаны с карьерой?». ${today} В ответах использую рассчитанные положения и отдельно отмечаю, где нужна более полная проверка.`;
}
