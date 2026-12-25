// The 12-hour clock on Home broke into two lines on a phone ("11:49" / "a.m."): only a.m./p.m. is small now
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const clockAt = (language, format, iso = '2026-12-25T09:49:00Z') => {
  const {AuraDomu, run} = loadCard();
  run(`let clockNow = '${iso}'; Date = class extends Date { constructor(...args) { super(...(args.length ? args : [clockNow])); } };`);
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({language});
  c._hass.locale = {language, time_format:format};
  c._hass.config.time_zone = 'UTC';
  c.applyLang();
  c.applyKiosk = () => {};
  // like in a browser: the text is the markup without the tags
  const clock = {html:'', writes:0, get textContent() { return this.html.replace(/<[^>]+>/g,''); }, set textContent(v) { this.html = v; this.writes++; }, set innerHTML(v) { this.html = v; this.writes++; }};
  const date = {textContent:''};
  c.$ = selector => selector === '.clock' ? clock : date;
  c.tick();
  return {c, clock, run};
};

test('12 h: only a.m./p.m. is small, together with its space', () => {
  assert.match(clockAt('en','12').clock.html, /^09:49<small>\sAM<\/small>$/i);
  assert.match(clockAt('ro','12').clock.html, /^09:49<small>\sa\.m\.<\/small>$/);
  assert.match(clockAt('en','12','2026-12-25T21:49:00Z').clock.html, /^09:49<small>\sPM<\/small>$/i);
});

test('24 h: plain text without a small part', () => {
  assert.equal(clockAt('en','24').clock.html, '09:49');
  assert.equal(clockAt('ro','24','2026-12-25T21:49:00Z').clock.html, '21:49');
});

test('the clock is written only when the minute changes', () => {
  const {c, clock, run} = clockAt('en','12');
  c.tick();
  assert.equal(clock.writes, 1);
  run(`clockNow = '2026-12-25T09:50:00Z'`);
  c.tick();
  assert.equal(clock.writes, 2);
  assert.match(clock.html, /^09:50<small>/);
});

test('styles: the clock stays on one line and a.m./p.m. is smaller', () => {
  const css = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(css, /\n\.clock\{white-space:nowrap;/);
  assert.match(css, /\n\.clock small\{font-size:\.36em;/);
});
