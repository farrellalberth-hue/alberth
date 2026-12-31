import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('recruiter entry point exposes current projects and reviewable evidence', () => {
  const home = read('index.html');
  const gallery = read('projects/index.html');
  for (const href of ['projects/', 'orbit/#overview', 'resume/', '#projects', '#main']) {
    assert.ok(home.includes('href="' + href + '"'), 'missing link: ' + href);
  }
  assert.match(home, /github\.com\/farrellalberth-hue\/alberth/);
  assert.match(home, /href="#main" class="skip"/);
  assert.match(gallery, /aria-label="Filter projects"/);
  assert.match(gallery, /id="result-count"[^>]*aria-live="polite"/);
  const cards = [...gallery.matchAll(/<article id="([^"]+)" data-kind="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 14);
  assert.equal(new Set(cards.map(card => card[1])).size, cards.length);
  assert.equal(cards.filter(card => card[2].split(' ').includes('ai')).length, 5);
  assert.match(home, /All 14 projects/);
  assert.match(home, /Project index <small>14<\/small>/);
  const evidence = {
    'transaction-lab': ['Files stay in this tab', '../../demo/#reconcile'],
    'sales-ai': ['alberth-ai-sales.base44.app', 'require your own permissions', 'ALBERTH_AI_CASE_STUDY.md'],
    'career-ai': ['alberth-career-ai-f6d2924e.base44.app', 'private Google script', 'ALBERTH_CAREER_AI_CASE_STUDY.md'],
    medical: ['Educational information only', '../../medical/'],
    'alberth-erp': ['Sign in to the Base44 workspace', 'fictional data'],
    wealth: ['fictional sample data', '../../orbit/#overview'],
    'learning-journey': ['Public learning archive', 'PROJECT_CASE_STUDIES.md'],
    'alberth-terminal-v6': ['Historical simulation', 'Authorized accounts only', 'No live orders']
  };
  for (const [slug, terms] of Object.entries(evidence)) {
    assert.ok(cards.some(c => c[1] === slug), slug);
    const page = read('projects/' + slug + '/index.html');
    for (const term of terms) assert.ok(page.includes(term), slug + ': ' + term);
  }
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
  const html = read('projects/workflow-ai/index.html');
  const gallery = read('projects/index.html');
  assert.match(gallery, /id="workflow-ai" data-kind="ai web finance"/);
  assert.match(html, /Local text and PDF extraction/);
  assert.match(html, /live AI extraction is not independently verified/i);
  assert.match(html, /docs\/AI_WORKFLOW_CASE_STUDY\.md/);
  assert.ok(existsSync(resolve(root, '../docs/AI_WORKFLOW_CASE_STUDY.md')));
  assert.doesNotMatch(html, /React|Next\.js|TypeScript/);
});
