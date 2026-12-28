// Live flame and warmth in the heating picture: only while it heats, the picture itself stays the same
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
function warm(action, system, state = 'heat') {
  const t = {id:'climate.living', state, attrs:{hvac_modes:['off','heat'], hvac_action:action, current_temperature:20, temperature:22}};
  const c = cardWith(makeHass({entities:[t]}), {heating_page:{source:t.id, ...(system ? {system} : {}), rooms:[{name:'Living', climate:t.id}]}});
  const sec = {dataset:{warm:'boiler'}};
  c.$ = sel => sel === '#heating' ? sec : null;
  c.setHTML = () => {}; c.renderPageScene = () => {}; c.queue = () => {};
  c.renderHeating();
  return sec.dataset.warm;
}

test('the picture moves only while something heats; without a boiler just the radiator', () => {
  assert.equal(warm('heating', 'boiler'), 'boiler');
  assert.equal(warm('idle', 'boiler'), undefined);
  assert.equal(warm('heating', 'boiler', 'unavailable'), undefined);
  assert.equal(warm('heating', 'rooms'), 'rooms');
  assert.equal(warm('idle', 'rooms'), undefined);
  assert.match(src, /\[data-warm=boiler\] \.hl-flame\{animation/);
});

test('moving parts are cut from the same picture, light and dark, only in the Heating header, with unique ids', () => {
  const {run} = loadCard();
  const html = run("pageScene('heating')");
  assert.equal((html.match(/class="wx-scene illustration heat-live/g) || []).length, 2);
  assert.equal((html.match(/class="hl-warm"/g) || []).length, 10);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.doesNotMatch(run("pageScene('climate')"), /heat-live/);
});

test('resting or switched-off animations show the plain picture', () => {
  assert.match(src, /\.heat-live\{display:none/);
  for (const rule of src.match(/^\.aura.*\[data-warm\].*$/gm)) for (const part of rule.split(/,(?=\.aura)/)) assert.match(part, /\[data-still\],\[data-anim-off\]/);
});
