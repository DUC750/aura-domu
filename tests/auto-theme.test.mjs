// Automatyczny motyw: jasny od wschodu słońca (sun.sun above_horizon), ciemny po zachodzie (below_horizon)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const withSun = (state, mode = 'auto', storage) => {
  const entities = state == null ? [] : [{id:'sun.sun', name:'Sun', state}];
  const c = cardWith(makeHass({entities}), {}, storage ? {storage} : undefined);
  c.themeMode = mode;
  return c;
};

test('automatyczny motyw podąża za sun.sun: dzień = jasny, noc = ciemny', () => {
  assert.equal(withSun('above_horizon', 'auto').resolveTheme(), 'light');
  assert.equal(withSun('below_horizon', 'auto').resolveTheme(), 'dark');
});

test('zmiana sun.sun (wschód / zachód) aktualizuje motyw na żywo', () => {
  const hass = makeHass({entities:[{id:'sun.sun', name:'Sun', state:'above_horizon'}]});
  const c = cardWith(hass, {});
  c.themeMode = 'auto';
  assert.equal(c.resolveTheme(), 'light');
  c.hass = {...hass, states:{...hass.states, 'sun.sun':{...hass.states['sun.sun'], state:'below_horizon'}}};
  assert.equal(c.resolveTheme(), 'dark');
  c.hass = {...hass, states:{...hass.states, 'sun.sun':{...hass.states['sun.sun'], state:'above_horizon'}}};
  assert.equal(c.resolveTheme(), 'light');
});

test('bez sun.sun albo gdy jest niedostępna: bezpieczny zapas wg pory dnia (7–19)', () => {
  for (const state of [null, 'unavailable']) {
    const c = withSun(state, 'auto');
    c.hour = () => 12;
    assert.equal(c.resolveTheme(), 'light');
    c.hour = () => 21;
    assert.equal(c.resolveTheme(), 'dark');
    c.hour = () => 5;
    assert.equal(c.resolveTheme(), 'dark');
  }
});

test('ręczny wybór jasnego lub ciemnego motywu ma pierwszeństwo przed słońcem', () => {
  assert.equal(withSun('below_horizon', 'light').resolveTheme(), 'light');
  assert.equal(withSun('above_horizon', 'dark').resolveTheme(), 'dark');
});

test('Ustawienia pokazują przycisk Automatyczny (bez „Jak w systemie”) i opis wschodu/zachodu', () => {
  const c = withSun('above_horizon', 'auto');
  let html = '';
  c.setHTML = (_, v) => { html += v; };
  c.renderSettings([], []);
  assert.match(html, /data-act="theme-mode" data-mode="auto" aria-pressed="true"[^>]*>.*Automatyczny/);
  assert.match(html, /Automatyczny motyw: jasny od wschodu słońca, ciemny po zachodzie\./);
  assert.doesNotMatch(html, /Jak w systemie/);
});

test('odświeżenie w trybie auto pamięta ostatni motyw przed wczytaniem sun.sun (bez białego błyśnięcia)', () => {
  const storage = new Map();
  const c1 = withSun('below_horizon', 'auto', storage);
  assert.equal(c1.resolveTheme(), 'dark');
  assert.equal(storage.get('aura-domu:theme-resolved'), 'dark');

  // Nowa instancja przed przyjściem sun.sun (nawet o godzinie dziennej 12:00) startuje od razu w dark
  const c2 = withSun(null, 'auto', storage);
  c2.hour = () => 12;
  assert.equal(c2.resolveTheme(), 'dark');
});
