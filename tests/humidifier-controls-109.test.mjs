// #109: nawilżacz w pokoju ma przycisk włącz/wyłącz, a „Więcej” otwiera okno szczegółów HA (wilgotność, tryb, poziom)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (entities) => {
  const hass = makeHass({areas:[{id:'bed',name:'Bedroom'}],entities});
  const calls = [];
  hass.callService = async (...a) => { calls.push(a); };
  const c = cardWith(hass,{});
  const html = {};
  c.setHTML = (k,v) => { html[k] = v; };
  c.ui.area = 'bed'; c.navigate = () => {};
  c.renderRoom(c.getModel().rooms);
  return {c, body:html['#room-body'] || '', calls};
};

test('humidifier tile has a power button that calls humidifier.turn_off', async () => {
  const {c, body, calls} = setup([{id:'humidifier.xiaomi',name:'Humidifier',state:'on',area:'bed',attrs:{humidity:45,available_modes:['auto','sleep']}}]);
  assert.match(body, /data-act="toggle" data-id="humidifier\.xiaomi" aria-pressed="true"/);
  await c.toggle('humidifier.xiaomi');
  assert.equal(JSON.stringify(calls[0]), JSON.stringify(['humidifier','turn_off',{entity_id:'humidifier.xiaomi'}]));
});

test('device tiles with an entity offer More (HA details) as fallback', () => {
  const {body} = setup([{id:'humidifier.xiaomi',name:'Humidifier',state:'off',area:'bed'},{id:'fan.purifier_core',name:'Air purifier',state:'off',area:'bed'}]);
  assert.match(body, /data-act="details" data-ha="1" data-id="humidifier\.xiaomi"/, '"More" opens HA more-info directly (speed, presets)');
  assert.match(body, /data-act="details" data-ha="1" data-id="fan\.purifier_core"/, '"More" opens HA more-info directly (speed, presets)');
  assert.match(body, /Więcej/);
});

test('unavailable humidifier: power button disabled, no service call', async () => {
  const {c, body, calls} = setup([{id:'humidifier.xiaomi',name:'Humidifier',state:'unavailable',area:'bed'}]);
  assert.match(body, /data-act="toggle" data-id="humidifier\.xiaomi" aria-pressed="false" disabled/);
  await c.toggle('humidifier.xiaomi');
  assert.equal(calls.length, 0);
});
