// #385: ogólna karta rekuperatora (HRV / ERV) — ThesslaGreen AirPack (thessla_green_modbus) i Zehnder ComfoAir Q (comfoconnect)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const TG = 'thessla_green_modbus';
const tg = (id, tkey, state, attrs = {}, extra = {}) => ({id, tkey, state, attrs, device:'ap', platform:TG, ...extra});
const temp = (id, tkey, state, extra) => tg(id, tkey, state, {device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}, extra);

// encje z nazw integracji ThesslaGreen (translations/en.json); większość konfiguracji ma entity_category
const airpack = ({alarm = 'off', filter = 'off', fanState = 'on'} = {}) => [
  tg('fan.airpack_ventilation', 'thessla_green_fan', fanState, {percentage:60, percentage_step:1, supported_features:1 | 16 | 32}, {name:'AirPack Ventilation'}),
  tg('climate.airpack_climate_control', 'thessla_green_climate', 'heat', {hvac_modes:['off','heat','cool','fan_only','auto'], current_temperature:21.4, temperature:21}, {name:'AirPack Climate Control'}),
  tg('select.airpack_mode', 'mode', 'manual', {options:['auto','manual','temporary']}, {name:'AirPack Mode'}),
  tg('select.airpack_season_mode', 'season_mode', 'winter', {options:['summer','winter']}, {category:'config'}),
  tg('select.airpack_special_mode', 'special_mode', 'none', {options:['none','okap','kominek']}),
  tg('select.airpack_filter_change', 'filter_change', 'presostat', {options:['presostat','flat_filters']}, {category:'config'}),
  tg('switch.airpack_boost', 'boost', 'off', {}, {name:'AirPack Boost'}),
  tg('switch.airpack_away', 'away', 'off', {}, {name:'AirPack Away'}),
  tg('switch.airpack_bypass_off', 'bypass_off', 'off', {}, {category:'config'}),
  tg('switch.airpack_gwc_off', 'gwc_off', 'off', {}, {category:'config'}),
  temp('sensor.airpack_outside_temperature', 'outside_temperature', '3.5'),
  temp('sensor.airpack_supply_temperature', 'supply_temperature', '19.8'),
  temp('sensor.airpack_exhaust_temperature', 'exhaust_temperature', '22.1'),
  temp('sensor.airpack_fpx_temperature', 'fpx_temperature', '5.2'),
  temp('sensor.airpack_duct_supply_temperature', 'duct_supply_temperature', '20.3'),
  temp('sensor.airpack_gwc_temperature', 'gwc_temperature', '8.0'),
  temp('sensor.airpack_ambient_temperature', 'ambient_temperature', '21.0', {category:'diagnostic'}),
  temp('sensor.airpack_required_temperature', 'required_temperature', '21.0'),
  tg('sensor.airpack_supply_flow_rate_m3h', 'supply_flow_rate_m3h', '180', {unit_of_measurement:'m³/h'}),
  tg('sensor.airpack_exhaust_flow_rate_m3h', 'exhaust_flow_rate_m3h', '175', {unit_of_measurement:'m³/h'}),
  tg('sensor.airpack_supply_air_flow', 'supply_air_flow', '45', {unit_of_measurement:'%'}),
  tg('sensor.airpack_nominal_supply_air_flow', 'nominal_supply_air_flow', '400', {unit_of_measurement:'m³/h'}, {category:'diagnostic'}),
  tg('sensor.airpack_electrical_power', 'electrical_power', '46', {device_class:'power', unit_of_measurement:'W'}),
  tg('binary_sensor.airpack_bypass', 'bypass', 'off', {}, {category:'diagnostic'}),
  tg('binary_sensor.airpack_gwc', 'gwc', 'on', {}, {category:'diagnostic'}),
  tg('binary_sensor.airpack_dp_ahu_filter_overflow', 'dp_ahu_filter_overflow', filter, {device_class:'problem'}, {category:'diagnostic'}),
  tg('binary_sensor.airpack_alarm', 'alarm', alarm, {device_class:'problem'}, {category:'diagnostic', name:'AirPack Alarm'}),
  tg('binary_sensor.airpack_error', 'error', 'off', {device_class:'problem'}, {category:'diagnostic'}),
  tg('number.airpack_max_supply_air_flow_rate', 'max_supply_air_flow_rate', '400', {}, {category:'config'}),
];
const house = (opts, extra = []) => makeHass({
  language:'en',
  areas:[{id:'tech', name:'Utility'}, {id:'bath', name:'Bathroom'}, {id:'living', name:'Living room'}],
  devices:[{id:'ap', area:'tech', name:'AirPack', manufacturer:'Thessla Green', model:'AirPack Home 400h'},
    {id:'bfan', area:'bath', name:'Bathroom fan', manufacturer:'Shelly'},
    {id:'th', area:'tech', name:'Utility sensor', manufacturer:'Aqara'}],
  entities:[...airpack(opts),
    {id:'fan.bathroom_fan', device:'bfan', state:'off', attrs:{supported_features:1}, name:'Bathroom fan'},
    {id:'fan.air_purifier', area:'living', state:'on', name:'Air purifier'},
    {id:'sensor.utility_sensor_temperature', device:'th', state:'18.5', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}},
    {id:'sensor.utility_sensor_humidity', device:'th', state:'55', attrs:{device_class:'humidity', unit_of_measurement:'%', state_class:'measurement'}},
    ...extra],
});
const withKinds = (card, kinds) => {
  const base = card.prefs.bind(card);
  card.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...kinds}}; };
  card.prefsCache = null;
  return card;
};
const room = (card, id) => card.getModel().roomsCfg.find(r=>r.id === id);

test('ThesslaGreen AirPack: one ventilation device with mode, controls, four air readings, airflow, bypass, GWC and alarms', () => {
  const c = cardWith(house());
  const tech = room(c, 'tech');
  const vent = plain(tech.devices.filter(d=>d.type === 'ventilation'));
  assert.equal(vent.length, 1);
  assert.deepEqual(vent[0], {type:'ventilation', name:'AirPack', entity:'fan.airpack_ventilation', mode:'select.airpack_mode',
    boost:'switch.airpack_boost', away:'switch.airpack_away', outdoor:'sensor.airpack_outside_temperature', supply:'sensor.airpack_supply_temperature',
    extract:'sensor.airpack_exhaust_temperature', supply_flow:'sensor.airpack_supply_flow_rate_m3h', extract_flow:'sensor.airpack_exhaust_flow_rate_m3h',
    bypass:'binary_sensor.airpack_bypass', gwc:'binary_sensor.airpack_gwc',
    alarms:['binary_sensor.airpack_alarm','binary_sensor.airpack_error'], filter_alarms:['binary_sensor.airpack_dp_ahu_filter_overflow']});
  // wentylator, termostat i czujniki rekuperatora nie są osobnymi kafelkami w pokoju
  assert.equal((tech.climate || []).length, 0);
  assert.ok(!(tech.lights || []).some(l=>l.entity.startsWith('fan.airpack')));
  assert.ok(!tech.devices.some(d=>d.type !== 'ventilation' && String(d.entity || '').includes('airpack')));
  // temperatura pokoju z czujnika pokojowego, nie z nawiewu
  assert.equal(tech.temperature, 'sensor.utility_sensor_temperature');
});

test('the ventilation unit climate entity is not heating and not a thermostat on Climate', () => {
  const c = cardWith(house());
  const model = c.getModel();
  assert.equal(model.rows.find(r=>r.id === 'climate.airpack_climate_control').hrv, 'ap');
  assert.ok(!plain(c.auto.heat || []).some(h=>JSON.stringify(h).includes('airpack')));
  assert.notEqual(c.mainClimate()?.id, 'climate.airpack_climate_control');
  let items = [];
  c.climateCards = list => { items = list; return ''; };
  c.setHTML = () => {};
  try { c.renderClimate(model.rooms); } catch {}
  assert.ok(!items.some(i=>i.entity === 'climate.airpack_climate_control'));
});

test('ordinary fans stay as before: bathroom fan and air purifier are not ventilation units', () => {
  const c = cardWith(house());
  const all = c.getModel().roomsCfg.flatMap(r=>[...(r.devices || []), ...(r.lights || [])]);
  assert.ok(!all.some(d=>d.type === 'ventilation' && d.entity !== 'fan.airpack_ventilation'));
  assert.ok(all.some(d=>d.entity === 'fan.bathroom_fan'));
});

test('ventilation card shows the readings, warnings and controls in English', () => {
  const c = cardWith(house({alarm:'on', filter:'on'}));
  const device = room(c, 'tech').devices.find(d=>d.type === 'ventilation');
  const html = c.deviceCard(device);
  assert.match(html, /class="tile ventilation active"/);
  assert.match(html, /big-value">Manual</);
  assert.match(html, /Fan speed<\/span><b>60%/);
  assert.match(html, /Outdoor air<\/span><b>3[.,]5/);
  assert.match(html, /Supply air<\/span><b>19[.,]8/);
  assert.match(html, /Extract air<\/span><b>22[.,]1/);
  assert.doesNotMatch(html, /Exhaust air/, 'AirPack has no exhaust (outlet) reading');
  assert.match(html, /Supply airflow<\/span><b>180/);
  assert.match(html, /Extract airflow<\/span><b>175/);
  assert.match(html, /Bypass<\/span><b>Off/);
  assert.match(html, /Ground heat exchanger<\/span><b>On/);
  assert.match(html, /class="warn">Alarm: AirPack Alarm</);
  assert.match(html, /class="warn">Replace the filter</);
  assert.match(html, /Mode<\/span><button class="pick vrow-pick" data-act="pick" data-pick="select" data-id="select.airpack_mode"/);
  assert.match(html, /data-act="hrv-speed" data-cmd="decrease_speed" data-id="fan.airpack_ventilation"/);
  assert.match(html, /data-act="hrv-speed" data-cmd="increase_speed"/);
  assert.match(html, /data-act="toggle" data-id="switch.airpack_boost" aria-pressed="false"[^>]*>.*Boost/);
  assert.match(html, /data-act="toggle" data-id="switch.airpack_away"[^>]*>.*Away/);
  assert.match(html, /data-act="toggle" data-id="fan.airpack_ventilation" aria-pressed="true"/);
  // bez alarmów — bez ostrzeżeń
  const quiet = cardWith(house());
  assert.doesNotMatch(quiet.deviceCard(room(quiet, 'tech').devices.find(d=>d.type === 'ventilation')), /class="warn"/);
});

test('switched off: no speed buttons, the card is not active', () => {
  const c = cardWith(house({fanState:'off'}));
  const html = c.deviceCard(room(c, 'tech').devices.find(d=>d.type === 'ventilation'));
  assert.match(html, /class="tile ventilation"/);
  assert.doesNotMatch(html, /hrv-speed/);
});

test('speed buttons call fan.increase_speed / decrease_speed', async () => {
  const c = cardWith(house());
  const calls = [];
  c.queue = () => {}; c.toast = () => {};
  c._hass.callService = async (domain, service, data) => { calls.push([domain, service, data.entity_id]); };
  for (const cmd of ['increase_speed','decrease_speed']) {
    const btn = {dataset:{act:'hrv-speed', cmd, id:'fan.airpack_ventilation'}, closest:()=>null};
    c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
    await new Promise(r=>setTimeout(r, 10));
  }
  assert.deepEqual(calls, [['fan','increase_speed','fan.airpack_ventilation'],['fan','decrease_speed','fan.airpack_ventilation']]);
});

test('Polish labels', () => {
  const hass = house();
  hass.language = 'pl'; hass.locale = {language:'pl'};
  const c = cardWith(hass);
  const html = c.deviceCard(room(c, 'tech').devices.find(d=>d.type === 'ventilation'));
  assert.match(html, /Powietrze zewnętrzne<\/span>/);
  assert.match(html, /Powietrze nawiewane<\/span>/);
  assert.match(html, /Przepływ nawiewu<\/span>/);
  assert.match(html, /GWC<\/span>/);
  assert.match(html, /Nieobecność/);
});

// Zehnder ComfoAir Q (integracja comfoconnect): inne nazwy, osobne wywiew i wyrzut, bypass w %, dni do wymiany filtra
const zehnder = () => makeHass({
  language:'en',
  areas:[{id:'attic', name:'Attic'}],
  devices:[{id:'zq', area:'attic', name:'ComfoAirQ', manufacturer:'Zehnder', model:'ComfoAir Q350'}],
  entities:[
    {id:'fan.comfoairq', device:'zq', platform:'comfoconnect', state:'on', attrs:{percentage:33, preset_modes:['auto'], supported_features:1 | 8}, name:'ComfoAirQ'},
    ...[['outside','Outside temperature','4.0'],['supply','Supply temperature','20.5'],['extract','Extract temperature','22.0'],['exhaust','Exhaust temperature','6.1']]
      .map(([k,name,state])=>({id:`sensor.comfoairq_${k}_temperature`, device:'zq', platform:'comfoconnect', state, name:`ComfoAirQ ${name}`, attrs:{device_class:'temperature', unit_of_measurement:'°C'}})),
    {id:'sensor.comfoairq_supply_airflow', device:'zq', platform:'comfoconnect', state:'120', name:'ComfoAirQ Supply airflow', attrs:{unit_of_measurement:'m³/h'}},
    {id:'sensor.comfoairq_exhaust_airflow', device:'zq', platform:'comfoconnect', state:'118', name:'ComfoAirQ Exhaust airflow', attrs:{unit_of_measurement:'m³/h'}},
    {id:'sensor.comfoairq_bypass_state', device:'zq', platform:'comfoconnect', state:'0', name:'ComfoAirQ Bypass state', attrs:{unit_of_measurement:'%'}},
    {id:'sensor.comfoairq_days_to_replace_filter', device:'zq', platform:'comfoconnect', state:'87', name:'ComfoAirQ Days to replace filter', attrs:{unit_of_measurement:'d'}},
    {id:'sensor.comfoairq_supply_humidity', device:'zq', platform:'comfoconnect', state:'40', name:'ComfoAirQ Supply humidity', attrs:{device_class:'humidity', unit_of_measurement:'%'}},
  ],
});

test('Zehnder ComfoAir Q: all four temperatures, both airflows, bypass and filter', () => {
  const c = cardWith(zehnder());
  const vent = plain(room(c, 'attic').devices.find(d=>d.type === 'ventilation'));
  assert.equal(vent.entity, 'fan.comfoairq');
  assert.equal(vent.outdoor, 'sensor.comfoairq_outside_temperature');
  assert.equal(vent.supply, 'sensor.comfoairq_supply_temperature');
  assert.equal(vent.extract, 'sensor.comfoairq_extract_temperature');
  assert.equal(vent.exhaust, 'sensor.comfoairq_exhaust_temperature');
  assert.equal(vent.supply_flow, 'sensor.comfoairq_supply_airflow');
  assert.equal(vent.extract_flow, 'sensor.comfoairq_exhaust_airflow');
  assert.equal(vent.bypass, 'sensor.comfoairq_bypass_state');
  assert.equal(vent.filter, 'sensor.comfoairq_days_to_replace_filter');
  const html = c.deviceCard(vent);
  assert.match(html, /big-value">On · 33%</);
  assert.match(html, /Exhaust air<\/span><b>6[.,]1/);
  assert.match(html, /Filter<\/span><b>87/);
  assert.doesNotMatch(html, /Mode<\/span>/, 'no mode select on this unit');
});

test('Settings category: "Ventilation unit" turns a plain fan into the card, another category turns it off', () => {
  const hass = makeHass({language:'en', areas:[{id:'loft', name:'Loft'}], devices:[{id:'v', area:'loft', name:'Loft unit', manufacturer:'Acme'}],
    entities:[{id:'fan.loft_unit', device:'v', state:'on', attrs:{percentage:50, supported_features:1}, name:'Loft unit'}]});
  assert.ok(!room(cardWith(hass), 'loft').devices?.some(d=>d.type === 'ventilation'));
  const chosen = withKinds(cardWith(hass), {'fan.loft_unit':{kind:'ventilation'}});
  assert.equal(room(chosen, 'loft').devices.find(d=>d.type === 'ventilation')?.entity, 'fan.loft_unit');
  const off = withKinds(cardWith(house()), {'fan.airpack_ventilation':{kind:'fan'}});
  assert.ok(!room(off, 'tech').devices?.some(d=>d.type === 'ventilation'));
});

test('YAML type: ventilation with only the fan fills the rest from the device', () => {
  const c = cardWith(house(), {rooms:[{id:'tech', name:'Utility', devices:[{type:'ventilation', entity:'fan.airpack_ventilation', name:'Recuperator'}]}]});
  const html = c.deviceCard({type:'ventilation', entity:'fan.airpack_ventilation', name:'Recuperator'});
  assert.match(html, /Recuperator<\/span>/);
  assert.match(html, /Supply air<\/span><b>19[.,]8/);
});
