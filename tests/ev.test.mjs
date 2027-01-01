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

test('the 12 V battery called a service battery is never the charge of the car (Peugeot)', () => {
  for (const [low, main] of [['service_batterij','batterij'],['service_battery','battery'],['batteria_12_volt','batteria'],['starterbatterie','batterie']]) {
    const bat = (o, state) => ({id:`sensor.e208_${o}`, name:o, state, attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car', platform:'stellantis_vehicles'});
    const hass = makeHass({devices:[{id:'car', name:'e-208', manufacturer:'Peugeot'}], entities:[{id:'device_tracker.e208', state:'home', device:'car', platform:'stellantis_vehicles'},{id:'sensor.e208_mileage', name:'Mileage', state:'50452', attrs:{device_class:'distance', unit_of_measurement:'km'}, device:'car', platform:'stellantis_vehicles'}, bat(low,'83'), bat(main,'41')]});
    assert.deepEqual(plain(cardWith(hass).evList().map(e=>e.soc)), [`sensor.e208_${main}`], low);
  }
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

const power = (id, state, unit = 'W', device = 'car', platform = 'mercedes_me') =>
  ({id:'sensor.' + id, state:String(state), attrs:{device_class:'power', unit_of_measurement:unit}, device, platform});
function fleet(extra, ev, energy = {}) {
  const vehicles = [['first','skoda'],['car','mercedes_me']];
  const hass = makeHass({
    devices:[{id:'first', manufacturer:'Skoda'}, {id:'car'}, {id:'wb'}, {id:'wb2'}],
    entities:[
      {id:'sensor.home', state:'800', attrs:{device_class:'power', unit_of_measurement:'W'}},
      ...vehicles.flatMap(([device,platform])=>[
        {id:'device_tracker.' + device, state:device === 'first' ? 'not_home' : 'home', device, platform},
        {id:'sensor.' + device + '_battery', state:'40', attrs:{device_class:'battery', unit_of_measurement:'%'}, device, platform},
      ]),
      {id:'sensor.first_charging_state', state:'disconnected', device:'first', platform:'skoda'},
      ...extra,
    ],
  });
  return cardWith(hass, {energy_page:{home_power:'sensor.home', ev, ...energy}});
}

const stopped = {id:'sensor.car_charging_state', state:'stopped', device:'car', platform:'mercedes_me'};
test('two idle cars: unrelated motor power must not become home charging power', () => {
  const c = fleet([stopped, power('motor_power', 85, 'kW')]);
  assert.equal(c.evList().length, 2);
  assert.ok(c.evList().every(e=>c.evInfo(e).charging === false));
  assert.equal(c.energyNow().ev, undefined);
});

test('stale charging power conflicts with idle or unplugged status, measured zero survives', () => {
  for (const status of [stopped, {id:'binary_sensor.cable', state:'off', device:'car', attrs:{device_class:'plug'}}]) {
    const c = fleet([status, power('car_charging_power', 11, 'kW')]);
    assert.equal(c.energyNow().ev, null);
    assert.equal(c.energyDiagram(c.energyNow()).labels.ev, '—');
    assert.equal(fleet([status, power('car_charging_power', 0)]).energyNow().ev, 0);
  }
});

test('away charging stays on the car card, only domestic readings contribute', () => {
  const readings = [power('first_charging_power', 50, 'kW','first','skoda'), power('car_charging_power', 3200)];
  const away = {soc:'sensor.first_battery', location:'device_tracker.first', power:'sensor.first_charging_power'};
  const c = fleet(readings, [away]);
  assert.equal(c.evInfo(c.evList()[0]).st.power, 50000);
  assert.equal(c.energyNow().ev, null);
  const both = fleet(readings, [away, {power:'sensor.car_charging_power'}]);
  assert.equal(both.energyNow().ev, 3200);
  assert.doesNotMatch(both.energyDiagram(both.energyNow()).labels['ev-s'], /40%/);
  assert.equal(fleet(readings).energyNow().ev, 3200);
});

test('ignore limits, ambiguous power sensors and house meters on charger platforms', () => {
  for (const rows of [[power('max_charging_power', 22000)], [power('ac_charging_power', 1), power('dc_charging_power', 2)],
    [power('house_battery_power', 9000, 'W','wb','myenergi')]]) {
    assert.equal(fleet(rows).energyNow().ev, undefined);
  }
  const wb = (id,v)=>power(id,v,'kW','wb','wallbox');
  assert.equal(fleet([wb('grid_power', 9), wb('wb_charging_power', 3.5)]).energyNow().ev, 3500);
});

test('manual readings count once, removed, blank and invalid readings stay unknown', () => {
  const source = {power:'sensor.meter'};
  const readings = [power('meter', 3.7, 'kW')];
  assert.equal(fleet(readings,[source,source]).energyNow().ev, 3700);
  for (const rows of [[],[power('meter','')],[power('meter','unavailable')],[power('meter',42,'kWh')]]) {
    assert.equal(fleet(rows,[source]).energyNow().ev, null);
  }
  const c = fleet(readings);
  c.setPrefs(p=>{ p.energy.ev = [{power:'sensor.removed_integration'}]; });
  assert.equal(c.energyNow().ev, null);
});

test('home battery sensor is reserved, small readings and unknown tracker states are preserved', () => {
  const meter = power('car_charging_power', 25);
  const c = fleet([meter], undefined, {battery_power:meter.id});
  assert.equal(c.energyNow().battery, 25);
  assert.equal(c.energyNow().ev, undefined);
  const location = {id:'device_tracker.car', state:'unknown', device:'car', platform:'mercedes_me'};
  assert.equal(fleet([meter,location]).energyNow().ev, 25);
});

test('two wallboxes with different units and a car charging elsewhere', () => {
  const rows = [power('first_charging_power', 22, 'kW','first','skoda'),
    power('wb_power', 2, 'kW','wb','wallbox'), power('easee_power', 1600, 'W','wb2','easee')];
  assert.equal(fleet(rows).energyNow().ev, 3600);
  assert.equal(fleet([...rows, power('car_charging_power', 3500)]).energyNow().ev, null);
});

test('manual car power uses a unique tracker on the power device, never another car’s tracker', () => {
  const meter = power('first_charging_power', 7, 'kW','first','skoda');
  assert.equal(fleet([meter],[{power:meter.id}]).energyNow().ev, null);
  const wb = power('wb_power', 3500, 'W','wb','wallbox');
  assert.equal(fleet([wb],[{soc:'sensor.first_battery',power:wb.id}]).energyNow().ev, 3500);
});

test('plug connection cannot override a stopped session, dashboard overrides removed account mapping', () => {
  const meter = power('car_charging_power', 7000);
  const plug = {id:'binary_sensor.car_charging_cable', device:'car', state:'on', attrs:{device_class:'plug'}};
  assert.equal(fleet([plug,stopped,meter]).energyNow().ev, null);
  const c = fleet([meter],[{power:meter.id}]);
  c.setPrefs(p=>{ p.energy.ev = [{power:'sensor.removed_integration'}]; });
  assert.equal(c.energyNow().ev, 7000);
});
