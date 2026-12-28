import assert from 'node:assert/strict';
import { JYOTISH_REFERENCE_ENTRIES } from '../components/JyotishReference';

const entries = JYOTISH_REFERENCE_ENTRIES;
assert.equal(entries.length, 60, 'The reference must contain all 60 required elements');
assert.equal(new Set(entries.map(entry => entry.id)).size, 60, 'Reference entry IDs must be unique');
for (const [category, expected] of [['Планеты', 9], ['Знаки', 12], ['Накшатры', 27], ['Дома', 12]] as const) {
  assert.equal(entries.filter(entry => entry.category === category).length, expected, `Incorrect count for ${category}`);
}
assert.ok(entries.every(entry => entry.title.trim() && entry.meaning.trim() && entry.practical.trim() && entry.keywords.trim()), 'Every reference entry must include a title, meaning, practical guidance and search keywords');
assert.ok(entries.some(entry => entry.category === 'Накшатры' && entry.keywords.toLowerCase().includes('ashwini')), 'Nakshatra search must include Sanskrit/IAST transliteration');
assert.ok(entries.some(entry => entry.category === 'Знаки' && entry.keywords.includes('Меркурий')), 'Sign search must include the traditional ruler');
console.log('Jyotish reference integrity tests passed');
