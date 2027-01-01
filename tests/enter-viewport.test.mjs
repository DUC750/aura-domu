// Wejście na zakładkę: animują się tylko kafelki widoczne na ekranie (przy wielu światłach słabszy telefon gubił klatki).
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup({cardTop = 0, head = 0} = {}) {
  const {AuraDomu, run} = loadCard();
  run('globalThis.innerHeight = 800');
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({entities:[]});
  c.applyLang();
  const el = (cls, top, height = 72) => {
    const classes = new Set([cls]), props = {};
    return {classes, props, matches: sel => sel.split(',').some(s => classes.has(s.trim().slice(1))),
      classList:{toggle:(k, on) => on ? classes.add(k) : classes.delete(k), remove:k => classes.delete(k)},
      style:{setProperty:(k, v) => { props[k] = v; }},
      getBoundingClientRect:() => ({top, bottom:top + height, width:height ? 300 : 0, height})};
  };
  // baner, nagłówek i 40 kafelków co 80 px: na ekranie 800 px mieści się kilka pierwszych
  const items = [el('room-banner', 60, 200), el('block-head', 280, 30), ...Array.from({length:40}, (_, i) => el('entity', 320 + i * 80))];
  const cls = new Set();
  const section = {classList:{add:k => cls.add(k), remove:(...k) => k.forEach(x => cls.delete(x))}, querySelectorAll:() => items};
  c.$ = sel => sel === '#room' ? section : null;
  c.getBoundingClientRect = () => ({top:cardTop});
  c.headerOffset = () => head;
  c.queue = () => {};
  return {c, items, cls};
}

test('wejście: tylko widoczne kafelki dostają animację, reszta (enter-skip) stoi od razu', () => {
  const {c, items, cls} = setup();
  c.playSectionEnter('room');
  assert.equal(cls.has('enter'), true);
  const tiles = items.slice(2), seen = tiles.filter(t => !t.classes.has('enter-skip'));
  // kafelki od 320 px do 800 px: (800 - 320) / 80 = 6 widocznych
  assert.equal(seen.length, 6);
  assert.ok(tiles.slice(6).every(t => t.classes.has('enter-skip')));
  assert.equal(items[0].classes.has('enter-skip'), false, 'baner na ekranie też wchodzi');
  // kolejność opóźnień liczy tylko widoczne elementy (bez banera), więc ostatni widoczny kafelek nie czeka na niewidoczne
  assert.deepEqual([items[1], ...seen].map(t => t.props['--i']), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(items[0].props['--i'], undefined);
  c.stopSectionEnter();
});

test('wejście: przewinięcie do początku karty (scrollToCard) liczy się przy wyborze widocznych kafelków', () => {
  // karta jest 1000 px nad ekranem, po wejściu navigate() przewinie ją na górę
  const {c, items} = setup({cardTop:-1000});
  for (const t of items) { const r = t.getBoundingClientRect(); t.getBoundingClientRect = () => ({...r, top:r.top - 1000, bottom:r.bottom - 1000}); }
  c.playSectionEnter('room');
  assert.equal(items.slice(2).filter(t => !t.classes.has('enter-skip')).length, 6);
  c.stopSectionEnter();
});

test('styl: wejście kafelków i banera animuje tylko transform i opacity, bez clip-path', () => {
  const css = loadCard().run('AURA_CSS');
  const kf = name => css.match(new RegExp(`@keyframes ${name}\\{[\\s\\S]*?\\}\\s*\\}`))?.[0] || '';
  for (const name of ['emerge', 'dimple', 'pit', 'pit-pop', 'emerge-in']) {
    assert.ok(kf(name), name);
    assert.doesNotMatch(kf(name), /clip-path|box-shadow/, name);
  }
  // sekcja: tylko przezroczystość i ta sama animacja z .enter i bez niego, inaczej po zdjęciu .enter odtwarzała się od nowa (mignięcie)
  assert.match(css, /\.inner\{animation:inner-in [^}]*\}@keyframes inner-in\{from\{opacity:0\}\}/);
  assert.doesNotMatch(css, /\.inner\.enter\{[^}]*animation/);
  // pauza animacji w trybie bezczynności bez selektora *:not(.enter *), który przy każdym wejściu przeliczał style całej sekcji
  assert.doesNotMatch(css, /\*:not\(\.enter \*\)/);
});

test('styl: na zakładkach kółko nie stoi w miejscu, a treść wchodzi razem z końcem wzrostu kafelka', () => {
  const css = loadCard().run('AURA_CSS');
  const popKf = css.match(/@keyframes pit-pop\{[^@]*?\}\}/)?.[0] || '';
  // postój „28%,46%” w starym pit dawał wrażenie zatrzymania na kółku
  assert.doesNotMatch(popKf, /\d+%,\d+%/);
  assert.match(css, /:not\(\.enter-skip\)::before\{[^}]*animation:pit-pop \.65s/);
  assert.match(css, /:not\(\.enter-skip\) > \*\{animation:emerge-in \.35s ease-out backwards;animation-delay:calc\(var\(--d\) \+ 200ms\)\}/);
  // Ustawienia zachowują dawny rytm z kółkiem
  assert.match(css, /:is\(\.settings-fold-body,\.settings-topic\)\.enter \.tile:not\(\.enter-skip\)::before\{top:var\(--cy\);animation-name:pit;animation-duration:\.95s\}/);
});
