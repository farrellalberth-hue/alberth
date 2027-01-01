'use strict';
const $ = (id) => document.getElementById(id);
const SNAP = '2026-12-14',
  DEBT = 1200000;
const classes = [
  'Public markets',
  'Fixed income',
  'Real estate',
  'Private equity',
  'Cash & deposits',
  'Digital assets',
  'Collectibles',
];

const entities = ['Northstar Family Trust', 'Northstar Holdings Ltd', 'Joint & Personal Accounts'];
const seed = [
  {
    id: 'equity',
    name: 'Global equity portfolio',
    cat: classes[0],
    owner: entities[1],
    institution: 'Cedar Custody',
    value: 4700000,
    date: '2026-12-14',
    source: 'Custodian statement',
    code: 'EQ',
  },
  {
    id: 'bonds',
    name: 'Government bond ladder',
    cat: classes[1],
    owner: entities[0],
    institution: 'Cedar Custody',
    value: 1800000,
    date: '2026-12-13',
    source: 'Custodian statement',
    code: 'FI',
  },
  {
    id: 'home',
    name: 'Residential property',
    cat: classes[2],
    owner: entities[0],
    institution: 'Fieldstone Valuations',
    value: 3600000,
    date: '2026-12-12',
    source: 'Independent valuation',
    code: 'RE',
  },
  {
    id: 'office',
    name: 'Commercial property',
    cat: classes[2],
    owner: entities[0],
    institution: 'Fieldstone Valuations',
    value: 1800000,
    date: '2026-12-01',
    source: 'Property manager report',
    code: 'RE',
  },
  {
    id: 'fund',
    name: 'Private equity fund',
    cat: classes[3],
    owner: entities[1],
    institution: 'Juniper Capital',
    value: 2800000,
    date: '2026-09-30',
    source: 'Quarterly fund report',
    code: 'PE',
  },
  {
    id: 'cash',
    name: 'Bank deposits',
    cat: classes[4],
    owner: entities[2],
    institution: 'Harbour Private Bank',
    value: 2600000,
    date: '2026-12-14',
    source: 'Bank statement',
    code: 'CA',
    alt: { value: 2587500, date: '2026-12-13', source: 'Custodian cash report' },
  },
  {
    id: 'digital',
    name: 'Digital asset holding',
    cat: classes[5],
    owner: entities[2],
    institution: 'Cedar Custody',
    value: 700000,
    date: '2026-12-14',
    source: 'Digital asset statement',
    code: 'DA',
  },
  {
    id: 'art',
    name: 'Art & collectibles',
    cat: classes[6],
    owner: entities[2],
    institution: 'Canvas Appraisals',
    value: 420000,
    date: '2026-11-05',
    source: 'Insurance schedule',
    code: 'AC',
  },
  {
    id: 'private',
    name: 'Private company stake',
    cat: classes[3],
    owner: entities[1],
    institution: 'Northstar Holdings',
    value: null,
    date: null,
    source: null,
    code: 'PE',
  },
];
const clone = (x) => JSON.parse(JSON.stringify(x));
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const money = (n) =>
  n === null
    ? 'Not available'
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(n);
const short = (n) => (n === null ? '—' : Math.abs(n) >= 1000000 ? '$' + (n / 1000000).toFixed(2) + 'M' : money(n));
const signed = (n) => (n >= 0 ? '+' : '−') + money(Math.abs(n));
const date = (d) =>
  d
    ? new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(d + 'T00:00:00Z'))
    : 'Not available';
const days = (d) => Math.floor((Date.parse(SNAP) - Date.parse(d)) / 86400000);
const status = (a) =>
  a.value === null ? 'Missing' : a.alt ? 'Conflict' : days(a.date) > 60 ? 'Stale' : 'Current';
const sum = (arr) => arr.reduce((s, a) => s + Math.round((a.value ?? 0) * 100), 0) / 100;

const historyData = {
  '1M': [
    ['2026-11-14', 16750000],
    ['2026-11-20', 16880000],
    ['2026-11-26', 16810000],
    ['2026-12-02', 17060000],
    ['2026-12-08', 17020000],
    [SNAP, 17220000],
  ],
  '3M': [
    ['2026-09-14', 15850000],
    ['2026-09-29', 16020000],
    ['2026-10-14', 15970000],
    ['2026-10-29', 16400000],
    ['2026-11-14', 16750000],
    ['2026-11-29', 16900000],
    [SNAP, 17220000],
  ],
  '1Y': [
    ['2025-12-14', 14500000],
    ['2026-02-14', 14800000],
    ['2026-04-14', 15150000],
    ['2026-06-14', 15550000],
    ['2026-08-14', 15700000],
    ['2026-10-14', 15970000],
    [SNAP, 17220000],
  ],
};
function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = '',
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quote && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quote = !quote;
    } else if (c === ',' && !quote) {
      row.push(cell);
      cell = '';
    } else if ((c === '\n' || c === '\r') && !quote) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (quote) throw Error('An unmatched quote was found in the CSV.');
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
function validDate(d) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !Number.isNaN(Date.parse(d)) &&
    new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d &&
    d <= SNAP
  );
}
function validateStatement(text, current) {
  const rows = parseCSV(text.replace(/^\uFEFF/, ''));
  if (rows.length < 2) throw Error('Include a header and at least one sample row.');
  if (rows.length > 101) throw Error('Use no more than 100 sample rows.');
  const header = rows[0].map((s) => s.trim().toLowerCase()),
    fields = ['id', 'value', 'source', 'date'];
  if (!fields.every((s) => header.includes(s))) throw Error('Required columns: id, value, source, date.');
  if (new Set(header).size !== header.length) throw Error('Duplicate CSV headers are not allowed.');
  const seen = new Set();
  return rows.slice(1).map((r, i) => {
    const get = (k) => (r[header.indexOf(k)] ?? '').trim(),
      id = get('id'),
      raw = get('value'),
      value = Number(raw),
      src = get('source'),
      d = get('date'),
      a = current.find((x) => x.id === id);
    const err = (m) => {
      throw Error('Row ' + (i + 2) + ': ' + m);
    };
    if (!a) err('Unknown asset ID: ' + id);
    if (seen.has(id)) err('Duplicate asset ID.');
    seen.add(id);
    if (!raw || !/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(value) || value < 0 || value > 1e12)
      err('Use a non-negative USD number without currency symbols.');
    if (!src || src.length > 120) err('Source is required (120 characters maximum).');
    if (!validDate(d)) err('Enter a valid YYYY-MM-DD date no later than the demo date.');
    if (a.date && d < a.date) err('Statement predates the selected valuation.');
    if (a.alt) err('Review the existing source conflict before updating this asset.');
    return { id, name: a.name, before: a.value, after: value, source: src, date: d };
  });
}
const sample =
  'id,value,source,date\nfund,2950000,Sample updated fund statement,2026-12-14\nprivate,350000,Sample private company valuation,2026-12-14';

const read = (k, d) => {
  try {
    return localStorage.getItem(k) || d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const media = matchMedia('(prefers-color-scheme: dark)');
const pct = (v, d) => (d > 0 ? ((v / d) * 100).toFixed(1) + '%' : '—');
const totals = () => {
  const a = state.assets,
    gross = sum(a),
    known = a.filter((x) => x.value !== null),
    issues = a.filter((x) => status(x) !== 'Current');
  return {
    gross,
    net: gross - DEBT,
    cash: sum(a.filter((x) => x.cat === classes[4])),
    known: known.length,
    issues,
    largest: Math.max(0, ...known.map((x) => x.value)),
    property: sum(a.filter((x) => x.cat === classes[2])),
  };
};
const groups = (key) =>
  [...new Set(state.assets.map((a) => a[key]))]
    .map((n, i) => ({
      n,
      value: sum(state.assets.filter((a) => a[key] === n)),
      color: palette[i % palette.length],
    }))
    .sort((a, b) => b.value - a.value);
const src = (a) => (a.source ? esc(a.source) + ' · ' + date(a.date) : 'No supporting valuation');
const button = (label, action, value, alt = true) =>
  '<button type="button" class="btn ' +
  (alt ? 'alt ' : '') +
  'compact" data-' +
  action +
  '="' +
  esc(value) +
  '">' +
  esc(label) +
  '</button>';
const title = (ey, h, sub, cta = '') =>
  '<div class="heading"><div><span class="eyebrow">' +
  esc(ey) +
  '</span><h1>' +
  esc(h) +
  '</h1><p>' +
  esc(sub) +
  '</p></div>' +
  cta +
  '</div>';
const section = (h, sub = '') =>
  '<div class="sectionhead"><div><h2>' +
  esc(h) +
  '</h2>' +
  (sub ? '<p>' + esc(sub) + '</p>' : '') +
  '</div></div>';
const metric = (n, v, d, tinted = false) =>
  '<article class="metric' +
  (tinted ? ' tinted' : '') +
  '"><span class="small">' +
  esc(n) +
  '</span><strong class="num">' +
  esc(v) +
  '</strong><span class="small">' +
  esc(d) +
  '</span></article>';
const sourceNote =
  '<p class="chart-source">Source: fictional asset register and mortgage statement · 14 Dec 2026. Unknown valuations excluded.</p>';
const glyphs = {
  overview:
    '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  assets:
    '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12a34 34 0 0 0 20 0m-10 0v3"/>',
  analytics: '<path d="M12 3v9h9A9 9 0 1 1 12 3ZM16 2.8a8 8 0 0 1 5.2 5.3H16z"/>',
  statements: '<path d="M5 4a2 2 0 0 1 2-2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM14 2v6h5M9 12h6M9 16h4"/>',
  reports: '<path d="M3 3v16a2 2 0 0 0 2 2h16M8 15v-4m5 4V5m5 10V8"/>',
  review: '<path d="M12 2 3.5 5v6c0 5 3 8 8.5 11 5.5-3 8.5-6 8.5-11V5L12 2ZM8 12l2.6 2.6L16 9"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  up: '<path d="M6 18 18 6M6 6h12v12"/>',
  loss: '<path d="m6 6 12 12M6 18h12V6"/>',
  moon: '<path d="M20.9 13.6A9 9 0 1 1 10.4 3.1a7.2 7.2 0 0 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  bell: '<path d="M5.5 9a6.5 6.5 0 0 1 13 0c0 6 2.5 6 2.5 8H3c0-2 2.5-2 2.5-8ZM10 20a2.3 2.3 0 0 0 4 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18m-13 5h2m4 0h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>',
  filters:
    '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  desc: '<path d="M12 4v16M6 14l6 6 6-6"/>',
  asc: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  sort: '<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
  x: '<path d="M6 6l12 12M6 18 18 6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  equity: '<path d="M3 3v17h18M6 14l4-5 4 3 7-8m-5 0h5v5"/>',
  home: '<path d="M3 11 12 3l9 8m-16-1v10h5v-6h4v6h5V10"/>',
  bonds: '<path d="M2 9 12 3l10 6H2Zm3 3v5m5-5v5m4-5v5m5-5v5M3 20h18"/>',
  office: '<path d="M4 21V4h10v17m0-11h6v11M2 21h20M8 8h2m-2 4h2m-2 4h2"/>',
  cash: '<path d="M20 9V6H6a2 2 0 0 1 0-4h11v4M4 4v15a2 2 0 0 0 2 2h14v-5M21 10h-5a3 3 0 0 0 0 6h5z"/>',
  digital:
    '<path d="M9 5h5a3.5 3.5 0 0 1 0 7H9m5 0h1a3.5 3.5 0 0 1 0 7H9V5Zm2 0V2m4 3V2m-4 17v3m4-3v3M6 5h3m-3 14h3"/>',
  art: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 14-5-4L6 21"/>',
  ownership:
    '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M12 8v4M5 15v-3h14v3"/>',
  liabilities: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20m-16 5h4"/>',
  history: '<path d="M3 12a9 9 0 1 0 2.5-6.5L3 8m0-5v5h5m4-1v5l3 2"/>',
  reset: '<path d="M3 12a9 9 0 1 0 2.5-6.5L3 8m0-5v5h5"/>',
  alert: '<path d="M10.3 4a2 2 0 0 1 3.4 0l8.1 14a2 2 0 0 1-1.7 3H3.9a2 2 0 0 1-1.7-3zM12 9v4m0 4v.1"/>',
  layers: '<path d="M2 7l10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
};
const icon = (k, s = 18) =>
  '<svg aria-hidden="true" width="' +
  s +
  '" height="' +
  s +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  (glyphs[k] || glyphs.assets) +
  '</svg>';
document.querySelectorAll('i[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const palette = ['#6085fa', '#f2a864', '#6353ed', '#22b8ac', '#9c80ed', '#f77989', '#94a5bb'];
const names = {
  overview: 'Overview',
  analytics: 'Analytics',
  assets: 'Holdings',
  ownership: 'Ownership',
  institutions: 'Institutions',
  liabilities: 'Liabilities',
  liquidity: 'Liquidity',
  statements: 'Statements',
  review: 'Review',
  reports: 'Reports',
  history: 'History',
};
const navIcons = { institutions: 'bonds', liquidity: 'cash' };
const state = {
  assets: clone(seed),
  mode: read('wealth-dashboard-mode', 'advanced') === 'lite' ? 'lite' : 'advanced',
  theme: read('wealth-dashboard-theme', 'light'),
  page: 'overview',
  period: '1Y',
  query: '',
  filter: 'all',
  sort: 'value',
  owner: entities[0],
  pending: [],
  activity: [],
  notice: '',
  generation: 0,
  large: read('wealth-dashboard-large', 'false') === 'true',
  group: 'cat',
  by: 'value',
  dir: -1,
  find: '',
  only: '',
  which: '',
  kind: 'cat',
};
if (!['light', 'dark', 'system'].includes(state.theme)) state.theme = 'light';
const routes = () =>
  state.mode === 'lite'
    ? ['overview', 'assets', 'history', 'statements', 'review']
    : Object.keys(names).filter((k) => k !== 'history');
const moneyShort = (v) =>
  Math.abs(v) >= 1e6
    ? '$' + (v / 1e6).toFixed(2) + 'M'
    : Math.abs(v) >= 1e3
      ? '$' + (v / 1e3).toFixed(0) + 'K'
      : money(v);
const safeRate = (n, d) => (d > 0 ? (n * 100) / d : null);
const rateText = (n, places = 2) => (n == null ? '—' : Math.abs(n).toFixed(places) + '%');
const delta = (cur, prior) => (cur == null || prior == null ? null : Math.round((cur - prior) * 100) / 100);
const tint = (n) => (n == null || n === 0 ? 'muted' : n > 0 ? 'pos' : 'neg');
const dollar = (n) => (n === null ? '—' : n === 0 ? money(0) : signed(n));
const reportDate = (d, short = false) =>
  d
    ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: short ? undefined : 'numeric',
        timeZone: 'UTC',
      })
    : '—';
const range = { '1W': 7, '1M': 30, '3M': 91, '6M': 183, '1Y': 365 };
const stamps = Array.from({ length: 366 }, (_, i) =>
  new Date(Date.parse(SNAP) - (365 - i) * 86400000).toISOString().slice(0, 10),
);
const historyId = (d) => stamps.indexOf(d);
const classIndex = (a) => classes.indexOf(a.cat);
const themeColor = (a) => palette[classIndex(a)];
const shortName = {
  equity: 'Global equities',
  home: 'Residential property',
  office: 'Commercial property',
  bonds: 'Government bonds',
  fund: 'Private equity fund',
  cash: 'Bank deposits',
  digital: 'Digital assets',
  art: 'Art & collectibles',
  private: 'Private company stake',
};
const sourceOf = (a) => [shortName[a.id], a.name, a.cat, a.owner, a.institution, a.source].join(' ').toLowerCase();
const statusMark = (s) => `<span class="badge ${s.toLowerCase()}">${s}</span>`;
const badge = (a) => statusMark(status(a));
const itemIcon = (a) => `<span class="emblem" style="--ink-item:${themeColor(a)}">${icon(a.id, 19)}</span>`;
const selectBox = (id, label, entries, val) =>
  `<div class="selectbox"><select id="${id}" aria-label="${label}">${entries.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${icon('down', 14)}</div>`;
const buttonGo = (k, cls = 'pitem') =>
  `<button class="${cls}" data-go="${k}" ${k === state.page ? 'aria-current="page"' : ''}>${icon(navIcons[k] || k)}${names[k]}</button>`;
function nav() {
  const extra = ['assets', 'ownership', 'institutions', 'liabilities', 'liquidity'];
  const grouped = extra.includes(state.page);
  const menu = `<div class="menuplace"><button class="navlink ${grouped ? 'chosen' : ''}" data-menu="portfolio" aria-expanded="false" aria-controls="portfolio">${icon('assets')}Portfolio ${icon('down', 14)}</button><div class="pop" id="portfolio" hidden>${extra.map((k) => buttonGo(k)).join('')}</div></div>`;
  $('nav').innerHTML =
    state.mode === 'lite'
      ? routes()
          .map((k) => buttonGo(k, 'navlink'))
          .join('')
      : buttonGo('overview', 'navlink') +
        menu +
        ['analytics', 'review', 'statements', 'reports'].map((k) => buttonGo(k, 'navlink')).join('');
  $('mobile').innerHTML = routes()
    .map((k) => buttonGo(k))
    .join('');
  const count = totals().issues.length;
  $('bell').innerHTML = icon('bell', 20) + (count ? '<span></span>' : '');
  $('bell').setAttribute('aria-label', count + ' records to review');
}
function applySettings() {
  const dark = state.theme === 'dark' || (state.theme === 'system' && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.mode = state.mode;
  document.documentElement.classList.toggle('large', state.large);
  document.querySelector('meta[name=theme-color]').content = dark ? '#10111a' : '#f5f6fa';
  for (const key of ['theme', 'mode'])
    document
      .querySelectorAll('button[data-' + key + ']')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === state[key])));
  $('appearance').innerHTML = icon(dark ? 'sun' : 'moon', 20);
  $('appearance').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  $('large').setAttribute('aria-pressed', String(state.large));
  $('large').innerHTML = '<b>Aa</b> ' + (state.large ? 'Default text size' : 'Larger text size');
  for (const k of ['theme', 'mode', 'large']) write('wealth-dashboard-' + k, String(state[k]));
}
function navigate(p, hash = true) {
  if (!routes().includes(p) && p !== 'system') p = 'overview';
  state.page = p;
  if (hash && location.hash !== '#' + p) history.pushState(null, '', '#' + p);
  if ($('detail').open) $('detail').close();
  closeMenus();
  render();
  window.scrollTo(0, 0);
}
function closeMenus(keep = '', focus = false) {
  document.querySelectorAll('[data-menu]').forEach((b) => {
    if (b.dataset.menu === keep || !$(b.dataset.menu)) return;
    if (focus && b.getAttribute('aria-expanded') === 'true') b.focus();
    $(b.dataset.menu).hidden = true;
    b.setAttribute('aria-expanded', 'false');
  });
}
function toggleMenu(b) {
  const id = b.dataset.menu,
    show = $(id).hidden;
  closeMenus();
  $(id).hidden = !show;
  b.setAttribute('aria-expanded', String(show));
}
function openPanel(label, body) {
  $('dialog-title').textContent = label;
  $('dialog-body').innerHTML = body;
  if (!$('detail').open) $('detail').showModal();
}
function method() {
  openPanel(
    'How the numbers work',
    `<p>This is an illustrative USD portfolio for the Northstar family, dated 14 December 2026. All records are fictional. No bank, custodian or market feeds are connected.</p>
  <h3>Read-only product boundary</h3><p>The workspace consolidates and explains information. It does not move money, execute trades, recommend investments or provide financial advice.</p>
  <h3>Net worth</h3><p>Known assets less a fixed $1,200,000 mortgage. An unvalued asset is excluded. If sources disagree, the selected figure stays in the total until you choose an alternative.</p>
  <h3>Changes over time</h3><p>Period changes compare dated balances, including any cash movements. They do not measure investment returns. The daily sample paths are simulated between illustrative valuations. Property and funds may carry forward a prior valuation.</p>
  <h3>Coverage and allocation</h3><p>Weights use gross valued assets. Percentages may differ slightly from 100% due to rounding. Valuations older than 60 days are flagged as stale.</p>
  <h3>Working with the sample</h3><p>CSV statements are read in this browser. Accepted statements and reviewed values affect only this session’s closing balances. Refresh to restore the original data. Theme and text preferences stay on this device.</p>
  <div class="actions"><button class="btn" data-go="review">Review records</button><button class="btn alt" data-go="statements">Open statements</button></div>`,
  );
}
// Preserve the original dated observations. All intermediate observations are illustrative.
const originalHistory = Object.fromEntries(['1Y', '3M', '1M'].flatMap((r) => historyData[r]));
const opening = {
  equity: 3450000,
  home: 3150000,
  fund: 2250000,
  cash: 2820000,
  bonds: 1850000,
  office: 1470000,
  digital: 360000,
  art: 350000,
};
function series(points, amplitude, salt) {
  const knots = Object.entries(points)
    .map(([d, n]) => [Number(d), n])
    .sort((a, b) => a[0] - b[0]);
  let rand = salt,
    next = () => (rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
  const output = [];
  for (let j = 1; j < knots.length; j++) {
    const [t0, v0] = knots[j - 1],
      [t1, v1] = knots[j];
    let drift = 0;
    for (let i = t0; i <= t1; i++) {
      const f = (i - t0) / (t1 - t0);
      drift = 0.76 * drift + next() * amplitude;
      output[i] = Math.round(v0 + (v1 - v0) * f + drift * Math.min(1, (i - t0) / 2, (t1 - i) / 2));
    }
  }
  return output;
}
const extraKnots = {
  0: 1450,
  12: 1463,
  21: 1432,
  31: 1458,
  38: 1445,
  49: 1491,
  69: 1477,
  87: 1510,
  96: 1495,
  102: 1542,
  114: 1529,
  135: 1504,
  149: 1531,
  156: 1576,
  167: 1581,
  181: 1552,
  193: 1530,
  213: 1574,
  225: 1615,
  237: 1603,
  254: 1561,
  263: 1576,
  296: 1579,
  310: 1604,
  322: 1653,
  330: 1645,
  344: 1688,
  352: 1693,
  359: 1702,
  360: 1708,
  361: 1704,
  362: 1712,
  363: 1710,
  364: 1719,
};
const archive = series(
  {
    ...Object.fromEntries(Object.entries(extraKnots).map(([i, n]) => [i, n * 1e4])),
    ...Object.fromEntries(Object.entries(originalHistory).map(([d, n]) => [historyId(d), n])),
  },
  102000,
  8729,
);
const historyByAsset = {};
for (const [i, a] of seed.entries()) {
  if (!a.value || a.id === 'equity') continue;
  const stop = historyId(a.date),
    start = opening[a.id],
    move = a.value - start;
  const points = { 0: start, [stop]: a.value, 365: a.value };
  const volatility = {
    home: 30000,
    fund: 66000,
    bonds: 29500,
    cash: 65000,
    office: 33000,
    digital: 42000,
    art: 17000,
  }[a.id];
  for (let j = 1; j < 14; j++)
    points[Math.round((j * stop) / 14)] = start + (move * j) / 14 + Math.sin(j * 1.63 + i) * volatility * 1.35;
  const path = series(points, volatility, i * 297 + 50);
  historyByAsset[a.id] = path.map((v, k) => (k >= stop ? a.value : v));
}
historyByAsset.equity = archive.map(
  (v, i) => v + DEBT - Object.values(historyByAsset).reduce((s, x) => s + x[i], 0),
);
function historic(a) {
  if (!historyByAsset[a.id]) return [];
  const path = historyByAsset[a.id].slice(-range[state.period] - 1);
  path[path.length - 1] = a.value;
  return path;
}
function netPath() {
  const path = archive.slice(-range[state.period] - 1);
  path[path.length - 1] = totals().net;
  return path;
}
const switcher = () =>
  `<div class="switch ranges" role="group" aria-label="Time range">${Object.keys(range)
    .map((k) => `<button data-period="${k}" aria-pressed="${k === state.period}">${k}</button>`)
    .join('')}</div>`;
const percentChange = (n) => (n == null ? '—' : (n > 0 ? '+' : n < 0 ? '−' : '') + rateText(n));
const signedRate = (n) =>
  `<span class="rate ${tint(n)}" aria-label="${percentChange(n)}">${n ? icon(n > 0 ? 'up' : 'loss', 15) : ''}${rateText(n)}</span>`;
function chart() {
  const t = totals(),
    arr = netPath(),
    d = delta(t.net, arr[0]);
  const stats = [
    ['Total assets', money(t.gross), 'assets'],
    ['Liabilities', money(DEBT), 'liabilities'],
    ['Cash balance', money(t.cash), 'liquidity'],
    ['Debt / assets', rateText(safeRate(DEBT, t.gross)), 'liabilities'],
  ];
  return `<article class="card performance">
    <div class="headrow"><h2>Net worth <button class="ib" data-action="method" aria-label="About net worth">${icon('info', 16)}</button></h2>${switcher()}</div>
    <div class="totalrow"><strong id="netfigure">${money(t.net)}</strong><div class="diff ${tint(d)}">${signedRate(safeRate(d, arr[0]))}<b>${dollar(d)}</b><span>${state.period}</span></div></div>
    <div id="chartbox"><svg id="chart" tabindex="0" role="slider" aria-label="Net worth by date, use arrow keys to inspect" aria-valuemin="0" aria-valuemax="${arr.length - 1}"></svg><output id="tooltip" hidden></output></div>
    <div class="stats">${stats.map(([n, v, k]) => `<button ${routes().includes(k) ? 'data-go="' + k + '"' : 'data-action="method"'}><span>${n}</span><b>${v}</b></button>`).join('')}</div>
  </article>`;
}
const downsample = (vals, max) =>
  vals.length <= max
    ? vals
    : Array.from({ length: max }, (_, i) => vals[Math.round((i * (vals.length - 1)) / (max - 1))]);
function spark(a) {
  const values = downsample(historic(a), 42);
  if (!values.length) return '—';
  const hi = Math.max(...values),
    lo = Math.min(...values),
    d = values.at(-1) - values[0];
  const path = values
    .map((n, i) =>
      [(1 + (88 * i) / (values.length - 1)).toFixed(1), (23 - (20 * (n - lo)) / (hi - lo || 1)).toFixed(1)].join(
        ',',
      ),
    )
    .join(' ');
  return `<svg class="spark ${tint(d)}" viewBox="0 0 90 26" width="90" height="26" aria-hidden="true"><linearGradient id="s${a.id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient><polygon points="1,26 ${path} 89,26" fill="url(#s${a.id})"/><polyline points="${path}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
}
let observeChart;
function wireChart() {
  observeChart?.disconnect();
  const svg = $('chart');
  if (!svg) return;
  const box = $('chartbox'),
    tip = $('tooltip'),
    values = netPath(),
    last = values.length - 1;
  const time = stamps.slice(-last - 1);
  let pos = last,
    x,
    y,
    W,
    H;
  function draw() {
    W = Math.round(box.clientWidth);
    H = Math.round(box.clientHeight);
    if (W <= 0 || H <= 0) return;
    const min = Math.min(...values),
      max = Math.max(...values),
      span = max - min || 1;
    const unit = 10 ** Math.floor(Math.log10(span / 4));
    const step =
      state.period === '1Y' && span < 3400000
        ? 500000
        : unit * [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10].find((n) => n * unit >= span / 4);
    let bottom = Math.floor(min / step) * step,
      top = Math.ceil(max / step) * step;
    if ((top - max) / step < 0.11) top += step;
    if ((min - bottom) / step < 0.11) bottom -= step;
    const left = W < 425 ? 50 : 58,
      right = W - 11,
      floor = H - 30;
    x = (i) => left + ((right - left) * i) / last;
    y = (v) => 10 + ((floor - 10) * (top - v)) / (top - bottom);
    const coords = values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2));
    const grid = [];
    const axis = (v) =>
      (v < 0 ? '−' : '') +
      '$' +
      (Math.abs(v) >= 1e9
        ? (Math.abs(v) / 1e9).toFixed(2) + 'B'
        : Math.abs(v) >= 1e6
          ? parseFloat((Math.abs(v) / 1e6).toFixed(3)) + 'M'
          : Math.round(Math.abs(v) / 1000) + 'K');
    for (let j = 0; j <= Math.round((top - bottom) / step); j++) {
      const n = bottom + step * j,
        h = y(n);
      grid.push(
        `<path d="M${left},${h} H${right}" stroke="var(--grid)" stroke-dasharray="3 4"/><text x="0" y="${h + 4}">${axis(n)}</text>`,
      );
    }
    const freq =
      W < 292
        ? 3
        : W < 400
          ? 4
          : state.period === '1Y' || state.period === '6M'
            ? 6
            : state.period === '1W'
              ? 7
              : 5;
    const splits = Array.from({ length: freq + 1 }, (_, i) => Math.round((last * i) / freq));
    for (const [j, i] of splits.entries()) {
      const m = new Date(time[i] + 'T00:00:00Z');
      let txt =
        state.period === '1Y' || state.period === '6M'
          ? m.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
          : reportDate(time[i], true);
      if (state.period === '1Y' && (j === 0 || j === freq)) txt += ' ’' + time[i].slice(2, 4);
      const align = !j ? 'start' : j === freq ? 'end' : 'middle';
      grid.push(`<text x="${x(i)}" y="${H - 5}" text-anchor="${align}">${txt}</text>`);
    }
    const d = 'M' + coords.join(' L');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs>
      <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--plot)" stop-opacity=".26"/><stop offset="1" stop-color="var(--plot)" stop-opacity=".01"/></linearGradient>
      <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="0"><stop stop-color="var(--plot2)"/><stop offset=".85" stop-color="var(--plot)"/></linearGradient>
      </defs>${grid.join('')}
      <path d="${d}L${right},${floor}H${left}Z" fill="url(#wash)"/>
      <path d="${d}" stroke="url(#stroke)" stroke-width="2.45" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path id="guide" stroke="var(--plot)" opacity=".6" stroke-dasharray="4 3"/>
      <g id="point"><circle r="10" fill="var(--plot)" opacity=".15"/><circle r="5" fill="var(--plot)" stroke="var(--surface)" stroke-width="2"/></g>`;
    show(pos, false);
  }
  function show(i, active = true) {
    if (!x || !$('point')) return;
    pos = Math.max(0, Math.min(i, last));
    const px = x(pos),
      py = y(values[pos]);
    $('guide').setAttribute('d', active ? `M${px},6V${H - 29}` : '');
    $('point').setAttribute('transform', `translate(${px} ${py})`);
    svg.setAttribute('aria-valuenow', pos);
    svg.setAttribute('aria-valuetext', reportDate(time[pos]) + ', ' + money(values[pos]));
    tip.hidden = !active;
    if (active) {
      tip.innerHTML = `<span>${reportDate(time[pos])}</span><strong>${money(values[pos])}</strong>`;
      tip.style.top = Math.max(0, Math.min(H - 65, py - 46)) + 'px';
      tip.style.left = Math.max(0, px + tip.offsetWidth + 15 > W ? px - tip.offsetWidth - 14 : px + 14) + 'px';
    }
  }
  function move(e) {
    if (!x) return;
    const at = (e.clientX - svg.getBoundingClientRect().left - x(0)) / (x(last) - x(0));
    show(Math.round(last * at));
  }
  svg.onpointermove = move;
  svg.onpointerdown = move;
  svg.onpointerleave = () => show(last, false);
  svg.onblur = () => show(last, false);
  svg.onkeydown = (e) => {
    const n = {
      ArrowLeft: pos - 1,
      ArrowDown: pos - 1,
      ArrowRight: pos + 1,
      ArrowUp: pos + 1,
      Home: 0,
      End: last,
      Escape: last,
    }[e.key];
    if (n !== undefined) {
      e.preventDefault();
      show(n, e.key !== 'Escape');
    }
  };
  observeChart = new ResizeObserver(draw);
  observeChart.observe(box);
  draw();
}
const categoryNames = [
  'Public markets',
  'Fixed income',
  'Real estate',
  'Private equity',
  'Cash & deposits',
  'Digital assets',
  'Collectibles',
];
function allocation() {
  const t = totals(),
    which = state.group;
  const buckets = groups(which)
    .filter((b) => b.value > 0)
    .map((b, i) => ({
      ...b,
      color:
        which === 'cat'
          ? palette[classes.indexOf(b.n)]
          : [palette[2], palette[0], palette[3], ...palette.slice(4), palette[1]][i],
      weight: safeRate(b.value, t.gross),
    }));
  let offset = 0;
  const ring = buckets
    .map((b, i) => {
      const gap = buckets.length === 1 ? 0 : Math.min(0.52, b.weight * 0.16);
      const c = `<circle cx="110" cy="110" r="89" fill="none" stroke="${b.color}" pathLength="100" stroke-dasharray="${b.weight - gap} ${100 - b.weight + gap}" stroke-dashoffset="${-offset - gap / 2}" stroke-width="31" transform="rotate(-90 110 110)" data-sector="${i}" data-name="${esc(b.n)}"/>`;
      offset += b.weight;
      return c;
    })
    .join('');
  return `<article class="card allocation">
    <div class="headrow"><h2>Asset allocation</h2>${selectBox(
      'byGroup',
      'Group allocation by',
      [
        ['cat', 'Asset class'],
        ['owner', 'Owner'],
        ['institution', 'Institution'],
      ],
      state.group,
    )}</div>
    <div class="allocmain">
      <div class="ring">
        <svg viewBox="0 0 220 220" aria-label="Allocation by ${which === 'cat' ? 'asset class' : which}">${ring}</svg>
        <div class="center"><span id="ringLabel">Gross assets</span><strong id="ringValue">${moneyShort(t.gross)}</strong></div>
      </div>
      <div class="legend">${buckets.map((b, i) => `<button data-sector="${i}" data-n="${esc(b.n)}" data-val="${moneyShort(b.value)}" data-pct="${rateText(b.weight, 1)}" aria-label="Filter by ${esc(b.n)}, ${money(b.value)}, ${rateText(b.weight)}" title="${esc(b.n)} · ${money(b.value)}"><i style="background:${b.color}"></i><span>${esc(which === 'cat' ? categoryNames[classes.indexOf(b.n)] : b.n)}</span><b>${rateText(b.weight, 1)}</b></button>`).join('') || '<p class="small">No positive valuations</p>'}</div>
    </div>
    <div class="coverage">
      <div class="quality"><span class="qicon">${icon('review', 21)}</span><div><b>Valuation coverage</b><small>${t.known} of ${state.assets.length} holdings valued</small></div></div>
      <button class="reviewlink" data-go="review">${t.issues.length ? `${t.issues.length} to review` : 'All reviewed'} ${icon('arrow', 16)}</button>
    </div>
  </article>`;
}
function detailStats(a) {
  const series = historic(a),
    now = a.value,
    change = delta(now, series[0]);
  const w = now === null ? null : safeRate(now, totals().gross);
  return `<div class="explore"><div><small>Weight</small><b>${rateText(w)}</b></div><div><small>${state.period} change</small><b class="${tint(change)}">${dollar(change)}</b></div><div><small>Change %</small><b class="${tint(change)}">${change === null ? '—' : percentChange(safeRate(change, series[0]))}</b></div></div>`;
}
function wireRing() {
  const card = document.querySelector('.allocation');
  if (!card) return;
  const nodes = card.querySelectorAll('[data-sector]');
  function isolate(k) {
    const itm = card.querySelector('.legend [data-sector="' + k + '"]');
    for (const el of nodes) {
      el.classList.toggle('dim', !!itm && el.dataset.sector !== k);
      el.classList.toggle('lit', !!itm && el.dataset.sector === k);
    }
    $('ringLabel').textContent = itm ? itm.dataset.pct : 'Gross assets';
    $('ringValue').textContent = itm ? itm.dataset.val : moneyShort(totals().gross);
  }
  for (const n of nodes) {
    n.onmouseenter = n.onfocus = () => isolate(n.dataset.sector);
    n.onmouseleave = n.onblur = () => isolate('-1');
    n.onclick = () => {
      const value = n.dataset.n || n.dataset.name;
      if (!document.querySelector('#ledger')) navigate('overview');
      clearLedger();
      state.kind = state.group;
      state.which = value;
      ledgerRefresh();
      $('ledger').scrollIntoView({ block: 'start' });
      $('resetFilter')?.focus({ preventScroll: true });
    };
  }
}
const hcols = [
  ['name', 'Holding'],
  ['value', 'Market value'],
  ['weight', 'Weight'],
  ['move', 'Change'],
  ['pct', 'Change %'],
  ['line', 'Trend'],
  ['date', 'Valued on'],
  ['status', 'Status'],
];
const statuses = ['Current', 'Stale', 'Conflict', 'Missing'];
function sortedRows() {
  const rows = state.assets.filter(
    (a) =>
      (!state.which || a[state.kind] === state.which) &&
      (!state.only || (state.only === 'review' ? status(a) !== 'Current' : status(a) === state.only)) &&
      sourceOf(a).includes(state.find.toLowerCase().trim()),
  );
  const data = rows.map((a) => {
    const start = historic(a)[0],
      move = delta(a.value, start);
    return {
      a,
      name: shortName[a.id],
      value: a.value,
      weight: a.value,
      move,
      pct: move === null ? null : safeRate(move, start),
      date: a.date,
      status: status(a),
    };
  });
  const k = state.by;
  return data.sort((a, b) => {
    if (a[k] == null || b[k] == null) return Number(a[k] == null) - Number(b[k] == null);
    return state.dir * (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]);
  });
}
function clearLedger() {
  Object.assign(state, { find: '', only: '', which: '', kind: 'cat' });
  if ($('quickSearch')) $('quickSearch').value = '';
}
function ledgerRefresh() {
  const container = $('entries');
  if (!container) return;
  const rows = sortedRows(),
    t = totals(),
    n = (state.which ? 1 : 0) + (state.only ? 1 : 0),
    displayed = sum(rows.map((r) => r.a));
  $('recordcount').textContent = rows.length;
  $('filterBtn').innerHTML = icon('filters', 16) + '<span>Filter' + (n ? ' (' + n + ')' : '') + '</span>';
  $('filterBtn').classList.toggle('filtered', !!n);
  $('inlineFilters').innerHTML = n
    ? `<button class="token" id="resetFilter" data-action="removefilters">${esc([state.which, state.only === 'review' ? 'Needs review' : state.only].filter(Boolean).join(' · '))} ${icon('x', 15)}</button>`
    : '';
  const labels = hcols.map(([key, txt]) => [
    key,
    key === 'move'
      ? state.period + ' change'
      : key === 'pct'
        ? 'Change %'
        : key === 'line'
          ? state.period + ' trend'
          : txt,
  ]);
  const header = labels
    .map(
      ([key, txt]) =>
        `<th class="c-${key}" scope="col" ${state.by === key ? 'aria-sort="' + (state.dir === 1 ? 'ascending' : 'descending') + '"' : ''}>${key === 'line' ? txt : `<button data-sort="${key}">${txt}${icon(key === state.by ? (state.dir === 1 ? 'asc' : 'desc') : 'sort', 14)}</button>`}</th>`,
    )
    .join('');
  const body = rows
    .map((r) => {
      const { a, move, value } = r,
        w = value === null ? null : safeRate(value, t.gross);
      return `<tr data-row="${a.id}">
      <td class="c-name"><button data-detail="${a.id}" aria-label="View ${esc(r.name)}">${itemIcon(a)}<span><b>${esc(r.name)}</b><small title="${esc(a.source || 'Source not supplied')}">${esc(a.institution)} · ${esc(a.source || 'Source not supplied')}</small></span></button></td>
      <td class="c-value">${value == null ? '—' : money(value)}<small class="pocket ${tint(r.pct)}">${r.pct == null ? '' : percentChange(r.pct) + ' · ' + state.period}</small></td>
      <td class="c-weight"><div class="weight">${w === null ? '' : `<i><em style="width:${w}%;background:${themeColor(a)}"></em></i>`}<span>${rateText(w)}</span></div></td>
      <td class="c-move ${tint(move)}">${dollar(move)}</td>
      <td class="c-pct ${tint(r.pct)}">${percentChange(r.pct)}</td>
      <td class="c-line">${spark(a)}</td>
      <td class="c-date">${reportDate(a.date)}</td>
      <td class="c-status">${badge(a)}</td>
      <td class="edge">${icon('right', 16)}</td>
    </tr>`;
    })
    .join('');
  container.innerHTML =
    `<table class="book" aria-label="Holding valuations in USD"><thead><tr>${header}<th aria-label="Open holding"></th></tr></thead><tbody>${body}</tbody></table>` +
    (rows.length
      ? `<div class="bookend"><span>${rows.length} of ${state.assets.length} holdings · ${rows.filter((r) => r.value === null).length} unvalued</span><span>Known value <b>${money(displayed)}</b></span></div>`
      : '<div class="empty">No holdings match this selection. <button class="link" data-action="wipe">Clear all filters</button></div>');
}
function ledger() {
  return `<section class="card ledger" id="ledger">
    <div class="bookhead"><div class="booktitle"><h2>Holdings <span id="recordcount"></span></h2><div id="inlineFilters"></div></div>
      <div class="actions">
        <div class="fieldSearch">${icon('search', 17)}<input aria-label="Search holdings" placeholder="${window.innerWidth < 370 ? 'Search' : 'Search holdings'}" type="search" id="quickSearch" value="${esc(state.find)}"></div>
        <button class="btn alt" id="filterBtn" data-action="filters" aria-label="Filter holdings"></button>
      </div>
    </div>
    <div id="entries"></div>
  </section>`;
}
function filtersDialog() {
  const types = [
    ['cat', 'Asset class'],
    ['owner', 'Owner'],
    ['institution', 'Institution'],
  ];
  openPanel(
    'Filter holdings',
    `<div class="formrows">
    <label>Group by ${selectBox('filterKey', 'Group by', types, state.kind)}</label>
    <label>Selection <span id="filterChoice"></span></label>
    <label>Valuation status ${selectBox('filterStatus', 'Valuation status', [['', 'Any status'], ['review', 'Needs review'], ...statuses.map((s) => [s, s])], state.only)}</label>
    <label>Sort by ${selectBox(
      'sortKey',
      'Sort by',
      hcols.filter((c) => c[0] !== 'line'),
      state.by,
    )}</label>
    <label>Order ${selectBox(
      'order',
      'Order',
      [
        ['-1', 'Descending'],
        ['1', 'Ascending'],
      ],
      String(state.dir),
    )}</label>
    </div><div class="actions"><button class="btn" data-action="applyfilter">Apply</button><button class="btn alt" data-action="wipe">Reset all</button></div>`,
  );
  const choose = () => {
    const k = $('filterKey').value;
    $('filterChoice').innerHTML = selectBox(
      'filterItem',
      'Selection',
      [['', 'All'], ...groups(k).map((v) => [v.n, v.n])],
      k === state.kind ? state.which : '',
    );
  };
  choose();
  $('filterKey').onchange = choose;
}
function dashboard() {
  const t = totals();
  const count = (s) => t.issues.filter((a) => status(a) === s).length;
  const reviewValue = sum(t.issues.filter((a) => a.value !== null));
  return `<div class="headline">
    <div class="titleline"><h1>Wealth overview</h1><span class="sample">Sample data</span></div>
    <div class="tools"><span class="asof">${icon('calendar', 17)}${reportDate(SNAP)}<i></i>USD</span>
      <div class="menuplace"><button class="btn export" aria-controls="exports" aria-expanded="false" data-menu="exports">${icon('download', 17)}Export ${icon('down', 14)}</button>
      <div id="exports" class="pop" hidden><button class="pitem" data-action="filteredexport">${icon('download')}Visible holdings · CSV</button><button class="pitem" data-action="export">${icon('assets')}Full register · CSV</button><button class="pitem" data-action="print">${icon('statements')}Print / Save PDF</button></div></div>
    </div>
  </div>
  <div class="readout-strip"><span class="readout-mark"></span><strong>READ-ONLY WORKSPACE</strong><span>Fictional family portfolio</span><span>No transfers, trades or investment advice</span></div>
  <section class="review-banner" aria-label="Portfolio data quality">
    <div class="review-banner-copy"><span class="eyebrow">DATA QUALITY · SECOND-LOOK QUEUE</span>
      <h2>${t.issues.length ? t.issues.length + ' records need attention' : 'All sample valuations are current'}</h2>
      <p>${t.issues.length ? money(reviewValue) + ' in currently valued records has a stale or conflicting source. Missing values stay outside known totals.' : 'No outstanding sample valuation issues.'}</p>
    </div>
    <div class="review-counts">
      <span><b>${count('Conflict')}</b>Conflict</span>
      <span><b>${count('Stale')}</b>Stale</span>
      <span><b>${count('Missing')}</b>Missing</span>
    </div>
    <button class="btn" data-go="review">Review records ${icon('right', 15)}</button>
  </section>
  <div class="topgrid">${chart()}${allocation()}</div>${sourceNote}${ledger()}
  <div class="case-cta"><div><span class="eyebrow">PRODUCT DESIGN</span><strong>See the use case, interaction logic and design decisions.</strong></div><a href="case-study.html">Open product case study ${icon('right', 15)}</a></div>`;
}
function bars(key, limit = 99) {
  const t = totals();
  return (
    groups(key)
      .slice(0, limit)
      .map(
        (a) =>
          '<div class="bar-row"><span>' +
          esc(a.n) +
          '</span><div class="bar"><i style="width:' +
          (t.gross ? (a.value / t.gross) * 100 : 0) +
          '%;background:' +
          a.color +
          '"></i></div><strong class="num">' +
          pct(a.value, t.gross) +
          '</strong></div>',
      )
      .join('') + sourceNote
  );
}
function treemap() {
  return (
    '<div class="treemap">' +
    state.assets
      .filter((a) => a.value !== null)
      .sort((a, b) => b.value - a.value)
      .map(
        (a) =>
          '<button data-detail="' +
          a.id +
          '" style="flex-grow:' +
          Math.max(1, a.value / 100000) +
          '"><strong>' +
          esc(a.name) +
          '</strong><span>' +
          short(a.value) +
          ' · ' +
          pct(a.value, totals().gross) +
          '</span></button>',
      )
      .join('') +
    '</div><p class="small" style="margin-top:9px">Relative tile size is approximate; exact shares are labelled.</p>'
  );
}
function analytics() {
  const t = totals(),
    d3 = historyData['3M'];
  let peak = 0;
  const dd3 = d3.map((x) => {
    peak = Math.max(peak, x[1]);
    return (x[1] / peak - 1) * 100;
  });
  return (
    title('Portfolio', 'Portfolio analytics', 'Exposure, concentration and archived valuation history.') +
    '<div class="grid two">' +
    chart() +
    allocation() +
    '<article class="card">' +
    section('Holdings concentration', 'Known assets only') +
    treemap() +
    '</article><article class="card">' +
    section('Institution exposure') +
    bars('institution') +
    '</article><article class="card">' +
    section('Ownership exposure') +
    bars('owner') +
    '</article><article class="card">' +
    section('Snapshot ratios') +
    metric('Property concentration', pct(t.property, t.gross), 'Real estate / assets') +
    metric('Known value under review', money(sum(t.issues)), 'Stale and conflicting records') +
    metric(
      '3M snapshot drawdown',
      Math.min(...dd3).toFixed(2) + '%',
      'Observed valuation snapshots, not investment drawdown',
    ) +
    '</article></div><div class="notice" style="margin-top:16px">Snapshot drawdown uses the original 3M reporting dates. Changes in net worth include cash flows. Investment returns require separate cash-flow records.</div>'
  );
}
function table(headers, rows) {
  return (
    '<div class="tablewrap"><table><thead><tr>' +
    headers.map((x) => '<th scope="col">' + esc(x) + '</th>').join('') +
    '</tr></thead><tbody>' +
    (rows.length
      ? rows
          .map(
            (row) =>
              '<tr>' +
              row
                .map(
                  (x, i) =>
                    '<td data-label="' +
                    esc(headers[i]) +
                    '"' +
                    (headers[i].includes('USD') ? ' class="money"' : '') +
                    '>' +
                    x +
                    '</td>',
                )
                .join('') +
              '</tr>',
          )
          .join('')
      : '<tr><td colspan="' + headers.length + '"><div class="empty">No matching records.</div></td></tr>') +
    '</tbody></table></div>'
  );
}
function filtered() {
  const q = state.query.toLowerCase().trim();
  return state.assets
    .filter(
      (a) =>
        (state.filter === 'all' || a.cat === state.filter) &&
        [a.name, a.cat, a.owner, a.institution, a.source].join(' ').toLowerCase().includes(q),
    )
    .sort((a, b) =>
      state.sort === 'name'
        ? a.name.localeCompare(b.name)
        : state.sort === 'date'
          ? (b.date || '').localeCompare(a.date || '')
          : (b.value ?? -1) - (a.value ?? -1),
    );
}
function assetResults() {
  const rows = filtered();
  $('asset-count').textContent = rows.length + ' of ' + state.assets.length + ' assets';
  $('asset-results').innerHTML =
    state.mode === 'lite'
      ? '<div class="grid asset-grid">' +
        (rows.length
          ? rows
              .map(
                (a) =>
                  '<article class="card asset-card"><div class="sectionhead"><h3>' +
                  esc(a.name) +
                  '</h3>' +
                  badge(a) +
                  '</div><strong class="num">' +
                  money(a.value) +
                  '</strong><p class="small">' +
                  esc(a.cat) +
                  ' · ' +
                  src(a) +
                  '</p>' +
                  button('View details', 'detail', a.id) +
                  '</article>',
              )
              .join('')
          : '<div class="empty">No matching assets.</div>') +
        '</div>'
      : table(
          [
            'Asset',
            'Class',
            'Owner',
            'Institution',
            'Original / reporting',
            'Value USD',
            'Source / date',
            'Status',
            'Action',
          ],
          rows.map((a) => [
            esc(a.name),
            esc(a.cat),
            esc(a.owner),
            esc(a.institution),
            'USD / USD',
            money(a.value),
            src(a),
            badge(a),
            button('Details', 'detail', a.id),
          ]),
        );
}
function assetPage() {
  return (
    title(
      'Asset register',
      state.mode === 'lite' ? 'Holdings' : 'Asset register',
      'Search sample holdings, inspect their source and review data quality.',
    ) +
    '<article class="card"><div class="toolbar"><input id="search" type="search" aria-label="Search assets" placeholder="Search assets" value="' +
    esc(state.query) +
    '"><select id="filter" aria-label="Asset class"><option value="all">All asset classes</option>' +
    classes.map((c) => '<option' + (state.filter === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') +
    '</select><select id="sort" aria-label="Sort assets"><option value="value"' +
    (state.sort === 'value' ? ' selected' : '') +
    '>Highest value</option><option value="name"' +
    (state.sort === 'name' ? ' selected' : '') +
    '>Name A–Z</option><option value="date"' +
    (state.sort === 'date' ? ' selected' : '') +
    '>Newest valuation</option></select>' +
    button('Clear filters', 'action', 'clear') +
    (state.mode === 'advanced' ? button('Export CSV', 'action', 'export') : '') +
    '</div><p id="asset-count" class="small" style="margin-top:12px"></p></article><div id="asset-results" style="margin-top:16px"></div>'
  );
}
function ownership() {
  const selected = state.assets.filter((a) => a.owner === state.owner);
  return (
    title(
      'Advanced / Ownership',
      'Ownership',
      'Consolidated ownership map. Each asset belongs to one sample legal entity.',
    ) +
    '<article class="card entity-map"><div class="entity-root">Northstar family</div><div class="entity-branches">' +
    entities
      .map(
        (e) =>
          '<button data-owner="' +
          esc(e) +
          '" aria-pressed="' +
          (e === state.owner) +
          '"><b>' +
          esc(e) +
          '</b><span class="num">' +
          money(sum(state.assets.filter((a) => a.owner === e))) +
          '</span></button>',
      )
      .join('') +
    '</div>' +
    section(
      state.owner,
      'Known gross assets · liabilities are shown at consolidated level; legal borrower not supplied.',
    ) +
    table(
      ['Holding', 'Value USD', 'Source / date', 'Status', 'Action'],
      selected.map((a) => [esc(a.name), money(a.value), src(a), badge(a), button('Details', 'detail', a.id)]),
    ) +
    '</article>'
  );
}
function institution() {
  return (
    title('Advanced / Custodians', 'Institutions', 'Known assets grouped by reporting institution.') +
    '<article class="card">' +
    table(
      ['Institution', 'Holdings', 'Known value USD', 'Latest valuation'],
      groups('institution').map((x) => {
        const a = state.assets.filter((a) => a.institution === x.n);
        return [
          esc(x.n),
          a.length,
          money(x.value),
          date(
            a
              .map((y) => y.date)
              .filter(Boolean)
              .sort()
              .at(-1),
          ),
        ];
      }),
    ) +
    '</article>'
  );
}
function liabilities() {
  return (
    title('Advanced / Balance sheet', 'Liabilities', 'Consolidated known obligations and sources.') +
    '<article class="card">' +
    metric('Mortgage balance', money(DEBT), 'Sample mortgage statement · 10 Dec 2026') +
    sourceNote +
    '<p class="small">Legal borrower, interest rate and maturity are not supplied.</p></article>'
  );
}
function liquidity() {
  const t = totals();
  return (
    title('Advanced / Cash', 'Liquidity', 'Cash and deposits, not a forecast of future cash flows.') +
    '<div class="grid two"><article class="card">' +
    metric(
      'Known cash',
      money(t.cash),
      '' +
        (state.assets.find((x) => x.id === 'cash').source +
          ' · ' +
          date(state.assets.find((x) => x.id === 'cash').date)) +
        '',
    ) +
    metric('Cash / assets', pct(t.cash, t.gross), 'Known gross assets') +
    '</article><article class="card">' +
    section('Cash holdings') +
    table(
      ['Asset', 'Value USD', 'Source', 'Status'],
      state.assets.filter((a) => a.cat === classes[4]).map((a) => [esc(a.name), money(a.value), src(a), badge(a)]),
    ) +
    '</article></div><div class="notice" style="margin-top:16px">Other assets may be liquid, but settlement periods and lockups have not been supplied. No cash-flow forecast is implied.</div>'
  );
}
function reviewRows(list) {
  const priority = { Conflict: 0, Stale: 1, Missing: 2 };
  const ordered = [...list].sort((a, b) => priority[status(a)] - priority[status(b)]);
  return ordered.length
    ? '<div class="stack">' +
        ordered
          .map((a) => {
            const s = status(a);
            const explanation =
              s === 'Missing'
                ? 'No valuation supplied. This holding is excluded from known assets and net worth.'
                : s === 'Stale'
                  ? 'The selected valuation is ' + days(a.date) + ' days old. Keep it visible, but request a refreshed source.'
                  : 'Two sample sources differ by ' + money(Math.abs(a.value - a.alt.value)) + '. Compare both before selecting a value.';
            const metadata = s === 'Missing'
              ? 'Source: not supplied · Valuation date: not supplied'
              : 'Source: ' + esc(a.source || 'Not supplied') + ' · Valued: ' + date(a.date);
            const actionLabel = s === 'Conflict' ? 'Compare sources' : s === 'Stale' ? 'Refresh valuation' : 'Add valuation';
            return '<div class="review-item"><div class="review-copy"><div class="review-item-heading"><h3>' +
              esc(a.name) + '</h3>' + badge(a) + '</div><p>' + explanation + '</p><small class="review-meta">' +
              metadata + ' · ' + esc(a.institution) + '</small></div>' +
              button(actionLabel, 'detail', a.id) + '</div>';
          })
          .join('') +
        '</div>'
    : '<div class="empty-state"><span class="empty-state-icon">' + icon('review', 22) + '</span><div><strong>No records need a second look</strong><p>Every valued holding currently has a recent source and no open conflict. You can still add a new statement to refresh the snapshot.</p></div>' + button('Add a statement', 'go', 'statements') + '</div>';
}
function review() {
  const items = totals().issues;
  const count = (s) => items.filter((a) => status(a) === s).length;
  const reviewValue = sum(items.filter((a) => a.value !== null));
  return (
    title('Data quality', 'Valuation review', 'A prioritized queue for figures that need a second look. Resolve source conflicts, refresh old valuations and add missing evidence.') +
    '<div class="review-summary">' +
      metric('Open records', String(items.length), 'Across the sample portfolio') +
      metric('Conflicting sources', String(count('Conflict')), 'Compare both values before choosing') +
      metric('Stale valuations', String(count('Stale')), 'More than 60 days old') +
      metric('Known value under review', money(reviewValue), 'Excludes missing valuations') +
    '</div>' +
    '<article class="card">' +
      section('Review queue', 'Priority order: source conflict → stale valuation → missing value. No value is silently replaced.') +
      reviewRows(items) +
    '</article>' +
    '<div class="notice review-method-note">Review rule: a conflict remains visible until a person chooses a source; a stale value remains in the known total with its age disclosed; a missing value is excluded until evidence is supplied.</div>'
  );
}
function statements() {
  return (
    title(
      'Statement intake',
      'Statements',
      'Bring in a sample statement, validate its fields, compare the proposed changes and accept only after review.',
    ) +
    (() => {
      const statementComplete = state.activity.some((item) => item.title === 'Sample statement accepted');
      const activeStep = state.pending.length ? 3 : statementComplete ? 4 : 1;
      const labels = ['Upload', 'Validate', 'Compare', 'Accept'];
      return '<ol class="statement-stepper" aria-label="Statement workflow">' + labels.map((label, index) => {
        const number = index + 1;
        const cls = number < activeStep ? 'done' : number === activeStep ? 'active' : '';
        return '<li class="' + cls + '"' + (number === activeStep ? ' aria-current="step"' : '') + '><span>' + String(number).padStart(2, '0') + '</span><b>' + label + '</b></li>';
      }).join('') + '</ol>';
    })() +
    '<div class="grid two"><article class="card">' +
    section('1 / Choose a statement', 'Local browser processing · CSV only · Maximum 2 MB') +
    '<div class="drop" id="drop"><span class="drop-icon">' + icon('download', 24) + '</span><h3>Drop a sample CSV or browse files</h3><p>Use fictional data only. The file is read in this browser and is not sent to a server.</p><input type="file" id="file" accept=".csv,text/csv" aria-label="Choose sample CSV"></div><div class="actions" style="margin-top:14px">' +
    button('Try sample statement', 'action', 'sample', false) +
    button('Download sample CSV', 'action', 'sample-download') +
    '</div><p class="notice" id="statement-status" role="status" style="margin-top:12px">' +
    esc(state.notice || 'Ready for a CSV. Required columns: id, value, source and date.') +
    '</p></article><article class="card">' +
    section('What happens next') +
    '<div class="intake-step"><b>02 · Validate</b><p>Check asset IDs, numeric values, source names, date format and duplicate rows.</p></div><div class="intake-step"><b>03 · Compare</b><p>See before-and-after values, source dates and the net-worth impact before anything changes.</p></div><div class="intake-step"><b>04 · Accept</b><p>Approve the sample changes explicitly. The session audit trail records the decision.</p></div><p class="small">This is a local prototype: accepted changes last for this browser session only. No live bank or custodian integrations are connected.</p></article></div>' +
    '<div id="statement-empty" class="empty-state statement-empty"><span class="empty-state-icon">' + icon('statements', 22) + '</span><div><strong>No statement has been added yet</strong><p>Start with the built-in sample to see validation, comparison and approval without using private financial information.</p></div></div>' +
    '<div id="preview" class="stack"></div><article class="card" style="margin-top:16px">' +
    section('Session audit trail', 'Accepted changes are recorded here for this session.') +
    (state.activity.length
      ? state.activity
          .map((a) => '<div class="row"><div><strong>' + esc(a.title) + '</strong><div class="small">' + esc(a.detail) + '</div></div><strong class="num">' + signed(a.delta) + '</strong></div>')
          .join('')
      : '<div class="empty">No accepted changes yet. The original sample remains unchanged.</div>') +
    '</article>'
  );
}
function preview() {
  if (!$('preview')) return;
  const p = state.pending;
  const empty = $('statement-empty');
  if (empty) empty.hidden = p.length > 0;
  $('preview').innerHTML = p.length
    ? '<article class="card">' +
      section('2 / Compare valuations') +
      table(
        ['Asset', 'Before USD', 'After USD', 'Difference USD', 'Source / date'],
        p.map((a) => [
          esc(a.name),
          money(a.before),
          money(a.after),
          signed(a.after - (a.before ?? 0)),
          esc(a.source) + ' · ' + date(a.date),
        ]),
      ) +
      '<div class="delta"><span>Change to known net worth</span><strong class="num">' +
      signed(p.reduce((s, a) => s + a.after - (a.before ?? 0), 0)) +
      '</strong></div><p class="small">Unknown prior valuations are newly included, not treated as verified zero.</p><div class="actions" style="margin-top:14px">' +
      button('Accept sample updates', 'action', 'accept', false) +
      button('Discard', 'action', 'discard') +
      '</div></article>'
    : '';
}
function report() {
  const t = totals();
  const rows = state.assets.map((a) => [
    esc(shortName[a.id]),
    money(a.value),
    esc(a.source || 'Not supplied'),
    reportDate(a.date),
    badge(a),
  ]);
  return (
    title('Advanced / Reports', 'Snapshot report', 'A source-aware, printable view of the fictional family portfolio. Every holding retains its valuation date and evidence status.') +
    '<div class="report-metrics">' +
      metric('Known assets', money(t.gross), 'Valued holdings only') +
      metric('Liabilities', money(DEBT), 'Illustrative mortgage balance') +
      metric('Known net worth', money(t.net), 'Known assets less liabilities') +
      metric('Records to review', String(t.issues.length), 'Stale, conflicting or missing') +
    '</div>' +
    '<article class="card">' +
      section('Northstar family · ' + date(SNAP), 'Consolidated USD snapshot · fictional records · read-only') +
      table(['Holding', 'Value USD', 'Source', 'Valuation date', 'Status'], rows) +
      sourceNote +
      '<div class="notice">This report is a snapshot, not an investment-performance statement. Changes in balances may include cash flows; no investment return is inferred.</div>' +
      '<div class="actions" style="margin-top:16px">' +
        button('Download asset CSV', 'action', 'export') +
        button('Print report', 'action', 'print') +
      '</div>' +
    '</article>'
  );
}
function detail(id) {
  const a = state.assets.find((x) => x.id === id);
  if (!a) return;
  $('dialog-title').textContent = a.name;
  $('dialog-body').innerHTML =
    '<strong class="num" style="font-size:2rem">' +
    money(a.value) +
    '</strong><div class="detail-status">' +
    badge(a) +
    '</div>' +
    detailStats(a) +
    [
      ['Class', a.cat],
      ['Legal owner', a.owner],
      ['Institution', a.institution],
      ['Currency', 'USD'],
      ['Source', a.source || 'Not supplied'],
      ['Valuation date', date(a.date)],
    ]
      .map(
        (x) =>
          '<div class="row"><span class="muted">' + esc(x[0]) + '</span><strong>' + esc(x[1]) + '</strong></div>',
      )
      .join('') +
    (a.alt
      ? '<div class="compare"><div><small>' +
        src(a) +
        '</small><strong>' +
        money(a.value) +
        '</strong>Selected</div><div><small>' +
        esc(a.alt.source) +
        ' · ' +
        date(a.alt.date) +
        '</small><strong>' +
        money(a.alt.value) +
        '</strong>Alternate</div></div><p class="small">Using the alternate would ' +
        (a.alt.value < a.value ? 'reduce' : 'increase') +
        ' net worth by ' +
        money(Math.abs(a.alt.value - a.value)) +
        '. Both sources are recorded in the session audit trail.</p><div class="actions">' +
        button('Keep current', 'resolve', id + ':current', false) +
        button('Use alternate', 'resolve', id + ':alternate') +
        '</div>'
      : status(a) !== 'Current'
        ? button('Add updated statement', 'go', 'statements')
        : '');
  if (!$('detail').open) $('detail').showModal();
}
function resolve(v) {
  const [id, choice] = v.split(':'),
    a = state.assets.find((x) => x.id === id);
  if (!a?.alt) return;
  const prior = a.value,
    alt = a.alt,
    info = a.source + ' ' + money(prior) + ' vs ' + alt.source + ' ' + money(alt.value) + '; selected ' + choice;
  if (choice === 'alternate') {
    a.value = alt.value;
    a.date = alt.date;
    a.source = alt.source;
  }
  delete a.alt;
  state.activity.unshift({ title: 'Conflict reviewed: ' + a.name, detail: info, delta: a.value - prior });
  render();
  detail(id);
}
function prepare(text) {
  state.generation++;
  state.pending = [];
  try {
    state.pending = validateStatement(text, state.assets);
    state.notice = 'Validated ' + state.pending.length + ' rows. Review changes before accepting.';
  } catch (e) {
    state.notice = e.message;
  }
  render();
}
async function fileRead(file) {
  const generation = ++state.generation;
  if (!file) return;
  state.pending = [];
  state.notice = 'Reading sample CSV…';
  preview();
  $('statement-status').textContent = state.notice;
  $('statement-status').classList.add('is-loading');
  if (!file.name.toLowerCase().endsWith('.csv') || file.size > 2 * 1024 * 1024) {
    state.notice = 'Choose a CSV no larger than 2 MB.';
    render();
    return;
  }
  try {
    const text = await file.text();
    if (generation === state.generation && state.page === 'statements') prepare(text);
  } catch (e) {
    state.notice = 'Unable to read file.';
    if (state.page === 'statements') render();
  }
}
function download(name, body) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvCell = (x) => {
  let s = String(x ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
function action(a) {
  switch (a) {
    case 'clear':
      state.query = '';
      state.filter = 'all';
      state.sort = 'value';
      render();
      break;
    case 'sample':
      prepare(sample);
      break;
    case 'sample-download':
      download('wealth-sample.csv', sample);
      break;
    case 'discard':
      state.generation++;
      state.pending = [];
      state.notice = 'Preview discarded.';
      render();
      break;
    case 'accept':
      if (!state.pending.length) return;
      {
        const p = state.pending;
        for (const x of p) {
          const a = state.assets.find((a) => a.id === x.id);
          if (!a || a.value !== x.before || a.alt) {
            state.pending = [];
            state.notice = 'The selected snapshot changed. Please validate the statement again.';
            render();
            return;
          }
        }
        const delta = p.reduce((s, x) => s + x.after - (x.before ?? 0), 0);
        p.forEach((x) => {
          const a = state.assets.find((a) => a.id === x.id);
          a.value = x.after;
          a.date = x.date;
          a.source = x.source;
        });
        state.activity.unshift({
          title: 'Sample statement accepted',
          detail: p
            .map(
              (x) =>
                x.name +
                ': ' +
                money(x.before) +
                ' → ' +
                money(x.after) +
                ' (' +
                x.source +
                ', ' +
                date(x.date) +
                ')',
            )
            .join(' · '),
          delta,
        });
        state.pending = [];
        state.notice = 'Sample snapshot updated.';
        render();
        break;
      }
    case 'export':
      download(
        'wealth-assets.csv',
        [
          ['id', 'asset', 'class', 'owner', 'institution', 'currency', 'value', 'source', 'date', 'status'],
          ...state.assets.map((a) => [
            a.id,
            a.name,
            a.cat,
            a.owner,
            a.institution,
            'USD',
            a.value,
            a.source,
            a.date,
            status(a),
          ]),
        ]
          .map((r) => r.map(csvCell).join(','))
          .join('\r\n'),
      );
      break;
    case 'print':
      window.print();
      break;
  }
}
function fatal(e) {
  $('fatal').hidden = false;
  $('fatal').textContent = 'Dashboard error: ' + (e?.message || String(e));
  console.error(e);
}

function guide() {
  const details = {
    Current: 'The selected source is at most 60 days old and has no open conflict.',
    Stale: 'Keep the last known amount in the total and show when it was valued.',
    Conflict: 'Show both amounts and the impact of choosing the alternative.',
    Missing: 'Show a dash and exclude the holding from valued assets.',
  };
  const pairs = [
    ['ink', 'Primary'],
    ['muted', 'Secondary'],
    ['plot', 'Series'],
    ['good', 'Increase'],
    ['bad', 'Decrease'],
    ['warn', 'Review'],
  ];
  const swatches = pairs
    .map(([v, name]) => `<div><i style="background:var(--${v})"></i><b>${name}</b><code>--${v}</code></div>`)
    .join('');
  const rows = statuses.map((s) => `<div class="gstatus">${statusMark(s)}<p>${details[s]}</p></div>`).join('');
  const t = totals(),
    arr = netPath(),
    d = delta(t.net, arr[0]),
    rate = safeRate(d, arr[0]);
  return `<div class="headline kithead"><div class="titleline"><h1>Design system</h1><span class="sample">Alberth Wealth</span></div>
     <div class="tools"><a class="btn" download href="Alberth-Wealth-Components.svg">Download component sheet</a><a class="btn alt" download href="Alberth-Wealth-Design-Tokens.json">Download design tokens</a></div></div>
     <section class="kit">
       <article class="card foundation"><div><div class="eyebrow">01 &nbsp; / &nbsp; Financial typography</div><h2>Balance, then movement</h2>
        <p>Manrope’s tabular digits keep columns aligned. The largest number shows net worth. The signed change and its period sit beside it.</p></div>
        <div class="demobal"><div class="headrow"><b>Net worth</b>${switcher()}</div>
        <div class="totalrow"><strong id="netfigure">${money(t.net)}</strong><div class="diff ${tint(d)}">${signedRate(rate)}<b>${dollar(d)}</b><span>${state.period}</span></div></div>
        <small>${money(t.gross)} in valued assets less ${money(DEBT)} in liabilities</small></div>
       </article>
       <div class="grid two">
         <article class="card"><div class="eyebrow">02 &nbsp; / &nbsp; Data quality</div><h2>Valuation states</h2>${rows}</article>
         <article class="card"><div class="eyebrow">03 &nbsp; / &nbsp; Colour and direction</div><h2>Meaning beyond colour</h2>
           <p>Arrows and signed amounts identify direction. Text labels explain the state of the underlying data. The moon or sun in the header switches the entire palette.</p>
           <div class="examples">${signedRate(18.76)}${signedRate(-7.8)}${signedRate(0)}</div>
           <div class="swatches">${swatches}</div>
         </article>
       </div>
       <article class="card foundation"><div><div class="eyebrow">04 &nbsp; / &nbsp; Responsive layout</div><h2>One holding, two densities</h2>
         <p>On narrow screens the change moves below the value. Select a holding to see its weight, date and source, including competing valuations.</p></div>
         <div class="compactDemo">${state.assets
           .filter((x) => ['equity', 'cash'].includes(x.id))
           .map((a) => {
             const start = historic(a)[0],
               move = delta(a.value, start);
             return `<button data-detail="${a.id}">${itemIcon(a)}<span><b>${shortName[a.id]}</b><small>${esc(a.institution)}</small></span><span><b>${money(a.value)}</b><small class="${tint(move)}">${percentChange(safeRate(move, start))} · ${state.period}</small></span>${badge(a)}</button>`;
           })
           .join('')}</div>
       </article>
       <article class="card"><div class="eyebrow">05 &nbsp; / &nbsp; Holding table</div><h2>Compare without losing the source</h2>
         <p>Select a row for its source. Filters change the visible rows and subtotal. The portfolio balance and weight denominator stay fixed.</p>
         ${ledger()}</article>
       <article class="card state-gallery"><div class="eyebrow">06 &nbsp; / &nbsp; Edge states</div><h2>Design the states portfolios usually skip.</h2><p>Data quality is part of the interface, not a footnote. The same visual language covers loading, empty, stale, missing and disputed records.</p>
         <div class="state-grid">
           <div class="state-card"><span class="state-kicker">LOADING</span><div class="mini-loader"></div><strong>Reading statement</strong><small>Validating rows locally…</small></div>
           <div class="state-card"><span class="state-kicker">EMPTY</span><strong>No statement yet</strong><small>Start with a sample or add a CSV.</small></div>
           <div class="state-card"><span class="state-kicker">STALE</span>${statusMark('Stale')}<strong>Last valued 30 Sep 2026</strong><small>Retained in totals · refresh requested.</small></div>
           <div class="state-card"><span class="state-kicker">CONFLICT</span>${statusMark('Conflict')}<strong>Two sources disagree</strong><small>Show both values and the difference.</small></div>
           <div class="state-card"><span class="state-kicker">MISSING</span>${statusMark('Missing')}<strong>No valuation supplied</strong><small>Excluded from known assets.</small></div>
         </div>
       </article>
     </section>`;
}

function render() {
  applySettings();
  nav();
  const pages = {
    system: guide,
    overview: dashboard,
    assets: assetPage,
    analytics,
    ownership,
    institutions: institution,
    liquidity,
    liabilities,
    statements,
    review,
    reports: report,
    history: () =>
      title('History', 'Wealth history', 'Changes in recorded balances include cash movements.') + chart(),
  };
  $('page').innerHTML = pages[state.page]();
  document.title = 'Alberth Wealth Dashboard · ' + (names[state.page] || 'Design system');
  if (state.page === 'assets') assetResults();
  if (state.page === 'statements') preview();
  wireChart();
  wireRing();
  ledgerRefresh();
}
function dispatch(key) {
  switch (key) {
    case 'method':
      method();
      break;
    case 'filters':
      filtersDialog();
      break;
    case 'removefilters':
      state.which = '';
      state.only = '';
      ledgerRefresh();
      $('filterBtn').focus();
      break;
    case 'applyfilter':
      Object.assign(state, {
        kind: $('filterKey').value,
        which: $('filterItem').value,
        only: $('filterStatus').value,
        by: $('sortKey').value,
        dir: Number($('order').value),
      });
      $('detail').close();
      ledgerRefresh();
      break;
    case 'wipe':
      clearLedger();
      state.by = 'value';
      state.dir = -1;
      $('detail').close();
      ledgerRefresh();
      break;
    case 'filteredexport': {
      const csv = [
        [
          'id',
          'holding',
          'institution',
          'value_usd',
          'weight_pct',
          'change_usd',
          'change_pct',
          'period',
          'as_of',
          'status',
          'valuation_date',
          'source',
        ],
        ...sortedRows().map((r) => [
          r.a.id,
          r.name,
          r.a.institution,
          r.value,
          r.value === null ? '' : safeRate(r.value, totals().gross)?.toFixed(4),
          r.move,
          r.pct?.toFixed(4),
          state.period,
          SNAP,
          r.status,
          r.date,
          r.a.source,
        ]),
      ];
      download(
        'alberth-wealth-' + state.period + '.csv',
        csv.map((row) => row.map((x) => (typeof x === 'number' ? String(x) : csvCell(x))).join(',')).join('\r\n'),
      );
      break;
    }
    case 'reset':
      if (confirm('Restore the fictional snapshot and discard session edits?')) {
        state.generation++;
        state.assets = clone(seed);
        state.pending = [];
        state.activity = [];
        state.notice = '';
        state.group = 'cat';
        state.period = '1Y';
        state.by = 'value';
        state.dir = -1;
        state.query = '';
        state.filter = 'all';
        state.sort = 'value';
        clearLedger();
        navigate('overview');
      }
      break;
    default:
      action(key);
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenus('', true);
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.pop,[data-menu]')) closeMenus();
});
document.addEventListener('click', (e) => {
  try {
    const b = e.target.closest('button');
    if (b?.dataset.menu) {
      toggleMenu(b);
      return;
    }
    if (!e.target.closest('#prefs') || b?.dataset.action) closeMenus();
    if (!b) {
      const r = e.target.closest('[data-row]');
      if (r && !window.getSelection().toString()) detail(r.dataset.row);
      return;
    }
    const d = b.dataset;
    if (d.theme) {
      state.theme = d.theme;
      applySettings();
    } else if (d.mode) {
      state.mode = d.mode;
      navigate(state.page);
      $('preferences').focus();
    } else if (b.id === 'large') {
      state.large = !state.large;
      applySettings();
    } else if (b.id === 'appearance') {
      state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applySettings();
    } else if (b.id === 'close') $('detail').close();
    else if (d.go) navigate(d.go);
    else if (d.period) {
      state.period = d.period;
      render();
      document.querySelector('[data-period="' + state.period + '"]')?.focus({ preventScroll: true });
      $('announce').textContent = state.period + ' change ' + dollar(delta(totals().net, netPath()[0]));
    } else if (d.sort) {
      state.dir = state.by === d.sort ? -state.dir : d.sort === 'name' || d.sort === 'status' ? 1 : -1;
      state.by = d.sort;
      ledgerRefresh();
      document.querySelector('[data-sort="' + state.by + '"]')?.focus({ preventScroll: true });
    } else if (d.detail) detail(d.detail);
    else if (d.owner) {
      state.owner = d.owner;
      render();
    } else if (d.resolve) resolve(d.resolve);
    else if (d.action) dispatch(d.action);
  } catch (err) {
    fatal(err);
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    state.query = e.target.value;
    assetResults();
  }
  if (e.target.id === 'quickSearch') {
    state.find = e.target.value;
    ledgerRefresh();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'filter') {
    state.filter = el.value;
    assetResults();
  } else if (el.id === 'sort') {
    state.sort = el.value;
    assetResults();
  } else if (el.id === 'file') fileRead(el.files[0]);
  else if (el.id === 'byGroup') {
    state.group = el.value;
    document.querySelector('.allocation').outerHTML = allocation();
    wireRing();
    $('byGroup').focus({ preventScroll: true });
  }
});
document.addEventListener('dragover', (e) => {
  if (e.target.closest('#drop')) {
    e.preventDefault();
    $('drop').classList.add('drag');
  }
});
document.addEventListener('dragleave', (e) => {
  if (e.target.closest('#drop')) $('drop')?.classList.remove('drag');
});
document.addEventListener('drop', (e) => {
  if (e.target.closest('#drop')) {
    e.preventDefault();
    $('drop').classList.remove('drag');
    fileRead(e.dataTransfer.files[0]);
  }
});
media.addEventListener?.('change', () => {
  if (state.theme === 'system') applySettings();
});
window.addEventListener('hashchange', () => {
  if (location.hash !== '#content') navigate(location.hash.slice(1), false);
});
try {
  navigate(location.hash.slice(1) || 'overview', false);
} catch (e) {
  fatal(e);
}
