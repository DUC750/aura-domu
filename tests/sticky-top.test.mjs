// Górne menu po przewinięciu przykleja się i robi niższe. Treść pod nim nie może przy tym podskoczyć:
// na telefonie (pasek niższy o ~54 px) przeglądarka cofała przewinięcie, pasek się odklejał i skakał w pętli.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// prosty model układu: pasek 90 px (przyklejony 36 px), pod nim sekcja z własnym górnym marginesem 12 px,
// który łączy się z dolnym marginesem paska (wygrywa większy)
function setup() {
  const {AuraDomu, run} = loadCard();
  const attrs = new Set(), rootStyle = {};
  const props = {};
  const top = {style:{setProperty:(k, v) => { props[k] = v; }, removeProperty:k => { delete props[k]; }}};
  const mb = () => attrs.has('data-stuck') ? parseFloat(props['--stuck-mb'] ?? '12') : 6;
  const height = () => attrs.has('data-stuck') ? 36 : 90;
  const section = {getBoundingClientRect:() => ({height:500, top:height() + Math.max(mb(), 12)})};
  const hidden = {getBoundingClientRect:() => ({height:0, top:0}), nextElementSibling:section};
  top.nextElementSibling = hidden;
  run('globalThis.getComputedStyle = el => el.__cs()');
  top.__cs = () => ({marginBottom:`${mb()}px`, height:`${height()}px`});
  run('globalThis.requestAnimationFrame = () => 0');
  const c = new AuraDomu();
  c.config = {}; c._hass = makeHass({entities:[]}); c.applyLang();
  c.root = {hasAttribute:k => attrs.has(k), toggleAttribute:(k, on) => on ? attrs.add(k) : attrs.delete(k), style:{set overflowAnchor(v) { rootStyle.anchor = v; }, removeProperty(){}}};
  c.$ = sel => sel === '.top' ? top : null;
  return {c, attrs, section, props, rootStyle};
}

test('przyklejenie menu: niższy pasek oddaje różnicę w marginesie, treść pod nim stoi w miejscu', () => {
  const {c, attrs, section, rootStyle} = setup();
  const before = section.getBoundingClientRect().top;
  c.setStuck(true);
  assert.equal(attrs.has('data-stuck'), true);
  assert.equal(section.getBoundingClientRect().top, before);
  // na czas przełączenia bez scroll anchoring (przeglądarka nie poprawia przewinięcia po stanie pośrednim)
  assert.equal(rootStyle.anchor, 'none');
  c.setStuck(false);
  assert.equal(attrs.has('data-stuck'), false);
  assert.equal(section.getBoundingClientRect().top, before);
});

test('styl: wysokość menu bez animacji, przyklejony pasek używa wyliczonego marginesu', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  const sticky = css.match(/\.aura\[data-nav=top\] \.top\{position:sticky;[^}]*\}/)?.[0] || '';
  assert.doesNotMatch(sticky, /min-height \.|padding \./);
  assert.match(css, /\.aura\[data-nav=top\]\[data-stuck\] \.top\{margin-bottom:var\(--stuck-mb,12px\)\}/);
});
