// #78 tester feedback: heat pump sensors with German names (Buderus/Bosch-like), one device in HA.
// Aura proposes a sensor per row only when exactly one heat pump sensor fits; English names work the same.
// Also: one word for "heating" on the tab, heat pump drawing, no empty room parts without room thermostats.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const s = (id, state, unit, dc, name, extra = {}) => ({id, name, state:String(state), device:'hp', attrs:{...(unit ? {unit_of_measurement:unit} : {}), ...(dc ? {device_class:dc} : {})}, ...extra});
const b = (id, state, name, dc) => ({id, name, state, device:'hp', attrs:dc ? {device_class:dc} : {}});
const german = [
  s('sensor.mx300_warmepumpe_aktuelle_leistung', 476, 'W', 'power', 'Wärmepumpe Aktuelle Leistung'),
  s('sensor.mx300_warmepumpe_vorlauftemperatur_anlage_t0', 31.8, '°C', 'temperature', 'Wärmepumpe – Vorlauftemperatur Anlage (T0)'),
  s('sensor.mx300_warmepumpe_rucklauf_zum_warmeerzeuger', 29.4, '°C', 'temperature', 'Wärmepumpe Rücklauf zum Wärmeerzeuger'),
  s('sensor.mx300_warmepumpe_vorlauf_solltemperatur', 32, '°C', 'temperature', 'Wärmepumpe Vorlauf-Solltemperatur'),
  s('sensor.mx300_warmepumpe_aktuelle_modulation', 20, '%', null, 'Wärmepumpe Aktuelle Modulation'),
  s('sensor.mx300_warmepumpe_status_kompressor', 'Heizen', null, null, 'Wärmepumpe Status Kompressor'),
  b('binary_sensor.mx300_warmepumpe_abtauung_aktiv_berechnet', 'off', 'Wärmepumpe Abtauung aktiv (berechnet)'),
  s('sensor.mx300_warmepumpe_status_elektrischer_zuheizer', 'aus', null, null, 'Wärmepumpe Status elektrischer Zuheizer'),
  b('binary_sensor.mx300_anlagenstorung', 'off', 'MX300 Anlagenstörung', 'problem'),
  s('sensor.mx300_warmepumpe_strom_heute', 6.5, 'kWh', 'energy', 'Wärmepumpe Strom heute'),
  s('sensor.mx300_warmepumpe_warme_heute', 2.1, 'kWh', 'energy', 'Wärmepumpe Wärme heute', {device:null}),
  {id:'water_heater.mx300_warmwasser', name:'MX300 Warmwasser', state:'eco', device:'hp', attrs:{current_temperature:42.4, temperature:50}},
  s('sensor.mx300_warmepumpe_cop', 3.7, null, null, 'Wärmepumpe Effizienz (COP)'),
];
const english = [
  s('sensor.heat_pump_power', 900, 'W', 'power', 'Heat pump Power'),
  s('sensor.heat_pump_flow_temperature', 35, '°C', 'temperature', 'Heat pump Flow temperature'),
  s('sensor.heat_pump_return_temperature', 30, '°C', 'temperature', 'Heat pump Return temperature'),
  s('sensor.heat_pump_flow_setpoint', 36, '°C', 'temperature', 'Heat pump Flow setpoint'),
  s('sensor.heat_pump_compressor_speed', 55, '%', null, 'Heat pump Compressor speed'),
  s('sensor.heat_pump_operating_mode', 'heating', null, 'enum', 'Heat pump Operating mode'),
  b('binary_sensor.heat_pump_defrost', 'on', 'Heat pump Defrost'),
  b('binary_sensor.heat_pump_backup_heater', 'off', 'Heat pump Backup heater'),
  b('binary_sensor.heat_pump_fault', 'off', 'Heat pump Fault', 'problem'),
  s('sensor.heat_pump_heat_produced_today', 20, 'kWh', 'energy', 'Heat pump Heat produced today'),
  s('sensor.heat_pump_dhw_temperature', 48, '°C', 'temperature', 'Heat pump DHW temperature'),
];
const circuit = {id:'climate.heizkreis_1', name:'Heizkreis 1', state:'heat', attrs:{temperature:19.5, hvac_action:'heating', hvac_modes:['off','heat','auto']}};
const others = [
  s('sensor.living_temperature', 21, '°C', 'temperature', 'Living room temperature', {device:'th'}),
  {id:'binary_sensor.front_door', name:'Front door', state:'off', attrs:{device_class:'door'}},
  s('sensor.house_power', 2100, 'W', 'power', 'House power', {device:'meter'}),
];
const hass = list => makeHass({devices:[{id:'hp', name:'MX300'}, {id:'th', name:'Thermometer'}, {id:'meter', name:'Meter'}], entities:[circuit, ...list, ...others]});
const card = (list, heating = {}) => {
  const c = cardWith(hass(list), {heating_page:{source:'climate.heizkreis_1', ...heating}});
  c.setPrefs(p => { p.ui.heat_pump = 'on'; });
  return c;
};
function render(c) {
  const html = {}, sec = {dataset:{}};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = sel => sel === '#heating' ? sec : ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return {body:html['#heating-body'], scene:html['#heating-scene-copy'] || '', sec};
}

test('German names: every row gets its sensor without picking', () => {
  const c = card(german), e = r => c.heatPumpEntity(r);
  assert.equal(e('power'), 'sensor.mx300_warmepumpe_aktuelle_leistung');
  assert.equal(e('flow_temp'), 'sensor.mx300_warmepumpe_vorlauftemperatur_anlage_t0');
  assert.equal(e('return_temp'), 'sensor.mx300_warmepumpe_rucklauf_zum_warmeerzeuger');
  assert.equal(e('flow_target'), 'sensor.mx300_warmepumpe_vorlauf_solltemperatur');
  assert.equal(e('modulation'), 'sensor.mx300_warmepumpe_aktuelle_modulation');
  assert.equal(e('status'), 'sensor.mx300_warmepumpe_status_kompressor');
  assert.equal(e('defrost'), 'binary_sensor.mx300_warmepumpe_abtauung_aktiv_berechnet');
  assert.equal(e('aux_heater'), 'sensor.mx300_warmepumpe_status_elektrischer_zuheizer');
  assert.equal(e('fault'), 'binary_sensor.mx300_anlagenstorung'); // no "heat pump" in the name, same HA device
  assert.equal(e('energy_today'), 'sensor.mx300_warmepumpe_strom_heute');
  assert.equal(e('heat_today'), 'sensor.mx300_warmepumpe_warme_heute'); // utility meter without device
  assert.equal(e('hot_water'), 'water_heater.mx300_warmwasser');
  assert.equal(e('cop'), 'sensor.mx300_warmepumpe_cop');
});

test('English names work the same; hot water from a temperature sensor when there is no water heater', () => {
  const c = card(english), e = r => c.heatPumpEntity(r);
  assert.equal(e('power'), 'sensor.heat_pump_power');
  assert.equal(e('flow_temp'), 'sensor.heat_pump_flow_temperature');
  assert.equal(e('return_temp'), 'sensor.heat_pump_return_temperature');
  assert.equal(e('flow_target'), 'sensor.heat_pump_flow_setpoint');
  assert.equal(e('modulation'), 'sensor.heat_pump_compressor_speed');
  assert.equal(e('status'), 'sensor.heat_pump_operating_mode');
  assert.equal(e('defrost'), 'binary_sensor.heat_pump_defrost');
  assert.equal(e('aux_heater'), 'binary_sensor.heat_pump_backup_heater');
  assert.equal(e('fault'), 'binary_sensor.heat_pump_fault');
  assert.equal(e('heat_today'), 'sensor.heat_pump_heat_produced_today');
  assert.equal(e('energy_today'), null);
  assert.equal(e('hot_water'), 'sensor.heat_pump_dhw_temperature');
});

test('two sensors for one row: no guess, the picker lists matching sensors first', () => {
  const c = card([...german, s('sensor.mx300_warmepumpe_vorlauftemperatur_heizkreis_1', 30, '°C', 'temperature', 'Wärmepumpe Vorlauftemperatur Heizkreis 1')]);
  assert.equal(c.heatPumpEntity('flow_temp'), null);
  assert.equal(c.heatPumpEntity('return_temp'), 'sensor.mx300_warmepumpe_rucklauf_zum_warmeerzeuger');
  const o = c.heatPumpOptions('flow_temp');
  assert.equal(o.options[0][1], 'Brak');
  assert.deepEqual([...o.options.slice(1, 3).map(([v]) => v)].sort(), ['sensor.mx300_warmepumpe_vorlauftemperatur_anlage_t0', 'sensor.mx300_warmepumpe_vorlauftemperatur_heizkreis_1']);
  assert.ok(o.options.some(([v]) => v === 'sensor.living_temperature'));
});

test('sensors outside the heat pump are never proposed', () => {
  const c = card([s('sensor.boiler_flow_temperature', 50, '°C', 'temperature', 'Boiler flow temperature', {device:'th'}), b('binary_sensor.washer_error', 'off', 'Washer error')]);
  for (const r of ['flow_temp', 'fault', 'status', 'power']) assert.equal(c.heatPumpEntity(r), null, r);
});

test('Settings "do not show" and own picks still win over the proposal', () => {
  const c = card(german);
  c.setPrefs(p => { p.ui.heat_pump_flow_temp = 'none'; p.ui.heat_pump_return_temp = 'sensor.mx300_warmepumpe_vorlauf_solltemperatur'; });
  assert.equal(c.heatPumpEntity('flow_temp'), null);
  assert.equal(c.heatPumpEntity('return_temp'), 'sensor.mx300_warmepumpe_vorlauf_solltemperatur');
});

test('status "Heizen" from HA reads like the rest of the tab; other states stay', () => {
  const c = card(german);
  let r = render(c);
  assert.match(r.body, /class="tile wide-tile heatpump[^"]*"><span class="label">[^]*?<span class="big-value">Grzeje</);
  r = render(card(german.map(e => e.id === 'sensor.mx300_warmepumpe_status_kompressor' ? {...e, state:'Abtauen'} : e)));
  assert.match(r.body, /<span class="big-value">Abtauen</);
});

test('no room thermostats: heat pump tile beside the card, no empty room rows or hint, target only', () => {
  const c = card(german), {body:h} = render(c);
  assert.doesNotMatch(h, /heating_page → rooms/);
  assert.doesNotMatch(h, /Aktywne obiegi|Pokoje proszą o ciepło/);
  assert.doesNotMatch(h, /— →/);
  assert.match(h, /Heizkreis 1<\/span><b>cel 19,5°/);
  assert.match(h, /<div class="heat-grid"><article class="tile boiler[^]*<article class="tile wide-tile heatpump side/);
  assert.equal((h.match(/class="tile wide-tile heatpump/g) || []).length, 1);
});

test('heat pump drawing replaces the boiler; fan state on the section', () => {
  const c = card(german), r = render(c);
  assert.match(r.body, /class="boiler-art hp-art"/);
  assert.doesNotMatch(r.body, /class="flame"/);
  assert.equal(r.sec.dataset.hp, 'on');
  c.setPrefs(p => { p.ui.heat_pump = 'off'; });
  const r2 = render(c);
  assert.match(r2.body, /class="flame"/);
  assert.equal(r2.sec.dataset.hp, undefined);
});

test('heat pump off: Heating tab without rooms is unchanged except the empty room rows', () => {
  const c = cardWith(hass(german), {heating_page:{source:'climate.heizkreis_1'}}), {body:h} = render(c);
  assert.match(h, /heating_page → rooms/);
  assert.doesNotMatch(h, /heatpump/);
});

test('Polish names: "ciepła" in "pompa ciepła" does not make electricity look like heat', () => {
  const pl = [
    s('sensor.pc_prad_dzis', 7.8, 'kWh', 'energy', 'Pompa ciepła Prąd dziś', {device:null}),
    s('sensor.pc_cieplo_dzis', 31.2, 'kWh', 'energy', 'Pompa ciepła Ciepło dziś', {device:null}),
    s('sensor.pc_zasilanie', 34.5, '°C', 'temperature', 'Pompa ciepła Zasilanie', {device:null}),
    s('sensor.pc_zasilanie_zadane', 35, '°C', 'temperature', 'Pompa ciepła Zasilanie zadane', {device:null}),
    s('sensor.pc_powrot', 29.8, '°C', 'temperature', 'Pompa ciepła Powrót', {device:null}),
  ];
  const c = card(pl), e = r => c.heatPumpEntity(r);
  assert.equal(e('energy_today'), 'sensor.pc_prad_dzis');
  assert.equal(e('heat_today'), 'sensor.pc_cieplo_dzis');
  assert.equal(e('flow_temp'), 'sensor.pc_zasilanie');
  assert.equal(e('flow_target'), 'sensor.pc_zasilanie_zadane');
  assert.equal(e('return_temp'), 'sensor.pc_powrot');
});

// Second tester round (Buderus MX300): the integration exposes several candidates per row.
// Tie-breakers pick only a clear winner: modulation without the backup heater, COP "today",
// backup heater by its status sensor, status of the compressor before circuit / hot water states.
const crowded = [
  ...german.filter(r => r.id !== 'sensor.mx300_warmepumpe_cop'),
  s('sensor.mx300_warmepumpe_modulation_zuheizer', 0, '%', null, 'Wärmepumpe Modulation Zuheizer'),
  ...['heute','gestern','aktueller_monat','aktuelles_jahr','seit_inbetriebnahme','vormonat','vorjahr'].map(p =>
    s(`sensor.mx300_warmepumpe_gesamt_arbeitszahl_${p}_berechnet`, 3.2, null, null, `Wärmepumpe Gesamt-Arbeitszahl ${p.replace(/_/g, ' ')} (berechnet)`)),
  s('sensor.mx300_warmepumpe_leistung_zuheizer', 0, 'W', 'power', 'Wärmepumpe Leistung Zuheizer'),
  {id:'select.mx300_warmepumpe_zuheizer', name:'Wärmepumpe Zuheizer', state:'auto', device:'hp', attrs:{options:['auto','off']}},
  ...['heute','monat','gesamt'].map(p => s(`sensor.mx300_warmepumpe_stromverbrauch_elektrischer_zuheizer_${p}`, 0, 'kWh', 'energy', `Wärmepumpe Stromverbrauch elektrischer Zuheizer ${p}`)),
  s('sensor.mx300_heizkreis_1_betriebsstatus', 'Heizen', null, null, 'Heizkreis 1 Betriebsstatus'),
  s('sensor.mx300_warmwasser_betriebsstatus', 'Aus', null, null, 'Warmwasser Betriebsstatus'),
];

test('several candidates on one device: tie-breakers find the clear winner', () => {
  const c = card(crowded), e = r => c.heatPumpEntity(r);
  assert.equal(e('modulation'), 'sensor.mx300_warmepumpe_aktuelle_modulation');
  assert.equal(e('cop'), 'sensor.mx300_warmepumpe_gesamt_arbeitszahl_heute_berechnet');
  assert.equal(e('aux_heater'), 'sensor.mx300_warmepumpe_status_elektrischer_zuheizer');
  assert.equal(e('status'), 'sensor.mx300_warmepumpe_status_kompressor');
  assert.equal(e('power'), 'sensor.mx300_warmepumpe_aktuelle_leistung');
  assert.equal(e('energy_today'), 'sensor.mx300_warmepumpe_strom_heute');
});

test('tie-breakers in English, and no winner stays empty', () => {
  const en = [
    ...english,
    s('sensor.heat_pump_cop_today', 3.4, null, null, 'Heat pump COP today'),
    s('sensor.heat_pump_cop_month', 3.1, null, null, 'Heat pump COP month'),
    s('sensor.heat_pump_backup_heater_modulation', 0, '%', null, 'Heat pump Backup heater modulation'),
    s('sensor.circuit_1_state', 'heating', null, 'enum', 'Heating circuit 1 State', {device:'hp'}),
  ];
  const c = card(en), e = r => c.heatPumpEntity(r);
  assert.equal(e('cop'), 'sensor.heat_pump_cop_today');
  assert.equal(e('modulation'), 'sensor.heat_pump_compressor_speed');
  assert.equal(e('status'), 'sensor.heat_pump_operating_mode');
  const two = card([...english, s('sensor.heat_pump_cop_a', 3, null, null, 'Heat pump COP a'), s('sensor.heat_pump_cop_b', 3, null, null, 'Heat pump COP b')]);
  assert.equal(two.heatPumpEntity('cop'), null);
});

test('COP: an efficiency in % is not taken as COP, a sensor named COP still is', () => {
  const exchanger = s('sensor.heat_pump_heat_exchanger_efficiency', 113.8, '%', null, 'Heat pump Heat exchanger efficiency');
  const auto = list => cardWith(hass(list)).heatPumpAuto('cop');
  assert.equal(auto([...english, exchanger]), null);
  assert.equal(auto([...english, exchanger, s('sensor.heat_pump_cop', 3.7, null, null, 'Heat pump COP')]), 'sensor.heat_pump_cop');
  assert.equal(auto([...english, s('sensor.heat_pump_efficiency', 3.7, null, null, 'Heat pump Efficiency')]), 'sensor.heat_pump_efficiency');
  assert.equal(auto([...english, s('sensor.heat_pump_cop_percent', 370, '%', null, 'Heat pump COP')]), 'sensor.heat_pump_cop_percent');
  const card = cardWith(hass([...english, exchanger]));
  assert.equal(card.heatPumpFits(card.row(exchanger.id), 'number'), true, 'can still be chosen in Settings');
});
