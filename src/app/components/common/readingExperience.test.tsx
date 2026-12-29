import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateNatalChart } from '../../utils/astrology';
import { buildNatalChartFacts } from '../../utils/natalChartFacts';
import { analyzeAllNatalPlanets } from '../../utils/natalPlanetPersonalizedAnalysis';
import { NatalPlanetStory, getPlanetPlainMeaning } from '../natal-chart/NatalPlanetStory';
import { MeaningGrid, ReadingDetails } from './ReadingDetails';

// Treat navigation names and order as a product contract.
const dashboard = readFileSync(new URL('../Dashboard.tsx', import.meta.url), 'utf8');
const nav = dashboard.split('const NAV_ITEMS:')[1].split('function ViewFallback')[0];
assert.deepEqual([...nav.matchAll(/label: '([^']+)'/g)].map(match => match[1]), [
  'Сегодня', 'Обзор дня', 'Дом', 'Панчанг', 'Натальная карта', 'Справочник',
  'Помощник', 'Хиромантия', 'Упайи', 'Календарь', 'Сейчас', 'Настройки',
]);
const natal = readFileSync(new URL('../NatalChartDetailed.tsx', import.meta.url), 'utf8');
assert.deepEqual([...natal.matchAll(/id: '[^']+', label: '([^']+)', icon:/g)].map(match => match[1]), [
  'Обзор', 'Анализ', 'Деньги и отношения', 'Совместимость', 'Дома', 'Аспекты',
  'Даши', 'Транзиты', 'Единый прогноз', 'Дробные карты',
]);

const html = renderToStaticMarkup(
  <ReadingDetails title="Расчёты"><p>Точные градусы 12.34°</p></ReadingDetails>,
);
assert.match(html, /<details[^>]*><summary/);
assert.doesNotMatch(html, /<details[^>]*\sopen(?:=|\s|>)/);
assert.match(html, /Точные градусы 12.34°/);
const grid = renderToStaticMarkup(<MeaningGrid items={[{ label: 'Сфера', value: 'Карьера' }]} />);
assert.match(grid, /<dt[^>]*>Сфера<\/dt><dd[^>]*>Карьера<\/dd>/);

const firstChart = calculateNatalChart(new Date('1990-06-15T07:19:25Z'), 28.6139, 77.209);
const secondChart = calculateNatalChart(new Date('1998-10-01T15:00:00Z'), 55.75, 37.62);
const firstPlanets = analyzeAllNatalPlanets(buildNatalChartFacts(firstChart));
const secondPlanets = analyzeAllNatalPlanets(buildNatalChartFacts(secondChart));
assert.equal(firstPlanets.length, 9);
assert.notDeepEqual(firstPlanets.map(getPlanetPlainMeaning), secondPlanets.map(getPlanetPlainMeaning));
for (const planet of firstPlanets) {
  const summary = getPlanetPlainMeaning(planet);
  assert.match(summary, /сфера:/);
  assert.match(summary, /способ:/);
  assert.ok(summary.length < 240, planet.name);
  assert.doesNotMatch(summary, /накшатра|градус/i);
  const markup = renderToStaticMarkup(<NatalPlanetStory planet={planet} />);
  assert.match(markup, /Что попробовать/);
  assert.match(markup, /На что обратить внимание/);
  assert.match(markup, /Градус внутри знака/);
  assert.match(markup, /Накшатра/);
  assert.doesNotMatch(markup, /<details[^>]*\sopen(?:=|\s|>)/);
}
assert.equal(getPlanetPlainMeaning({ ...firstPlanets[0], available: false }), 'Положение не рассчитано');
console.log('Reading experience: navigation, progressive details, and personalized planet summaries passed.');
