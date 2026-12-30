import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// The Settings search also knows other names of a setting ("dark mode"), in every language.
const languages = ['pl', 'en', ...fs.readdirSync(new URL('../i18n/', import.meta.url)).filter(f => /^[a-z]{2}\.json$/.test(f)).map(f => f.slice(0, 2))];
const unescape = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'"})[k]);
const classes = () => {
  const set = new Set();
  return {toggle: (k, v) => v ? set.add(k) : set.delete(k), contains: k => set.has(k)};
};
const node = (html, words = '') => {
  const textContent = unescape(html.replace(/<[^>]*>/g, ' '));
  return {textContent, words, classList: classes(), querySelector: () => null, querySelectorAll: () => [],
    getAttribute: k => k === 'data-words' ? words : null,
    // the search reads a copy and removes parts of it first
    cloneNode() {
      const labels = selector => selector.includes('.saved-where') ? [...html.matchAll(/<small class="saved-where">[^<]*<\/small>/g)] : [];
      return {...this, querySelectorAll(selector) { return labels(selector).map(([label]) => ({remove: () => { this.textContent = unescape(html.replace(label, '').replace(/<[^>]*>/g, ' ')); }})); }};
    }};
};
const setup = (language, labels = true) => {
  const hass = makeHass({
    language,
    areas: [{id: 'salon', name: 'Salon'}],
    entities: [{id: 'light.salon', name: 'Lampa', area: 'salon', state: 'off'}, {id: 'sensor.grid', name: 'Grid', state: '500', attrs: {unit_of_measurement: 'W', device_class: 'power'}}],
  });
  const c = cardWith(hass, {rooms: [{id: 'salon', name: 'Salon', lights: ['light.salon']}]});
  c.queue = () => {};
  c.ensureStore().status = 'synced';
  if (!labels) c.savedWhere = () => '';
  let html = '';
  c.setHTML = (sel, v) => { if (sel === '#settings-body') html = v; };
  const m = c.getModel();
  c.renderSettings(m.rooms, m.rows);
  const sections = [...html.matchAll(/<section data-settings-section="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map(([, key, body]) => {
    const tiles = [...body.matchAll(/<article class="tile[^>]*>[\s\S]*?<\/article>/g)].map(([tile]) => node(tile, unescape(tile.match(/^<article[^>]* data-words="([^"]*)"/)?.[1] || '')));
    const head = node(body.match(/<h2[\s\S]*?<\/h2>/)[0]);
    return {dataset: {settingsSection: key}, classList: classes(), tiles, querySelector: sel => sel === '.settings-sec-head' ? head : null, querySelectorAll: () => tiles};
  });
  const empty = {hidden: true}, layout = {classList: classes(), querySelectorAll: () => sections};
  c.$ = sel => sel === '#settings-body' ? {querySelector: () => layout} : sel === '.set-empty' ? empty : null;
  c.updateSettingsFoldButton = c.renderSetupDiagnostics = () => {};
  const tiles = sections.flatMap(s => s.tiles);
  const find = query => { c.setQuery = query; c.applySettingsSearch(); return tiles.filter(t => !t.classList.contains('search-miss')); };
  return {tiles, find, empty};
};

test('Settings search: every extra word finds its tile, in every language', () => {
  assert.equal(languages.length, 19);
  for (const language of languages) {
    const {tiles, find} = setup(language), named = tiles.filter(t => t.words);
    assert.equal(named.length, 10, language);
    for (const tile of named) for (const word of tile.words.split(', ')) assert.ok(find(word).includes(tile), `${language}: ${word}`);
  }
});

test('Settings search: the words are translated, not English words in every language', () => {
  const en = setup('en').tiles.filter(t => t.words).map(t => t.words);
  for (const language of languages.filter(l => l !== 'en')) setup(language).tiles.filter(t => t.words).forEach((t, i) => assert.notEqual(t.words, en[i], language));
});

test('Settings search: "dark mode" and "text size" open one tile, capitals and accents do not matter', () => {
  const screen = {en: ['Dark mode', 'text size', 'kiosk'], de: ['Dunkelmodus', 'schriftgrösse', 'Textgröße'], fr: ['mode SOMBRE', 'taille de police'], pl: ['tryb ciemny'], es: ['tamano del texto']};
  for (const [language, queries] of Object.entries(screen)) for (const query of queries) {
    const {find, empty} = setup(language), found = find(query);
    assert.equal(found.length, 1, `${language}: ${query}`);
    assert.equal(empty.hidden, true);
  }
});

test('Settings search: the words stay invisible and an unknown word still finds nothing', () => {
  const {tiles, find, empty} = setup('en');
  assert.ok(tiles.every(t => !/night mode|landing page|rubbish/.test(t.textContent)));
  assert.equal(find('zzzz').length, 0);
  assert.equal(empty.hidden, false);
});

test('Settings search: the label with the place of saving does not change what is found', () => {
  for (const [language, query, label] of [['en', 'device', 'This device'], ['en', 'my account', 'My account'], ['de', 'Mein Konto', 'Mein Konto'], ['de', 'dieses Gerät', 'Dieses Gerät']]) {
    const withLabels = setup(language), without = setup(language, false);
    const found = ({tiles, find}) => { const hits = find(query); return tiles.map((t, i) => hits.includes(t) ? i : -1).filter(i => i >= 0); };
    assert.ok(withLabels.tiles.filter(t => t.textContent.includes(label)).length > 3, `${language}: ${label}`);
    assert.deepEqual(found(withLabels), found(without), `${language}: ${query}`);
  }
});
