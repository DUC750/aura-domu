// Uwagi z audytu (ChatGPT) po 0.17.0: każda ma test, który bez poprawki nie przechodzi
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
const plain = x => JSON.parse(JSON.stringify(x));
const pw = (id, v, unit = 'W') => ({id, name:id, state:String(v), attrs:{device_class:'power', unit_of_measurement:unit}});

test('P1-1 automat: brama z pozycją procentową, bez klasy i nazwy, nie trafia do „otwórz wszystkie”', () => {
  const c = cardWith(makeHass({areas:[{id:'g', name:'Garaż'}], entities:[{id:'cover.relay_2', name:'Relay 2', state:'closed', attrs:{supported_features:15}, area:'g'}]}));
  assert.deepEqual(plain(c.shadeRows().map(r=>r.id)), []);
  c.getModel();
  assert.deepEqual(plain(c.auto.rooms[0].covers), [{entity:'cover.relay_2', name:'Relay 2', type:'other'}]);
});

test('P1-1 automat: roleta po nazwie urządzenia (IKEA FYRTUR) zostaje roletą', () => {
  const c = cardWith(makeHass({areas:[{id:'s', name:'Sypialnia'}], devices:[{id:'d', area:'s', name:'Okno', model:'FYRTUR block-out roller blind'}], entities:[{id:'cover.okno', name:'Okno', state:'open', attrs:{supported_features:15}, device:'d'}]}));
  assert.deepEqual(plain(c.shadeRows().map(r=>r.id)), ['cover.okno']);
});

test('P1-1 YAML: niepewny cover na liście nigdy nie rusza z roletami, także po drugim stuknięciu (od 0.17.4)', async () => {
  const hass = makeHass({areas:[{id:'g', name:'Garaż'}], entities:[
    {id:'cover.relay_2', name:'Relay 2', state:'closed', attrs:{supported_features:15}, area:'g'},
    {id:'cover.roleta', name:'Roleta', state:'closed', attrs:{device_class:'shade', supported_features:15}, area:'g'},
  ]});
  const calls = [], toasts = [];
  const c = cardWith(hass, {rooms:[{id:'g', name:'Garaż', covers:['cover.relay_2','cover.roleta']}]});
  c.queue = () => {}; c.toast = m => toasts.push(m);
  c._hass.callService = async (d, s, data) => { calls.push(plain(data.entity_id)); };
  const btn = {dataset:{act:'covers', cmd:'open_cover'}, closest:()=>null};
  const ev = {target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}};
  c.click(ev);
  await new Promise(r=>setTimeout(r, 10));
  c.click(ev);
  await new Promise(r=>setTimeout(r, 10));
  assert.deepEqual(calls, [['cover.roleta'],['cover.roleta']]);
  assert.deepEqual(toasts, []);
  clearTimeout(c.lockArmTimer);
});

test('P2-3 zmiana atrybutu decydującego o klasyfikacji przebudowuje model', () => {
  const hass = makeHass({areas:[{id:'g', name:'Garaż'}], entities:[{id:'cover.x', name:'X', state:'closed', attrs:{supported_features:3}, area:'g'}]});
  const c = cardWith(hass);
  const m = c.getModel();
  const s = c._hass.states['cover.x'];
  c.hass = {...c._hass, states:{...c._hass.states, 'cover.x':{...s, attributes:{...s.attributes, device_class:'garage'}}}};
  assert.notEqual(c.getModel(), m);
  c.getModel();
  assert.deepEqual(plain(c.auto.security_page.locks.map(l=>l.entity)), ['cover.x']);
});

test('P2-4 dwa źródła sieci, jedno bez odczytu mocy: brak pełnych danych zamiast fałszywej sumy', () => {
  const c = cardWith(makeHass({entities:[pw('sensor.g1', 500)]}));
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'a', stat_rate:'sensor.g1', cost_adjustment_day:0}, {type:'grid', stat_energy_from:'b', stat_rate:'sensor.g2', cost_adjustment_day:0}]};
  c.invalidate();
  assert.equal(c.energyNow().grid, null);
  assert.equal(c.energyNow().home, null);
});

test('P2-6 ręczny czujnik jednego magazynu nie usuwa drugiego', () => {
  const c = cardWith(makeHass({entities:[pw('sensor.b1', 100), pw('sensor.b2', 200), pw('sensor.m', 300)]}), {energy_page:{battery_power:'sensor.m'}});
  c.energyPrefs = {energy_sources:[{type:'battery', stat_energy_from:'x', stat_energy_to:'y', stat_rate:'sensor.b1'}, {type:'battery', stat_energy_from:'x2', stat_energy_to:'y2', stat_rate:'sensor.b2'}]};
  c.invalidate();
  const b = c.energySources().battery;
  assert.equal(b.length, 2);
  assert.equal(b[0].power.rate, 'sensor.m');
  assert.equal(b[1].power.rate, 'sensor.b2');
  assert.equal(b[1].discharge, 'x2');
  assert.equal(c.energyNow().battery, 500);
});

test('P2-5 auto i ładowarka z czujnikami mocy naraz, bez wskazania sesji: suma nieznana („—”), nie 14 kW', () => {
  const hass = makeHass({devices:[{id:'car', name:'Model Y'}, {id:'car2', name:'ID.4'}, {id:'wb', name:'Wallbox'}], entities:[
    {id:'device_tracker.y', state:'home', device:'car', platform:'teslemetry'},
    {id:'sensor.y_battery', name:'Y Battery', state:'60', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car', platform:'teslemetry'},
    {id:'sensor.y_charger_power', name:'Y Charger power', state:'7', attrs:{device_class:'power', unit_of_measurement:'kW'}, device:'car', platform:'teslemetry'},
    {id:'device_tracker.id4', state:'home', device:'car2', platform:'volkswagen_we_connect_id'},
    {id:'sensor.id4_battery', name:'ID4 Battery', state:'50', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'car2', platform:'volkswagen_we_connect_id'},
    {id:'sensor.wallbox_charging_power', name:'Charging power', state:'7000', attrs:{device_class:'power', unit_of_measurement:'W'}, device:'wb', platform:'wallbox'},
    pw('sensor.grid', 7500),
  ]});
  const c = cardWith(hass);
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'a', stat_rate:'sensor.grid', cost_adjustment_day:0}]};
  c.invalidate();
  assert.equal(c.energyNow().ev, null);
  assert.equal(c.evList().length, 3);
});

test('P2-7 wtyczka podłączona to nie ładowanie; „disconnected” to nie „connected”', () => {
  const c = cardWith(makeHass({entities:[
    {id:'binary_sensor.plug', state:'on', attrs:{device_class:'plug'}},
    {id:'sensor.state', state:'Disconnected'},
    {id:'sensor.state2', state:'Stopped'},
  ]}));
  const st = id => c.evState({name:'x', soc:null, power:null, range:null, charging:id});
  assert.deepEqual([st('binary_sensor.plug').charging, st('binary_sensor.plug').plugged], [null, true]);
  assert.deepEqual([st('sensor.state').charging, st('sensor.state').plugged], [false, false]);
  assert.deepEqual([st('sensor.state2').charging, st('sensor.state2').plugged], [false, true]);
});
