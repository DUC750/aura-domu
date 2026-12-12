// Zgłoszenia od użytkowników: temperatura z czujnika drzwi, drzwi AGD w Ochronie, gaz i urządzenia z panelu Energia
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = x => JSON.parse(JSON.stringify(x));
const text = h => String(h || '').replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const temp = (id, state, device, extra = {}) => ({id, name:id, state, device, area:'k', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}, ...extra});
const hum = (id, device) => ({id, name:id, state:'50', device, area:'k', attrs:{device_class:'humidity', unit_of_measurement:'%', state_class:'measurement'}});
const opening = (id, device, extra = {}) => ({id, name:extra.name || id, state:'off', device, area:'k', attrs:{device_class:extra.dc || 'door'}, platform:extra.platform});

/* ---------- temperatura ---------- */
function kitchen({entities = [], area = {}, config = {}} = {}) {
  const hass = makeHass({areas:[{id:'k', name:'Kitchen'}], devices:['hue','door','nas'].map(id => ({id, area:'k', name:id})), entities:[
    temp('sensor.kitchen_sensor_temperature','24.5','hue'),
    opening('binary_sensor.door_sensor_door','door'), temp('sensor.door_sensor_temperature','17.7','door'), ...entities]});
  Object.assign(hass.areas.k, area);
  const c = cardWith(hass, config);
  c.getModel();
  return c;
}
const ref = (c, kind = 'temperature') => c.auto.rooms.find(r => r.id === 'k')[kind];

test('kuchnia: czujnik ruchu Hue wygrywa z temperaturą z czujnika drzwi, także gdy ten mierzy wilgotność', () => {
  assert.equal(ref(kitchen()), 'sensor.kitchen_sensor_temperature');
  assert.equal(ref(kitchen({entities:[hum('sensor.door_sensor_humidity','door')]})), 'sensor.kitchen_sensor_temperature');
});

test('czujnik drzwi zostaje jedynym źródłem, a z elektroniką nadal wygrywa', () => {
  const only = cardWith(makeHass({areas:[{id:'k', name:'Kitchen'}], devices:['door','nas'].map(id => ({id, area:'k', name:id})), entities:[
    opening('binary_sensor.door_sensor_door','door'), temp('sensor.z_door_temperature','17.7','door'),
    temp('sensor.a_gadget_temperature','31','nas'), ...Array.from({length:14}, (_, i) => ({id:`sensor.gadget_${i}`, name:`g${i}`, state:'1', device:'nas', area:'k'}))]}));
  only.getModel();
  assert.equal(ref(only), 'sensor.z_door_temperature');
});

test('czujniki ustawione w HA dla obszaru wygrywają z automatem, a brakująca encja jest pomijana', () => {
  const area = {temperature_entity_id:'sensor.door_sensor_temperature', humidity_entity_id:'sensor.other_humidity'};
  const c = kitchen({area, entities:[hum('sensor.kitchen_humidity','hue'), hum('sensor.other_humidity','door')]});
  assert.equal(ref(c), 'sensor.door_sensor_temperature');
  assert.equal(ref(c,'humidity'), 'sensor.other_humidity');
  assert.equal(c.auto.candidates.k.temperature[0], 'sensor.door_sensor_temperature');
  assert.equal(new Set(c.auto.candidates.k.temperature).size, c.auto.candidates.k.temperature.length);
  assert.equal(ref(kitchen({area:{temperature_entity_id:'sensor.gone'}})), 'sensor.kitchen_sensor_temperature');
  assert.equal(ref(kitchen({area:{temperature_entity_id:'climate.x'}, entities:[{id:'climate.x', state:'heat', area:'k'}]})), 'sensor.kitchen_sensor_temperature');
});

test('niedostępny czujnik z obszaru HA daje „—”, a nie inny czujnik', () => {
  const c = kitchen({area:{temperature_entity_id:'sensor.area_temperature'}, entities:[temp('sensor.area_temperature','unavailable','nas')]});
  assert.equal(ref(c), 'sensor.area_temperature');
  assert.equal(c.roomTemp(c.getModel().rooms.find(r => r.id === 'k')), null);
});

test('YAML i wybór z „Dostosuj” mają pierwszeństwo przed obszarem HA', () => {
  const area = {temperature_entity_id:'sensor.door_sensor_temperature'};
  const c = kitchen({area, config:{rooms:[{id:'k', name:'Kitchen', temperature:'sensor.kitchen_sensor_temperature'}]}});
  assert.equal(c.getModel().roomsCfg[0].temperature, 'sensor.kitchen_sensor_temperature');
  const d = kitchen({area});
  d.prefs = () => ({entities:{}, cameras:{}, energy:{}, rooms:{k:{temperature:'sensor.kitchen_sensor_temperature'}}});
  d.invalidate();
  assert.equal(d.getModel().roomsCfg[0].temperature, 'sensor.kitchen_sensor_temperature');
  // „Automatycznie” nadal pokazuje, co wybrałby automat
  assert.equal(d.roomSensorBase('k','temperature'), 'sensor.door_sensor_temperature');
});

test('„Dostosuj” pokazuje entity_id, źródło automatu i szczegóły używanego czujnika', () => {
  const c = kitchen({area:{temperature_entity_id:'sensor.door_sensor_temperature'}}), html = {};
  c.prefs = () => ({entities:{}, cameras:{}, energy:{}, rooms:{k:{temperature:'sensor.kitchen_sensor_temperature'}}});
  c.invalidate();
  assert.match(text(c.roomEditTools(c.getModel().rooms[0])), /sensor\.kitchen_sensor_temperature/);
  c.$ = () => ({close() {}});
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.editing = {type:'room', room:'k', kind:'temperature'};
  c.renderEditor();
  const out = html['.aura-dialog'], auto = out.match(/<button class="preset"[^>]*data-val=""[^>]*>.*?<\/button>/s)[0];
  assert.match(text(auto), /^Automatycznie .*sensor\.door_sensor_temperature$/);
  assert.match(out, /data-act="ed-ha" data-val="sensor\.kitchen_sensor_temperature"/);
  for (const id of ['sensor.kitchen_sensor_temperature','sensor.door_sensor_temperature']) assert.match(out, new RegExp(`<small>${id}</small>`));
  let opened;
  c.details = id => { opened = id; };
  const btn = {dataset:{act:'ed-ha', val:'sensor.kitchen_sensor_temperature'}, closest:() => null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault() {}, stopPropagation() {}});
  assert.equal(opened, 'sensor.kitchen_sensor_temperature');
});

/* ---------- drzwi AGD ---------- */
function doors(entities, devices = [], config = {}) {
  const c = cardWith(makeHass({areas:[{id:'k', name:'Laundry Room'}], devices:devices.map(d => ({area:'k', ...d})), entities}), config);
  c.getModel();
  return c;
}
const windows = c => plain((c.securityConfig()?.windows || []).map(w => w.entity));

test('drzwi AGD: integracja wyłącznie do AGD albo nazwa z danymi programu; zostają w pokoju, ale nie jako okno', () => {
  const c = doors([
    opening('binary_sensor.coffee_maker_door','coffee',{platform:'miele'}),
    opening('binary_sensor.washer_door','washer',{platform:'smartthings', name:'Washer Door'}), {id:'sensor.washer_job_state', name:'Washer Job state', state:'none', device:'washer', area:'k'},
    opening('binary_sensor.front_door','front',{platform:'zha', name:'Front door'}),
  ], [{id:'coffee', name:'Coffee Maker'}, {id:'washer', name:'Washer'}, {id:'front', name:'Front door'}]);
  assert.deepEqual(windows(c), ['binary_sensor.front_door']);
  const sensors = c.auto.rooms[0].sensors;
  assert.deepEqual(plain(sensors.filter(x => x.type === 'door').map(x => x.entity)).sort(), ['binary_sensor.coffee_maker_door','binary_sensor.washer_door']);
  assert.deepEqual(plain(sensors.filter(x => x.type === 'window').map(x => x.entity)), ['binary_sensor.front_door']);
});

test('prawdziwe i niepewne drzwi zostają w Ochronie', () => {
  const c = doors([
    // sama nazwa, bez danych programu (np. czujnik magnetyczny)
    opening('binary_sensor.dryer_door','a',{platform:'zha', name:'Dryer door'}),
    // dane programu, ale nazwa pomieszczenia albo domu
    opening('binary_sensor.b','b',{platform:'mqtt', name:'Washer room door'}), {id:'sensor.b_program', name:'B program', state:'x', device:'b', area:'k'},
    opening('binary_sensor.c','c',{platform:'mqtt', name:'Patio door'}), {id:'sensor.c_program', name:'C program', state:'x', device:'c', area:'k'},
    // słowo AGD w środku innego słowa
    opening('binary_sensor.d','d',{platform:'mqtt', name:'Coventry door'}), {id:'sensor.d_cycle', name:'D cycle', state:'x', device:'d', area:'k'},
    // brama garażowa nigdy nie jest drzwiami AGD
    opening('binary_sensor.e','e',{platform:'lg_thinq', dc:'garage_door', name:'Garage'}),
  ], ['a','b','c','d','e'].map(id => ({id, name:id})));
  assert.deepEqual(windows(c).sort(), ['binary_sensor.b','binary_sensor.c','binary_sensor.d','binary_sensor.dryer_door','binary_sensor.e']);
});

test('bez innych czujników ochrony drzwi AGD nie wracają na Dom, a wpis w YAML nadal działa', () => {
  const e = [opening('binary_sensor.coffee_maker_door','coffee',{platform:'miele'})], dev = [{id:'coffee', name:'Coffee Maker'}];
  const c = doors(e, dev);
  assert.equal(c.securityConfig(), null);
  assert.deepEqual(plain(c.securityRows(c.getModel().rows).map(r => r.id)), []);
  const own = doors(e, dev, {security_page:{windows:['binary_sensor.coffee_maker_door']}});
  assert.deepEqual(plain(own.securityRows(own.getModel().rows).map(r => r.id)), ['binary_sensor.coffee_maker_door']);
});

/* ---------- gaz i urządzenia z panelu Energia ---------- */
const PREFS = {
  energy_sources:[{type:'gas', stat_energy_from:'sensor.gas'}],
  device_consumption:[{stat_consumption:'sensor.kettle_energy', name:'Kettle <b>'}, {stat_consumption:'sensor.washer_energy', stat_rate:'sensor.washer_power'}, {stat_consumption:'ext:server', name:'Server'}, {stat_consumption:'sensor.kettle_energy'}, {name:'bez statystyki'}, null],
};
const energySensor = (id, name, unit = 'kWh') => ({id, name, state:'500', attrs:{device_class:'energy', unit_of_measurement:unit}});
async function energy({prefs = PREFS, change = {}, meta = [{statistic_id:'sensor.gas', statistics_unit_of_measurement:'m³'}], config = {}, unitSystem = {}, hidden} = {}) {
  const hass = makeHass({language:'en', entities:[energySensor('sensor.kettle_energy','Kettle energy'), energySensor('sensor.washer_energy','Washer energy'), energySensor('sensor.gas','Gas','m³'),
    {id:'sensor.washer_power', name:'Washer power', state:'1.2', attrs:{device_class:'power', unit_of_measurement:'kW'}}]});
  Object.assign(hass.config.unit_system, unitSystem);
  const asked = [], html = {};
  hass.callWS = async m => {
    asked.push(m);
    if (m.type === 'energy/get_prefs') return prefs;
    if (m.type === 'recorder/get_statistics_metadata') { if (!meta) throw new Error('brak'); return meta; }
    if (m.type === 'recorder/statistic_during_period') { const v = {'sensor.gas':14.9, 'sensor.kettle_energy':0.4, 'sensor.washer_energy':1.5, 'ext:server':0.9, ...change}[m.statistic_id]; return {change:v ?? null}; }
    return {};
  };
  const c = cardWith(hass, {language:'en', ...config});
  if (hidden) c.prefs = () => ({entities:{[hidden]:{hidden:true}}, cameras:{}, energy:{}, rooms:{}});
  c.queue = () => {}; c.$ = () => ({}); c.fillDiagram = () => {}; c.setHTML = (sel, v) => { html[sel] = v; };
  await c.loadEnergyPrefs(true);
  c.renderEnergy(c.getModel().rows);
  await new Promise(r => setTimeout(r, 10));
  c.renderEnergy(c.getModel().rows);
  return {c, asked:plain(asked), raw:html['#energy-body'], body:text(html['#energy-body'])};
}

test('sam gaz i urządzenia z panelu pokazują zakładkę, dzisiejsze zużycie i moc, od największego zużycia', async () => {
  const {c, body, raw, asked} = await energy();
  assert.equal(c.tabAvailable('energy'), true);
  assert.match(body, /Gas today 14\.9 m³/);
  assert.match(body, /Washer today 1\.5 kWh · 1\.2 kW.*Server today 0\.9 kWh.*Kettle .*today 0\.4 kWh/);
  // licznik łączny (500 kWh) nigdy nie jest pokazany jako „dziś”
  assert.doesNotMatch(body, /500/);
  assert.doesNotMatch(raw, /Kettle <b>/);
  assert.equal((raw.match(/class="entity"/g) || []).length, 3);
  const stat = asked.filter(m => m.type === 'recorder/statistic_during_period');
  assert.deepEqual(stat.map(m => m.statistic_id).sort(), ['ext:server','sensor.gas','sensor.kettle_energy','sensor.washer_energy']);
  assert.deepEqual(stat[0].units, {energy:'kWh', volume:'m³'});
});

test('brak odczytu to „—”: urządzenie na końcu, a gaz bez zaniżonej sumy', async () => {
  const prefs = {...PREFS, energy_sources:[{type:'gas', stat_energy_from:'sensor.gas'}, {type:'gas', stat_energy_from:'sensor.gas2'}]};
  const {body} = await energy({prefs, change:{'sensor.washer_energy':null}});
  assert.match(body, /Gas today —/);
  assert.match(body, /Server.*Kettle.*Washer today — · 1\.2 kW/);
});

test('gaz w kWh i w stopach sześciennych; bez metadanych jednostka z encji; nieznana jednostka = „—”', async () => {
  assert.match((await energy({meta:[{statistic_id:'sensor.gas', statistics_unit_of_measurement:'kWh'}]})).body, /Gas today 14\.9 kWh/);
  const us = await energy({unitSystem:{length:'mi'}, meta:[{statistic_id:'sensor.gas', statistics_unit_of_measurement:'CCF'}]});
  assert.match(us.body, /Gas today 14\.9 ft³/);
  assert.equal(us.asked.find(m => m.type === 'recorder/statistic_during_period').units.volume, 'ft³');
  assert.match((await energy({meta:null})).body, /Gas today 14\.9 m³/);
  assert.match((await energy({meta:[{statistic_id:'sensor.gas', statistics_unit_of_measurement:'x'}]})).body, /Gas today —/);
});

test('gaz i urządzenia z YAML mają pierwszeństwo; pusta lista wyłącza urządzenia; ukryte w Aurze znikają', async () => {
  const own = await energy({config:{energy_page:{gas_today_m3:'sensor.gas', devices:[{name:'My kettle', power:'sensor.washer_power'}]}}});
  assert.deepEqual(plain(own.c.energyExtras()), {gas:[], water:[], devices:[]});
  assert.match(own.body, /My kettle/);
  assert.doesNotMatch(own.body, /Server/);
  assert.doesNotMatch((await energy({config:{energy_page:{devices:[]}}})).body, /Server|Washer/);
  assert.doesNotMatch((await energy({hidden:'sensor.washer_energy'})).body, /Washer energy/);
});

test('pusty albo uszkodzony panel Energia nie dodaje zakładki i niczego nie psuje', async () => {
  for (const prefs of [null, {}, {energy_sources:'x', device_consumption:{}}, {energy_sources:[], device_consumption:[null, 5, {stat_consumption:7}]}]) {
    const {c} = await energy({prefs});
    assert.equal(Boolean(c.tabAvailable('energy')), false, JSON.stringify(prefs));
  }
});

test('nowa statystyka w panelu jest pobierana od razu, a nie dopiero po 5 minutach', async () => {
  const {c} = await energy();
  const before = Object.keys(c.energyDay).length;
  c.energyPrefs = {...PREFS, device_consumption:[...PREFS.device_consumption, {stat_consumption:'ext:new'}]};
  c.invalidate();
  await c.loadEnergyDay();
  assert.equal(Object.keys(c.energyDay).length, before + 1);
});

test('nowe części kodu nie dodają tekstów bez tłumaczenia', () => {
  const {run} = loadCard();
  for (const key of ['Gaz dziś','dziś','Automatycznie','Szczegóły w Home Assistant']) assert.notEqual(run(`EN[${JSON.stringify(key)}]`), undefined, key);
});
