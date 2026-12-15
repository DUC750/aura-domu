// #240: chipy dodane w edycji kafelka na własnej zakładce pokazują się pod wartością kafelka
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hass = () => makeHass({entities:[
  {id:'sensor.battery_soc', name:'Battery SOC', state:'64', attrs:{unit_of_measurement:'%', device_class:'battery'}},
  {id:'sensor.soc_reserve', name:'SOC reserve', state:'20', attrs:{unit_of_measurement:'%'}},
  {id:'sensor.soc_target', name:'SOC target', state:'90', attrs:{unit_of_measurement:'%'}},
  {id:'sensor.battery_power', name:'Battery power', state:'1250', attrs:{unit_of_measurement:'W', device_class:'power'}},
  {id:'sensor.offline', name:'Offline', state:'unavailable'},
  {id:'switch.pump', name:'Pond pump', state:'off'},
  {id:'light.garden', name:'Garden light', state:'on'},
]});
function card() {
  const c = cardWith(hass(), {});
  c.queue = () => {}; c.render = () => {}; c.toast = () => {};
  return c;
}
function body(c, key) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderOwnTab(key);
  return html[`#${key}-body`];
}
const tile = (html, name) => html.match(/<article class="entity[^]*?<\/article>/g).find(t => t.includes(name));

test('#240: chips on a sensor tile of an own tab show under the value', () => {
  const c = card();
  c.setPrefs(q => {
    q.own.own1 = {name:'Smart EMS', icon:'bolt', tiles:{add:['sensor.battery_soc']}};
    q.entities['sensor.battery_soc'] = {chips:[{e:'sensor.soc_reserve'}, {e:'sensor.soc_target'}, {e:'sensor.battery_power'}]};
  });
  const t = tile(body(c, 'own1'), 'Battery SOC');
  assert.match(t, /class="chips tile-chips"/);
  assert.equal((t.match(/state-chip/g) || []).length, 3);
  assert.match(t, /20 ?%/);
  assert.match(t, /90 ?%/);
});

test('#240: a chip without a reading is left out, tiles without chips stay unchanged', () => {
  const c = card();
  c.setPrefs(q => {
    q.own.own1 = {name:'Smart EMS', icon:'bolt', tiles:{add:['sensor.battery_soc', 'switch.pump']}};
    q.entities['sensor.battery_soc'] = {chips:[{e:'sensor.soc_reserve'}, {e:'sensor.offline'}]};
  });
  const html = body(c, 'own1');
  assert.equal((tile(html, 'Battery SOC').match(/state-chip/g) || []).length, 1);
  assert.doesNotMatch(tile(html, 'Pond pump'), /tile-chips/);
});

test('#240: chips also show on switch and light tiles of an own tab', () => {
  const c = card();
  c.setPrefs(q => {
    q.own.own1 = {name:'Garden', icon:'tree', tiles:{add:['switch.pump', 'light.garden']}};
    q.entities['switch.pump'] = {chips:[{e:'sensor.battery_power'}]};
    q.entities['light.garden'] = {chips:[{e:'sensor.soc_target'}]};
  });
  const html = body(c, 'own1');
  assert.match(tile(html, 'Pond pump'), /state-chip/);
  assert.match(tile(html, 'Garden light'), /state-chip/);
});
