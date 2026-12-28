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

test('screensaver: a.m./p.m. is small in every style with a clock, also after an update', () => {
  for (const style of ['clock', 'station', 'horizon', 'oled']) {
    const {c, run} = clockAt('ro','12');
    const time = {innerHTML:''}, box = {style:{}};
    let html = '';
    const el = {hidden:false, dataset:{}, style:{setProperty(){}}, get innerHTML() { return html; }, set innerHTML(v) { html = v; },
      querySelector: sel => !html ? null : sel === '.saver-time' ? time : /^\.saver-(aura|station|hz-top|oled)$/.test(sel) ? box : null};
    c.$ = sel => sel === '.saver' ? el : null;
    c.saverStyle = () => style;
    c.drawSaver();
    const plain = html.replace(/<span class="saver-colon">:<\/span>/,':');
    assert.match(plain, /<time class="saver-time">09:49<small>\sa\.m\.<\/small><\/time>/, style);
    c.drawSaver();
    assert.equal(time.innerHTML, '', `${style}: the same minute is not written again`);
    run(`clockNow = '2026-12-25T09:50:00Z'`);
    c.drawSaver();
    assert.match(time.innerHTML.replace(/<span class="saver-colon">:<\/span>/,':'), /^09:50<small>\sa\.m\.<\/small>$/, style);
  }
});

test('styles: the clock stays on one line and a.m./p.m. is smaller', () => {
  const css = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(css, /\n\.clock\{white-space:nowrap;/);
  assert.match(css, /\n\.saver-time\{display:block;white-space:nowrap;/);
  assert.match(css, /\n\.saver-time small\{font-size:\.36em;/);
  assert.match(css, /\n\.clock small\{font-size:\.36em;/);
});
