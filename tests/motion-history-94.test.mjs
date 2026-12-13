// #94: „Ostatni ruch” z historii HA (po restarcie HA last_changed to chwila powrotu) i stuknięcie czujnika ruchu otwiera kamerę z tego miejsca
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ago = min => Date.now() - min * 6e4;
const iso = t => new Date(t).toISOString();
const tick = () => new Promise(r => setTimeout(r, 0));

const setup = (history, extra = {}) => {
  const hass = makeHass({
    areas:[{id:'hall', name:'Hol'}, {id:'yard', name:'Podwórko'}],
    devices:[{id:'d_cam', area:'yard', name:'Kamera podwórko'}],
    entities:[
      {id:'binary_sensor.hall_motion', name:'Ruch hol', state:'off', attrs:{device_class:'motion'}, area:'hall'},
      {id:'binary_sensor.yard_motion', name:'Ruch podwórko', state:'off', attrs:{device_class:'motion'}, device:'d_cam', area:'yard'},
      {id:'camera.yard', name:'Podwórko', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.yard?token=1'}, device:'d_cam', area:'yard'},
      {id:'camera.hall', name:'Hol', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.hall?token=1'}, area:'hall'},
      ...(extra.entities || []),
    ],
  });
  const restart = extra.restart ?? ago(10);
  for (const id of ['binary_sensor.hall_motion', 'binary_sensor.yard_motion']) hass.states[id].last_changed = iso(restart);
  const calls = [];
  hass.callWS = async msg => { calls.push(msg); return history; };
  const c = cardWith(hass, {security_page:{motion:['binary_sensor.hall_motion', 'binary_sensor.yard_motion'], cameras:extra.cameras || [{entity:'camera.yard'}, {entity:'camera.hall'}]}});
  c.queue = () => {};
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  const render = () => { c.renderSecurity(); return Object.values(html).join(''); };
  return {c, hass, calls, render, restart};
};
const tileOf = (all, id) => all.match(new RegExp(`<button class="entity-main"[^>]*title="${id.replace('.', '\\.')}"[\\s\\S]*?</button>`))?.[0] || '';

test('#94: po restarcie HA „Ostatni ruch” to koniec ostatniego „on” z historii, nie chwila powrotu HA', async () => {
  const onAt = ago(120), offAt = ago(110), downAt = ago(12), restart = ago(10);
  const s = t => t / 1000;
  const {c, calls, render} = setup({
    'binary_sensor.hall_motion':[{s:'off', lc:s(ago(300)), lu:s(ago(300))}, {s:'on', lu:s(onAt)}, {s:'off', lu:s(offAt)}, {s:'unavailable', lu:s(downAt)}, {s:'off', lu:s(restart)}],
    'binary_sensor.yard_motion':[{s:'off', lc:s(ago(9000)), lu:s(ago(9000))}],
  }, {restart});
  let all = render();
  // podczas wczytywania historii nie pokazujemy błędnej godziny restartu
  assert.doesNotMatch(tileOf(all, 'binary_sensor.hall_motion'), /Ostatni ruch/);
  await tick();
  all = render();
  assert.match(tileOf(all, 'binary_sensor.hall_motion'), new RegExp(`Ostatni ruch ${c.when(offAt)}`));
  assert.doesNotMatch(tileOf(all, 'binary_sensor.hall_motion'), new RegExp(`Ostatni ruch ${c.when(restart)}<`));
  // brak ruchu w ostatnich 7 dniach: zwykły stan zamiast godziny restartu
  assert.doesNotMatch(tileOf(all, 'binary_sensor.yard_motion'), /Ostatni ruch/);
  // jedno zapytanie dla wszystkich czujników ruchu, bez ponawiania przy każdym odświeżeniu
  render(); render();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, 'history/history_during_period');
  assert.deepEqual([...calls[0].entity_ids].sort(), ['binary_sensor.hall_motion', 'binary_sensor.yard_motion']);
  assert.equal(calls[0].minimal_response, true);
  assert.equal(calls[0].no_attributes, true);
});

test('#94: nowa zmiana stanu po wczytaniu historii pokazuje się od razu, a historia odświeża się najwyżej raz na minutę', async () => {
  const {c, hass, calls, render} = setup({'binary_sensor.hall_motion':[{s:'on', lc:ago(60) / 1000, lu:ago(60) / 1000}, {s:'off', lu:ago(50) / 1000}]});
  render(); await tick(); render();
  const now = Date.now();
  hass.states['binary_sensor.hall_motion'] = {...hass.states['binary_sensor.hall_motion'], last_changed:iso(now)};
  c.hass = {...hass};
  assert.match(tileOf(render(), 'binary_sensor.hall_motion'), new RegExp(`Ostatni ruch ${c.when(now)}`));
  assert.equal(calls.length, 1);
  c.motionHist.at -= 61e3;
  render(); await tick();
  assert.equal(calls.length, 2);
});

test('#94: historia niedostępna — zostaje last_changed', async () => {
  const {c, hass, render, restart} = setup(null);
  hass.callWS = async () => { throw new Error('denied'); };
  render(); await tick();
  assert.match(tileOf(render(), 'binary_sensor.hall_motion'), new RegExp(`Ostatni ruch ${c.when(restart)}`));
});

test('#94: stuknięcie czujnika ruchu otwiera kamerę z tego samego urządzenia albo jedyną kamerę w obszarze', () => {
  const {render} = setup({});
  const all = render();
  assert.match(tileOf(all, 'binary_sensor.yard_motion'), /data-act="details" data-id="camera\.yard"/);
  assert.match(tileOf(all, 'binary_sensor.hall_motion'), /data-act="details" data-id="camera\.hall"/);
});

test('#94: kamera z YAML (motion) wygrywa; dwie kamery w obszarze bez wspólnego urządzenia zostawiają okno czujnika', () => {
  let all = setup({}, {cameras:[{entity:'camera.yard', motion:'binary_sensor.hall_motion'}, {entity:'camera.hall'}]}).render();
  assert.match(tileOf(all, 'binary_sensor.hall_motion'), /data-id="camera\.yard"/);
  all = setup({}, {entities:[{id:'camera.hall2', name:'Hol 2', state:'idle', attrs:{}, area:'hall'}], cameras:[{entity:'camera.hall'}, {entity:'camera.hall2'}]}).render();
  assert.match(tileOf(all, 'binary_sensor.hall_motion'), /data-id="binary_sensor\.hall_motion"/);
  // kamera niedostępna: zostaje okno czujnika
  const s = setup({});
  s.hass.states['camera.yard'] = {...s.hass.states['camera.yard'], state:'unavailable'};
  s.c.hass = {...s.hass};
  assert.match(tileOf(s.render(), 'binary_sensor.yard_motion'), /data-id="binary_sensor\.yard_motion"/);
});
