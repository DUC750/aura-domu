// Górne menu po przewinięciu przykleja się i robi niższe. Treść pod nim nie może przy tym podskoczyć:
// na telefonie (pasek niższy o ~54 px) przeglądarka cofała przewinięcie, pasek się odklejał i skakał w pętli.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// model układu: pasek 90 px (przyklejony 36 px) z dolnym marginesem 6 px; pierwszy element sekcji ma górny margines 12 px,
// który łączy się z marginesem paska (wygrywa większy). Strona przewinięta o 30 px: przyklejony pasek jest przesunięty,
// ale odstęp liczy się od jego miejsca w układzie (znacznik .top-sentinel)
function setup({scroll = 30} = {}) {
  const {AuraDomu, run} = loadCard();
  const attrs = new Set(), rootStyle = {};
  const inline = {};
  const top = {style:{
    get marginBottom() { return inline['margin-bottom'] ?? ''; }, set marginBottom(v) { inline['margin-bottom'] = v; },
    set transition(v) { inline.transition = v; }, removeProperty:k => { delete inline[k]; }}};
  const height = () => attrs.has('data-stuck') ? 36 : 90;
  const mb = () => inline['margin-bottom'] != null ? parseFloat(inline['margin-bottom']) : 6;
  const flowTop = 100 - scroll;
  const section = {getBoundingClientRect:() => ({height:500, top:flowTop + height() + Math.max(mb(), 12)})};
  const hidden = {getBoundingClientRect:() => ({height:0, top:0}), nextElementSibling:section};
  top.nextElementSibling = hidden;
  // przyklejony pasek stoi na górze ekranu (przesunięty o przewinięcie), w układzie zaczyna się przy znaczniku
  top.getBoundingClientRect = () => ({top:Math.max(flowTop, 0), bottom:Math.max(flowTop, 0) + height(), height:height()});
  const mark = {getBoundingClientRect:() => ({top:flowTop, height:1})};
  top.__cs = () => ({marginBottom:`${mb()}px`, height:`${height()}px`});
  run('globalThis.getComputedStyle = el => el.__cs()');
  run('globalThis.requestAnimationFrame = () => 0');
  const c = new AuraDomu();
  c.config = {}; c._hass = makeHass({entities:[]}); c.applyLang();
  c.root = {hasAttribute:k => attrs.has(k), toggleAttribute:(k, on) => on ? attrs.add(k) : attrs.delete(k), style:{set overflowAnchor(v) { rootStyle.anchor = v; }, removeProperty(){}}};
  c.$ = sel => sel === '.top' ? top : sel === '.top-sentinel' ? mark : null;
  return {c, attrs, section, rootStyle, inline};
}

test('przyklejenie menu: niższy pasek oddaje różnicę w marginesie, treść pod nim stoi w miejscu', () => {
  const {c, attrs, section, rootStyle, inline} = setup();
  const before = section.getBoundingClientRect().top;
  c.setStuck(true);
  assert.equal(attrs.has('data-stuck'), true);
  assert.equal(section.getBoundingClientRect().top, before);
  assert.equal(inline.transition, undefined, 'animacja wraca po pomiarze');
  // na czas przełączenia bez scroll anchoring (przeglądarka nie poprawia przewinięcia po stanie pośrednim)
  assert.equal(rootStyle.anchor, 'none');
  c.setStuck(false);
  assert.equal(attrs.has('data-stuck'), false);
  assert.equal(section.getBoundingClientRect().top, before);
});

test('przyklejenie menu: odstęp pod paskiem liczony od jego miejsca w układzie, nie od przesuniętego, przyklejonego paska', () => {
  // bez przewinięcia i z przewinięciem wynik ten sam: margines przyklejonego paska = 90 - 36 + 12
  for (const scroll of [0, 30]) {
    const {c, inline} = setup({scroll});
    c.setStuck(true);
    assert.equal(parseFloat(inline['margin-bottom']), 66, `przewinięcie ${scroll}`);
  }
});

test('styl: wysokość menu i jego margines zmieniają się razem; padding bez animacji, na telefonie bez animacji wysokości', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  const sticky = css.match(/\.aura\[data-nav=top\] \.top\{position:sticky;[^}]*\}/)?.[0] || '';
  assert.match(sticky, /transition:min-height \.25s,margin-bottom \.25s,/);
  // padding od razu: przyciski menu zmieniają rozmiar bez animacji, inaczej pasek przy odklejaniu skakał o 4 px
  assert.doesNotMatch(sticky, /padding \./);
  assert.match(css, /@media\(max-width:600px\)\{\.aura\[data-nav=top\] \.top\{transition:background \.25s,box-shadow \.25s\}\}/);
});

test('styl: przyklejone menu nie zmienia rozmiaru zakładek ani ich położenia w poziomie', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  // mniejsze przyciski po przyklejeniu przesuwały całe menu (zgłoszenie: „zmienia się rozmiar elementów w menu”)
  assert.doesNotMatch(css, /\[data-stuck\] \.nav button\{/);
  // margines -14 px równoważy odstęp 14 px, więc zakładki zostają w tym samym miejscu (także na telefonie)
  assert.match(css, /\.aura\[data-nav=top\]\[data-stuck\] \.top\{min-height:54px;margin-left:-14px;margin-right:-14px;padding:4px 14px;/);
  assert.match(css, /\.aura\[data-nav=top\]\[data-stuck\] \.top\{min-height:0;padding:6px 14px\}/);
});

test('sticky menu: what changed while it was stuck is measured as soon as it lets go', async () => {
  const {c, attrs} = setup();
  const fits = [];
  c.fitHome = () => fits.push(attrs.has('data-stuck'));
  c.setStuck(true);
  c.setStuck(false);
  await new Promise(done => setTimeout(done, 400));
  assert.deepEqual(fits, [false], 'one measurement, after the menu is back to its size');
  // stuck again before the menu settled: nothing is measured
  c.setStuck(true); c.setStuck(false); c.setStuck(true);
  await new Promise(done => setTimeout(done, 400));
  assert.equal(fits.length, 1);
});
