import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('recruiter entry point exposes current projects and reviewable evidence', () => {
  const html = read('index.html');
  for (const href of ['demo/', 'medical/', 'wealth/', 'resume/', '#projects', '#main']) {
    assert.ok(html.includes('href="' + href + '"'), 'missing link: ' + href);
  }
  assert.match(html, /github\.com\/farrellalberth-hue\/alberth/);
  assert.match(html, /href="#main" class="skip"/);
  assert.match(html, /aria-label="Filter projects"/);
  assert.match(html, /id="result-count" aria-live="polite"/);
  const cards = [...html.matchAll(/<article class="project[^"]*" data-kind="([^"]+)">([\s\S]*?)<\/article>/g)];
  const names = cards.map(card => card[2].match(/<h3>([^<]+)<\/h3>/)?.[1]);
  assert.deepEqual(names, ['Transaction Lab', 'ALBERTH.AI', 'ALBERTH CAREER AI — CV Checker', 'Alberth Medical', 'Alberth ERP', 'Alberth Workflow AI', 'Family Wealth Dashboard — Soupah Concept', 'Learning Journey']);
  assert.equal(cards.length, 8);
  assert.equal(cards.filter(card => card[1] === 'ai').length, 3);
  assert.match(html, /8 PROJECTS/);
  assert.equal(new Set(names).size, names.length);
  assert.match(cards[0][2], /browser-only/);
  assert.match(cards[1][2], /LIVE PRODUCT PROTOTYPE/);
  assert.match(cards[1][2], /buying signals/);
  assert.match(cards[1][2], /multi-account verification/);
  assert.match(cards[1][2], /alberth-ai-sales\.base44\.app/);
  assert.match(cards[2][2], /PUBLIC BETA/);
  assert.match(cards[2][2], /12 MB/);
  assert.match(cards[2][2], /structural completeness heuristic/);
  assert.match(cards[2][2], /alberth-career-ai-f6d2924e\.base44\.app/);
  assert.match(cards[2][2], /ALBERTH_CAREER_AI_CASE_STUDY/);
  assert.match(cards[3][2], /Not a licensed pharmacy/);
  assert.match(cards[4][2], /Authentication currently limits public module review/);
  assert.match(cards[5][2], /live AI extraction is not independently verified/);
  assert.match(cards[6][2], /fictional data/);
  const wealth = read('wealth/index.html');
  assert.match(wealth, /Family Wealth Dashboard — Soupah Concept/);
  assert.match(wealth, /Northstar Family Trust/);
  assert.match(wealth, /sw-statement-file/);
  assert.match(wealth, /local-only preview/i);
  assert.match(wealth, /Not affiliated with Soupah/);
  assert.match(cards[7][2], /PUBLIC LIBRARY/);
  assert.ok(existsSync(resolve(root, '../docs/ALBERTH_CAREER_AI_CASE_STUDY.md')));
  assert.ok(existsSync(resolve(root, '../docs/ALBERTH_AI_CASE_STUDY.md')));
});

test('transaction demo has accessible controls, scope disclosure and a single tested module', () => {
  const html = read('demo/index.html');
  for (const id of ['order-form','quantity','customer','create-order','invoice-dialog','audit-list','sample-order','export-orders','inventory-search','theme-toggle']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  for (const id of ['customer','product','quantity']) assert.match(html, new RegExp('<label for="' + id + '"'));
  assert.match(html, /role="status" aria-live="polite"/);
  assert.match(html, /No backend, network database/);
  assert.match(html, /script type="module" src="demo\.js"/);
  assert.doesNotMatch(html, /<script type="module">/);
  const js = read('demo/demo.js');
  for (const feature of ['renderExtras','applyFilters','export-orders','sample-order','theme-toggle','createInvoice']) assert.ok(js.includes(feature), 'missing implementation: ' + feature);
});

test('local entrypoints and core assets exist', () => {
  for (const file of ['styles.css','future.css','app.js','playground.js','demo/demo.css','demo/demo.js','demo/model.mjs','demo/storage.mjs','wealth/index.html','medical/index.html','resume/index.html']) {
    assert.ok(existsSync(resolve(root,file)), 'missing ' + file);
  }
});

test('public frontend files contain no obvious embedded privileged tokens (not a full secret scan)', () => {
  const code = ['app.js','demo/demo.js','demo/model.mjs','wealth/index.html','medical/index.html'].map(read).join('\n');
  assert.doesNotMatch(code, /(?:sk-[a-zA-Z0-9]{20,}|Bearer\s+[A-Za-z0-9-]{20,})/);
});

test('desktop project grid is balanced', () => {
  assert.match(read('styles.css'), /\.projects\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:16px\}/);
});

test('AI project remains evidence-qualified and links to its case study', () => {
  const html = read('index.html');
  assert.match(html, /AI workflow automation/i);
  assert.match(html, /live AI extraction is not independently verified/);
  assert.match(html, /docs\/AI_WORKFLOW_CASE_STUDY\.md/);
  assert.ok(existsSync(resolve(root, '../docs/AI_WORKFLOW_CASE_STUDY.md')));
  const workflowStart = html.indexOf('<h3>Alberth Workflow AI</h3>');
  const workflowEnd = html.indexOf('</article>', workflowStart);
  assert.ok(workflowStart >= 0 && workflowEnd > workflowStart, 'missing AI workflow project card');
  assert.doesNotMatch(html.slice(workflowStart, workflowEnd), /React|Next\.js|TypeScript/);
});
