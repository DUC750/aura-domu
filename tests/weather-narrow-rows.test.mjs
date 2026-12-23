// Weather tiles on a narrow phone: "Sonnenuntergang | morgen 17:13" must not break letter by letter
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const rule = selector => css.split(/\r?\n/).find(line => line.startsWith(`${selector}{`)) || '';

test('a value that does not fit moves below its label in one piece', () => {
  assert.match(rule('.wx-stats .device-rows div'), /flex-wrap:wrap/);
  assert.match(rule('.wx-stats .device-rows b'), /max-width:100%/);
  assert.match(rule('.wx-stats .device-rows b'), /margin-left:auto/);
});

test('weather tile headers use the full width, they have no arrow to make room for', () => {
  assert.match(rule('.wx-stats .label'), /max-width:100%/);
});
