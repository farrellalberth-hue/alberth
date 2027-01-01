import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('ALBERTH WEALTH explains the family-office use case and its read-only boundary', () => {
  const page = read('orbit/case-study.html');
  for (const phrase of [
    'family office',
    'read-only',
    'Every number has a source',
    'Consolidate',
    'Inspect provenance',
    'Resolve exceptions',
    'Import and compare',
    'Produce a snapshot',
    'fictional sample data',
    'No live bank or custodian feeds'
  ]) assert.ok(page.toLowerCase().includes(phrase.toLowerCase()), 'missing case-study content: ' + phrase);
  assert.match(page, /iframe src="\.\/index\.html#overview"/);
  assert.ok(page.includes('Alberth-Wealth-Components.svg'));
  assert.ok(page.includes('Alberth-Wealth-Design-Tokens.json'));
  const tokens = JSON.parse(read('orbit/Alberth-Wealth-Design-Tokens.json'));
  assert.equal(tokens.name, 'ALBERTH WEALTH');
  assert.equal(tokens.color.ink.value, '#15192D');
  assert.equal(tokens.typography.family.value, 'Manrope');
});

test('dashboard exposes provenance, review states, and explicit statement approval', () => {
  const js = read('orbit/wealth.js');
  const html = read('orbit/index.html');
  const css = read('orbit/dashboard.css');
  for (const phrase of ['READ-ONLY WORKSPACE', 'Source: ', 'Conflict', 'Stale', 'Missing', 'Accept sample updates', 'No transfers, trades or investment advice']) {
    assert.ok(js.includes(phrase) || html.includes(phrase), 'missing dashboard requirement: ' + phrase);
  }
  assert.match(js, /Review records/);
  assert.match(js, /statement-stepper/);
  assert.match(css, /\.review-banner/);
  assert.match(css, /\.state-grid/);
  assert.match(html, /case-study\.html/);
});

test('wealth project page links to the product case study and editable Figma design', () => {
  const page = read('projects/wealth/index.html');
  assert.match(page, /orbit\/case-study\.html/);
  assert.ok(page.includes('Alberth-Wealth-Components.svg'));
  assert.ok(page.includes('Alberth-Wealth-Design-Tokens.json'));
});
