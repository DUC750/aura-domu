// Etap 9: samochody elektryczne i ładowarki (opcjonalnie, tylko gdy są w HA)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
const plain = x => JSON.parse(JSON.stringify(x));

const tesla = (extra = []) => makeHass({
  areas:[{id:'garage', name:'Garaż'}],
  devices:[{id:'car', name:'Model Y', manufacturer:'Tesla'}, {id:'phone', name:'iPhone', manufacturer:'Apple'}],
  entities:[
    {id:'device_tracker.model_y_location', state:'home', device:'car', platform:'tesla_fleet'},
    {id:'sensor.model_y_battery_level', name:'Model Y Battery level', state:'64', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car', platform:'tesla_fleet'},
    {id:'sensor.model_y_12v_battery', name:'Model Y 12V battery', state:'98', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car', platform:'tesla_fleet'},
    {id:'sensor.model_y_charger_power', name:'Model Y Charger power', state:'7.2', attrs:{device_class:'power', unit_of_measurement:'kW'}, device:'car', platform:'tesla_fleet'},
    {id:'sensor.model_y_charging', name:'Model Y Charging', state:'charging', attrs:{device_class:'enum'}, device:'car', platform:'tesla_fleet', tkey:'charging_state'},
    {id:'sensor.model_y_battery_range', name:'Model Y Battery range', state:'310', attrs:{device_class:'distance', unit_of_measurement:'km'}, device:'car', platform:'tesla_fleet'},
    {id:'device_tracker.iphone', state:'home', device:'phone', platform:'mobile_app'},
    {id:'sensor.iphone_battery_level', name:'iPhone Battery level', state:'80', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'phone', platform:'mobile_app'},
    ...extra,
  ],
});

test('Tesla: bateria (nie 12 V), moc ładowania, zasięg i stan; telefon nie jest autem', () => {
  const c = cardWith(tesla());
  const list = c.evList();
  assert.equal(list.length, 1);
  assert.equal(list[0].soc, 'sensor.model_y_battery_level');
  const st = c.evState(list[0]);
  assert.deepEqual(plain(st), {name:'Model Y', card:true, charger:false, soc:64, power:7200, range:'310 km', charging:true, plugged:true});
});

test('auto bez czujnika mocy + ładowarka (Easee): osobne kafle, bez zgadywania, że ładowarka ładuje to auto', () => {
  const hass = makeHass({
    devices:[{id:'car', name:'ID.4', manufacturer:'Volkswagen'}, {id:'wb', name:'Easee Home'}],
    entities:[
      {id:'device_tracker.id4', state:'home', device:'car', platform:'volkswagen_we_connect_id'},
      {id:'sensor.id4_battery', name:'ID.4 Battery', state:'40', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car', platform:'volkswagen_we_connect_id'},
      {id:'sensor.easee_power', name:'Easee Power', state:'11000', attrs:{device_class:'power', unit_of_measurement:'W'}, device:'wb', platform:'easee'},
    ],
  });
  const c = cardWith(hass);
  assert.deepEqual(plain(c.evList().map(e=>[e.name, e.power])), [['ID.4', null], ['Easee Home', 'sensor.easee_power']]);
  assert.equal(c.evState(c.evList()[1]).charging, true);
});

test('sama ładowarka bez auta w HA: kafel ładowarki z mocą', () => {
  const hass = makeHass({devices:[{id:'wb', name:'Wallbox Pulsar'}], entities:[{id:'sensor.wallbox_charging_power', name:'Charging power', state:'0', attrs:{device_class:'power', unit_of_measurement:'kW'}, device:'wb', platform:'wallbox'}]});
  const c = cardWith(hass);
  const list = c.evList();
  assert.equal(list.length, 1);
  assert.equal(list[0].charger, true);
  assert.equal(c.evState(list[0]).charging, false);
  assert.equal(c.tabAvailable('energy'), true);
});

test('ręczna lista `energy_page.ev` i wyłączenie `ev: false`', () => {
  const manual = cardWith(tesla(), {energy_page:{ev:[{name:'Moje auto', soc:'sensor.model_y_battery_level'}]}});
  assert.deepEqual(plain(manual.evList()), [{name:'Moje auto', soc:'sensor.model_y_battery_level', power:null, range:null, charging:null, card:false}]);
  const off = cardWith(tesla(), {energy_page:{ev:false}});
  assert.deepEqual(plain(off.evList()), []);
});

test('diagram: gałąź dom → auto, kropki w stronę auta podczas ładowania', () => {
  const c = cardWith(tesla([{id:'sensor.grid', state:'7500', attrs:{device_class:'power', unit_of_measurement:'W'}}]));
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0}]};
  c.invalidate();
  const now = c.energyNow();
  assert.equal(now.ev, 7200);
  const {html, labels} = c.energyDiagram(now);
  assert.match(html, /keyPoints="0;1"[^>]*path="M360 206C405 226 440 240 482 250"/);
  assert.equal(labels['ev-s'], '64% · ładuje');
});

test('bez aut i ładowarek nic się nie zmienia', () => {
  const c = cardWith(makeHass({entities:[{id:'light.a', state:'off'}]}));
  assert.deepEqual(plain(c.evList()), []);
  assert.equal(c.tabAvailable('energy'), false);
});
