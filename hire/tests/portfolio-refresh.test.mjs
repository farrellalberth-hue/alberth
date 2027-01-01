import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('index.html');
const gallery = read('projects/index.html');

test('the homepage opens directly, with optional intro and accessible 3D controls', () => {
  const boot = [...home.matchAll(/<script>(.*?)<\/script>/gs)].find(m => m[1].includes('opening'))[1];
  for (const [search, hash, expected] of [['', '', false], ['?intro=1', '', true], ['?intro=1', '#about', false]]) {
    const classes = new Set();
    vm.runInNewContext(boot, { document: { documentElement: { classList: classes } },
      location: { search, hash }, URLSearchParams });
    assert.equal(classes.has('opening'), expected);
  }
  assert.match(home, /class="launch"[^>]*>.*Play intro/);
  assert.match(home, /aria-label="Previous 3D form"/);
  assert.match(home, /aria-label="Next 3D form"/);
  assert.match(home, /id="shape-name" aria-live="polite"/);
  assert.match(home, /href="projects\/"[^>]*>Explore projects/);
  assert.match(home, /href="resume\/"[^>]*>Résumé/);
});

test('every filter count matches its cards and all 14 projects use the expected links and styles', () => {
  const cards = [...gallery.matchAll(/<article id="([^"]+)" data-kind="([^"]+)"[^>]*>\s*<a href="([^"]+)"/g)];
  assert.equal(cards.length, 14);
  assert.equal(new Set(cards.map(c => c[1])).size, cards.length);
  for (const [, id, , url] of cards) {
    const expected = id === 'wealth' ? 'wealth/' : id === 'alberth-terminal-v6' ? 'https://alberth-terminal-crimson.devilth-0001.chatgpt.site/?from=finance' : '../projects/' + id + '/';
    assert.equal(url, expected);
    assert.match(read('projects/' + id + '/index.html'), /scene\/atelier\.css/);
  }
  const filters = [...gallery.matchAll(/data-filter="([^"]+)"[^>]*>.*?<span>(\d+)<\/span>/g)];
  assert.equal(filters.length, 5);
  for (const [, key, count] of filters) {
    assert.equal(cards.filter(c => key === 'all' || c[2].split(' ').includes(key)).length, Number(count), key);
  }
});

test('search and category filters compose, clear, and preserve case study navigation', () => {
  const script = read('scene/portfolio.js');
  const controls = { '#project-search': { value: '', addEventListener(_, fn) { this.input = fn; }, focus() {} },
    '#no-matches': {}, '#result-count': {}, '.finder': {}, button: {} };
  const filters = ['all', 'finance'].map(filter => ({
    dataset: { filter }, setAttribute(_, value) { this.pressed = String(value); },
    getAttribute() { return this.pressed; }, click() { this.onclick(); }
  }));
  const cards = ['viel', 'wealth'].map((id, i) => ({ id, textContent: i ? 'Alberth Wealth' : 'VIEL',
    dataset: { kind: i ? 'web finance' : 'ai web' }, link: { href: 'https://example.org/projects/' + id + '/' } }));
  const location = new URL('https://example.org/projects/');
  const context = { URL, location, history: { replaceState(_, __, url) { location.href = url.href; } },
    document: { getElementById() {} }, queue() {}, addEventListener() {},
    $: (sel, el) => sel === '.card-link' ? el.link : controls[sel],
    $$: sel => sel === '[data-filter]' ? filters : cards };
  vm.runInNewContext(script.slice(script.indexOf('const filters='), script.indexOf("const firstModel=")), context);
  const search = controls['#project-search'];
  search.value = 'ViEl';
  search.input();
  assert.equal(controls['#result-count'].textContent, '1 project');
  assert.equal(cards[0].hidden, false);
  filters[1].click();
  assert.equal(controls['#no-matches'].hidden, false);
  search.value = 'wealth alberth';
  search.input();
  assert.equal(controls['#no-matches'].hidden, true);
  assert.equal(cards[1].hidden, false);
  assert.equal(new URL(cards[1].link.href).searchParams.get('from'), 'finance');
  controls.button.onclick();
  assert.equal(search.value, '');
  assert.equal(controls['#result-count'].textContent, '2 projects');
  assert.equal(location.search, '');
  assert.ok(cards.every(c => !c.hidden && !new URL(c.link.href).search));
});

test('default entry skips the particle engine and uses a compact still', () => {
  const boot = read('scene/intro.js');
  assert.doesNotMatch(home, /(?:src|href)="[^"]*(?:cortex\.bin|space\.js|experience\.js|move\.js)"/);
  assert.match(home, /src="\.\/scene\/art\/silver\.webp" fetchpriority="high"/);
  assert.match(boot, /import\('\.\/experience\.js'\)/);
  assert.match(boot, /launch\.addEventListener\('click'/);
  assert.ok(readFileSync(new URL('../scene/art/silver.webp', import.meta.url)).length < 200 * 1024);
  assert.doesNotMatch(home, /class="(?:satellites|rail)"|id="cosmos"/);
});

test('the compact project index preserves every gallery link', () => {
  const index = home.match(/<details class="directory">([\s\S]+?)<\/details>/)[1];
  const destinations = [...index.matchAll(/href="projects\/([^/"]+)\/"/g)].map(m => m[1]);
  assert.match(index, /href="orbit\/#overview"/);
  destinations.push("wealth");
  const ids = [...gallery.matchAll(/<article id="([^"]+)" data-kind=/g)].map(m => m[1]);
  assert.deepEqual(destinations.sort(), ids.sort());
});
