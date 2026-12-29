import assert from 'node:assert/strict';
import { buildAssistantAnswer, buildAssistantReading } from './assistantKnowledge';
import type { NatalChart, PlanetPosition } from './astrology';
import type { UserProfile } from './storage';
import type { PanchangData } from './panchang';

const position = (name: string, sign: number, signName: string, nakshatraName: string): PlanetPosition => ({
  name, tropicalLon: 0, siderealLon: sign * 30 + 4, sign, signName, degree: 4,
  nakshatra: 0, nakshatraName, pada: 2, vargas: {} as PlanetPosition['vargas'],
});
const chart = {
  date: new Date('1990-01-01T12:00:00Z'), latitude: 51.5, longitude: -0.1,
  ascendant: position('Ascendant', 5, 'Virgo', 'Hasta'),
  planets: {
    Sun: position('Sun', 4, 'Leo', 'Magha'),
    Moon: position('Moon', 5, 'Virgo', 'Hasta'),
    Mars: position('Mars', 3, 'Cancer', 'Pushya'),
    Mercury: position('Mercury', 6, 'Libra', 'Swati'),
    Jupiter: position('Jupiter', 8, 'Sagittarius', 'Mula'),
    Venus: position('Venus', 7, 'Scorpio', 'Anuradha'),
    Saturn: position('Saturn', 9, 'Capricorn', 'Shravana'),
    Rahu: position('Rahu', 10, 'Aquarius', 'Dhanishta'),
    Ketu: position('Ketu', 4, 'Leo', 'Purva Phalguni'),
  },
} as unknown as NatalChart;
const profile: UserProfile = {
  name: 'Тест', birthDate: '1990-01-01', birthTime: '12:00', birthPlace: 'Лондон',
  latitude: 51.5, longitude: -0.1, timezone: 'Europe/London',
};
const panchang = {
  tithi: { index: 2, name: 'Трития', meaning: '' },
  nakshatra: { index: 12, name: 'Хаста' },
  yoga: { index: 3, name: 'Сиддха', meaning: '' },
  karana: { index: 1, name: 'Бава', quality: '' },
  vara: { index: 0, name: 'Воскресенье', planet: 'Sun', quality: '' },
} as PanchangData;
const currentChart = { ...chart, planets: { ...chart.planets, Mars: position('Mars', 6, 'Libra', 'Swati') } } as NatalChart;
const context = { profile, natalChart: chart, currentChart, panchang, planetaryHour: 'Mars' };

const mars = buildAssistantAnswer('В каком доме мой Марс?', context);
assert.match(mars, /Марс находится в знаке Cancer/);
assert.match(mars, /в 11-м доме/);
assert.match(mars, /накшатре Pushya/);
const transitMars = buildAssistantAnswer('Где Марс сейчас?', context);
assert.match(transitMars, /Текущее положение Марс/);
assert.match(transitMars, /знак Libra \(Весы\)/);
assert.doesNotMatch(transitMars, /в 11-м доме/);
assert.match(transitMars, /2-й дом/);

const work = buildAssistantAnswer('Что с карьерой и финансами?', context);
assert.match(work, /10-й дом/);
assert.match(work, /Близнецы/);
assert.match(work, /Меркурий/);
assert.match(work, /2-й дом/);
assert.match(work, /11-й дом/);

const relationships = buildAssistantAnswer('Что показывает карта для отношений?', context);
assert.match(relationships, /7-й дом/);
assert.match(relationships, /Рыбы/);
assert.match(relationships, /Юпитер/);
assert.match(relationships, /D9/);

const day = buildAssistantAnswer('Что важно сегодня?', context);
assert.match(day, /Трития/);
assert.match(day, /Хаста/);
assert.match(day, /Сиддха/);
assert.match(day, /Марс/);
assert.match(day, /не подтвержд[её]н/);

const simple = buildAssistantReading('Что показывает моя Луна?', context);
assert.match(simple.summary, /Луна в вашей карте.*1-й дом/);
assert.match(simple.summary, /чувства и привычки/);
assert.ok(simple.summary.length < 180);
assert.ok(simple.details.some(item => item.includes('накшатре Hasta')));
assert.doesNotMatch(simple.summary, /накшатр|пада/);
const daily = buildAssistantReading('Что важно сегодня?', context);
assert.ok(daily.summary.length < 180);
assert.ok(daily.details.some(item => item.includes('источник местоположения не подтверждён')));
assert.match(buildAssistantReading('Объясни сегодняшний панчанг', context).summary, /Панчанг/);

console.log('assistantKnowledge tests passed');
