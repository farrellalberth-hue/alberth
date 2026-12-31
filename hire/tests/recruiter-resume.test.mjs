import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const portfolio = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const resume = await readFile(new URL('../resume/index.html', import.meta.url), 'utf8');
const readme = await readFile(new URL('../../README.md', import.meta.url), 'utf8');
const linkedIn = 'https://www.linkedin.com/in/alberth-farrell-02aa16364/';
test('portfolio exposes resume and direct LinkedIn contact', () => {
  assert.match(portfolio, /href="resume\/"/);
  assert.ok(portfolio.includes(linkedIn));
  assert.match(portfolio, /class="tagline">Creative Developer <b>&amp;<\/b> AI Builder/);
  assert.match(portfolio, /href="projects\/"[^>]*>Explore projects/);
  assert.match(portfolio, /Open to remote roles and freelance work/);
});
test('resume has printable styling and a labeled print button', () => {
  assert.match(resume, /@media print/);
  assert.match(resume, /@page\{size:A4/);
  assert.match(resume, /<button type="button" id="print">Print \/ Save PDF<\/button>/);
  assert.match(resume, /window\.print\(\)/);
});
test('resume links to public source, portfolio and LinkedIn', () => {
  assert.ok(resume.includes(linkedIn));
  assert.ok(resume.includes('https://github.com/farrellalberth-hue/alberth'));
  assert.ok(resume.includes('https://alberth-portfolio-one.vercel.app/hire/'));
  assert.match(resume, /localStorage persistence and limitations/);
});
test('repository README links to resume and LinkedIn', () => {
  assert.ok(readme.includes('https://alberth-portfolio-one.vercel.app/hire/resume/'));
  assert.ok(readme.includes(linkedIn));
});
