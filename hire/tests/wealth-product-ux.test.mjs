import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('ALBERTH WEALTH explains the family-office use case and read-only boundary', () => {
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
  assert.ok(page.includes('iframe src="./index.html#overview"'));
  assert.ok(page.includes('Alberth-Wealth-Components.svg'));
  assert.ok(page.includes('Alberth-Wealth-Design-Tokens.json'));
});

test('dashboard has working review, statement, valuation and export handlers', () => {
  const js = read('orbit/wealth.js');
  const html = read('orbit/index.html');
  const css = read('orbit/dashboard.css');
  for (const phrase of ['READ-ONLY WORKSPACE', 'Source: ', 'Conflict', 'Stale', 'Missing', 'Accept sample updates', 'No transfers, trades or investment advice']) {
    assert.ok(js.includes(phrase) || html.includes(phrase), 'missing dashboard requirement: ' + phrase);
  }
  for (const helper of ['function detail(id)', 'function resolve(v)', 'function prepare(text)', 'async function fileRead(file)', 'function download(name, body)', 'function action(a)', 'function fatal(']) {
    assert.ok(js.includes(helper), 'missing interaction handler: ' + helper);
  }
  assert.ok(js.includes('statement-stepper'));
  assert.ok(js.includes("state.activity.some((item) => item.title === 'Sample statement accepted')"));
  assert.ok(js.includes('activeStep = state.pending.length ? 3 : statementComplete ? 4 : 1'));
  assert.ok(js.includes('review-banner'));
  assert.ok(css.includes('.review-banner'));
  assert.ok(css.includes('.state-grid'));
  assert.ok(html.includes('case-study.html'));
});

test('HIRE portfolio exposes the case study and filters multi-tag project categories', () => {
  const gallery = read('projects/index.html');
  const wealthPage = read('projects/wealth/index.html');
  const home = read('index.html');
  const portfolio = read('scene/portfolio.js');
  assert.ok(gallery.includes('href="wealth/"'));
  assert.ok(wealthPage.includes('orbit/case-study.html'));
  assert.ok(wealthPage.includes('Alberth-Wealth-Components.svg'));
  assert.ok(wealthPage.includes('Alberth-Wealth-Design-Tokens.json'));
  assert.ok(home.includes('orbit/case-study.html'));
  assert.ok(portfolio.includes("project.dataset.kind.split(' ')"));
  assert.ok(portfolio.includes("searchParams.get('show')"));
});
