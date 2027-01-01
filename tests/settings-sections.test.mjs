import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';


const setup = ({language = 'pl', heating = true} = {}) => {
  const hass = makeHass({
    language,
    areas:[{id:'salon', name:'Salon'}],
    entities:[
      {id:'light.salon', name:'Lampa', area:'salon', state:'off'},
      {id:'calendar.dom', name:'Dom', state:'off'},
      {id:'climate.salon', name:'Termostat', area:'salon', state:'heat', attrs:{current_temperature:21, temperature:22}},
      {id:'sensor.boiler', name:'Kocioł', state:'heating'},
    ],
  });
  const cfg = {
    rooms:[{id:'salon', name:'Salon', lights:['light.salon']}],
    ...(heating ? {heating_page:{source:'climate.salon', status:'sensor.boiler'}} : {}),
  };
  const c = cardWith(hass, cfg);
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  const m = c.getModel();
  c.renderSettings(m.rooms, m.rows);
  return {c, out: html['#settings-body']};
};

const secSplit = out => {
  const matches = [...out.matchAll(/<section data-settings-section="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
  return Object.fromEntries(matches.map(([, k, body]) => [k, body]));
};

test('Ustawienia: 7 sekcji w ustalonej kolejności (bez rzędu skrótów) oraz właściwe kafelki w każdej sekcji', () => {
  const {out} = setup();
  assert.doesNotMatch(out, /settings-jump|settings-links/, 'zwinięte nagłówki sekcji zastępują rząd skrótów');

  const secs = secSplit(out);
  assert.deepEqual(Object.keys(secs), ['appearance', 'home', 'energy', 'heating', 'devices', 'diagnostics', 'advanced']);
  assert.match(secs.appearance, /settings-language[\s\S]*lang-pick/);
  assert.match(secs.appearance, />Menu i wygląd<\/h2>[\s\S]*Zakładki w menu[\s\S]*Ten ekran[\s\S]*Kalendarz/);
  assert.match(secs.home, />Dom<\/h2>[\s\S]*Karty na Domu[\s\S]*Pokoje i piętra[\s\S]*Dom i domownicy[\s\S]*Komunikaty na Domu[\s\S]*Rodzaj domu/);
  assert.match(secs.energy, />Energia<\/h2>[\s\S]*Czujniki energii[\s\S]*Cena prądu/);
  assert.match(secs.heating, />Ogrzewanie<\/h2>[\s\S]*Kafelki w zakładce Ogrzewanie[\s\S]*Temperatura domu/);
  assert.match(secs.devices, />Urządzenia<\/h2>[\s\S]*Urządzenia w Aura[\s\S]*Sport/);
  assert.match(secs.advanced, />Zaawansowane<\/h2>[\s\S]*Ustawienia Aura domu[\s\S]*Gotowa konfiguracja[\s\S]*settings-bottom[\s\S]*Pulpit[\s\S]*Home Assistant/);
});

test('Ustawienia po angielsku: przetłumaczone nagłówki sekcji', () => {
  const {out} = setup({language:'en'});
  const secs = secSplit(out);
  assert.match(secs.appearance, />Menu and appearance<\/h2>/);
  assert.match(secs.home, />Home<\/h2>/);
  assert.match(secs.energy, />Energy<\/h2>/);
  assert.match(secs.heating, />Heating<\/h2>/);
  assert.match(secs.devices, />Devices<\/h2>/);
  assert.match(secs.advanced, />Advanced<\/h2>/);
});

test('wyszukiwarka w Ustawieniach ukrywa puste sekcje i znajduje sekcję po nagłówku', () => {
  const cls = () => {
    const set = new Set();
    return {
      toggle(k, v) { if (v) set.add(k); else set.delete(k); },
      contains: k => set.has(k),
    };
  };
  const node = (text, label = text) => ({
    textContent: text,
    classList: cls(),
    cloneNode() { return {textContent: text, querySelectorAll: () => []}; },
    querySelectorAll: () => [],
    querySelector: () => ({textContent: label, cloneNode() { return {textContent: label, querySelectorAll: () => []}; }, querySelectorAll: () => []}),
  });
  const makeSec = (key, title, tiles) => {
    const head = node(title);
    const sec = {
      dataset: {settingsSection: key},
      classList: cls(),
      querySelector: sel => sel === '.settings-sec-head' ? head : null,
      querySelectorAll: sel => sel === 'article.tile' ? tiles : [],
    };
    return sec;
  };

  const secs = [
    makeSec('appearance', 'Menu i wygląd', [node('Ten ekran Motyw Język'), node('Zakładki w menu')]),
    makeSec('home', 'Dom', [node('Karty na Domu'), node('Dom i domownicy Kosze')]),
    makeSec('energy', 'Energia', [node('Czujniki energii Cena prądu Waluta')]),
    makeSec('heating', 'Ogrzewanie', [node('Kafelki w zakładce Ogrzewanie'), node('Temperatura domu')]),
    makeSec('devices', 'Urządzenia', [node('Urządzenia w Aura'), node('Sport')]),
    makeSec('advanced', 'Zaawansowane', [node('Ustawienia Aura domu Kopia'), node('Gotowa konfiguracja'), node('Pulpit'), node('Home Assistant')]),
  ];
  const empty = {hidden: true};
  const layout = {
    classList: cls(),
    querySelectorAll: sel => sel === '[data-settings-section]' ? secs : [],
  };
  const body = {querySelector: sel => sel === '.settings-layout' ? layout : null};
  const {c} = setup();
  c.$ = sel => sel === '#settings-body' ? body : sel === '.set-empty' ? empty : null;

  c.setQuery = 'waluta';
  c.applySettingsSearch();
  assert.equal(layout.classList.contains('searching'), true);
  assert.deepEqual(secs.filter(s => !s.classList.contains('search-miss')).map(s => s.dataset.settingsSection), ['energy']);
  assert.equal(empty.hidden, true);

  c.setQuery = 'zaawansowane';
  c.applySettingsSearch();
  assert.deepEqual(secs.filter(s => !s.classList.contains('search-miss')).map(s => s.dataset.settingsSection), ['advanced']);
  assert.equal(secs[5].querySelectorAll('article.tile').every(t => !t.classList.contains('search-miss')), true);

  c.setQuery = 'nieistniejace';
  c.applySettingsSearch();
  assert.deepEqual(secs.filter(s => !s.classList.contains('search-miss')).map(s => s.dataset.settingsSection), []);
  assert.equal(empty.hidden, false);

  c.setQuery = '';
  c.applySettingsSearch();
  assert.equal(layout.classList.contains('searching'), false);
  assert.equal(secs.every(s => !s.classList.contains('search-miss')), true);
  assert.equal(empty.hidden, true);
});
