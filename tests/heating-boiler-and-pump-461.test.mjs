// #461 a gas boiler and a heat pump in one home: two equal cards, off by default, all sensors chosen in Settings
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const thermo = (id, attrs = {}, state = 'heat') => ({id, name:id, state, attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const s = (id, state, unit, dc, name = id) => ({id, name, state:String(state), attrs:{...(unit ? {unit_of_measurement:unit} : {}), ...(dc ? {device_class:dc} : {})}});
const PICKS = {heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.viessmann', heat_pump_climate:'climate.lg', heat_pump_power:'sensor.lg_power', heat_pump_on_w:'150',
  heat_pump_energy_today:'sensor.lg_today', heat_boiler_burner:'binary_sensor.burner', heat_boiler_modulation:'sensor.burner_modulation', heat_boiler_temp:'sensor.boiler_temp', heat_boiler_gas_today:'sensor.gas_today'};
const home = ({watts = 1450, burner = 'off', lg = {}, lgState = 'off', ui = PICKS, page = {}} = {}) => {
  const c = cardWith(makeHass({entities:[
    thermo('climate.viessmann', {current_temperature:21.4}), thermo('climate.lg', {current_temperature:21.6, temperature:22, ...lg}, lgState), thermo('climate.a'),
    {id:'binary_sensor.burner', name:'Brenner', state:burner, attrs:{}}, s('sensor.burner_modulation', 0, '%'), s('sensor.boiler_temp', 38, '°C', 'temperature'), s('sensor.gas_today', 18.8, 'kWh', 'energy'),
    s('sensor.lg_power', watts, 'W', 'power'), s('sensor.lg_today', 6.2, 'kWh', 'energy')]}),
    {heating_page:{source:'climate.viessmann', rooms:[{name:'Living', climate:'climate.a'}], ...page}});
  c.setPrefs(p => { Object.assign(p.ui, ui); });
  return c;
};
function body(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return html['#heating-body'];
}
const cards = c => c.heatPairCards(c.heatPumpNow());

test('without the choice nothing changes: the heat pump stands in for the boiler', () => {
  const c = home({ui:{heat_pump:'on', heat_pump_power:'sensor.lg_power'}});
  assert.equal(c.heatBoth(), false);
  assert.equal(c.heatBoilerId(), 'sensor.lg_power');
  assert.doesNotMatch(body(c), /src-pair/);
  assert.match(body(c), /Praca pompy ciepła dziś/);
});

test('both: each source has its own state, target and readings', () => {
  const c = home(), html = body(c), [boiler, pump] = cards(c);
  assert.match(html, /src-pair/);
  assert.doesNotMatch(html, /wide-tile heatpump|Praca pompy ciepła dziś|Praca kotła dziś/);
  assert.equal(c.heatBoilerId(), 'binary_sensor.burner');
  assert.match(boiler.html, /Kocioł gazowy[\s\S]*Czuwa[\s\S]*stan wg: palnik/);
  assert.match(boiler.html, /Temperatura kotła<\/span><b>38/);
  assert.match(boiler.html, /Gaz dziś<\/span><b>18,8 kWh/);
  assert.match(pump.html, /Grzeje[\s\S]*stan wg: pobór prądu 1\s?450 W/);
  assert.match(pump.html, /Prąd dziś<\/span><b>6,2 kWh/);
  assert.ok(pump.busy && !boiler.busy);
});

test('the chosen power decides, also when the cloud still says off', () => {
  assert.equal(home({watts:151}).heatPumpNow().on, true);
  assert.equal(home({watts:149, lgState:'heat', lg:{hvac_action:'heating'}}).heatPumpNow().on, false);
  const lost = home({watts:'unavailable'}).heatPumpNow();
  assert.deepEqual([lost.on, lost.unk, lost.word], [false, true, 'Brak odczytu']);
  assert.equal(home({lgState:'cool', lg:{hvac_action:'cooling'}}).heatPumpNow().word, 'Chłodzi');
  const {heat_pump_power, ...rest} = PICKS;
  assert.equal(home({ui:{...rest, heat_pump_power:'none'}, lgState:'heat', lg:{hvac_action:'heating'}}).heatPumpNow().on, true);
});

test('− and + of each card belong to its own thermostat; an off thermostat cannot be changed', () => {
  const [boiler, pump] = cards(home({lgState:'heat'}));
  assert.match(boiler.html, /data-act="temp" data-step="1" data-id="climate.viessmann"/);
  assert.match(pump.html, /data-act="temp" data-step="-1" data-id="climate.lg"[^>]*aria-label="[^"]*Pompa ciepła" >/);
  assert.match(cards(home({lgState:'off'}))[1].html, /data-id="climate.lg"[^>]*disabled/);
});

test('the same thermostat is not used for both, and a boiler without a burner sensor never reads the heat pump power', () => {
  const {heat_boiler_burner, ...rest} = PICKS, c = home({ui:{...rest, heat_pump_climate:'climate.viessmann'}});
  assert.equal(c.heatPumpClimate(), null);
  assert.equal(c.heatBoilerId(), 'climate.viessmann');
  assert.equal(c.heatOn(), false);
});

test('the limit also works with a heat pump alone, over boiler_on_power from YAML', () => {
  const c = home({watts:120, page:{boiler_on_power:100}, ui:{heat_pump:'on', heat_pump_power:'sensor.lg_power', heat_pump_on_w:'150'}});
  assert.equal(c.heatOnMin(), 150);
  assert.equal(c.heatOn(), false);
});

test('today of the heat pump counts only above the limit', async () => {
  const c = home(), day = new Date(); day.setHours(0,0,0,0);
  const a = {unit_of_measurement:'W'}, at = m => (day.getTime() + m * 60000) / 1000;
  c._hass.callWS = async () => ({'sensor.lg_power':[{s:'20',a, lu:at(0)},{s:'1400',a, lu:at(1)},{s:'100',a, lu:at(3)}]});
  assert.equal(await c.heatRunToday('sensor.lg_power', 150), 120000);
});

test('Settings: the choice, both thermostats and the boiler sensors; bad values are dropped', () => {
  const t = home().heatPumpTile();
  assert.match(t, /data-act="heat-pair" data-mode="both" aria-pressed="true"/);
  for (const id of ['heat_pump_climate','heat_pump_on_w','heat_source','heat_boiler_burner','heat_boiler_modulation','heat_boiler_temp','heat_boiler_hot_water','heat_boiler_gas_today']) assert.match(t, new RegExp(`data-id="${id}"`));
  const c = home({ui:{heat_pump:'on'}});
  assert.doesNotMatch(c.heatPumpTile(), /heat_boiler_/);
  c.click({target:{closest:() => ({dataset:{act:'heat-pair', mode:'both'}, setAttribute() {}})}});
  assert.equal(c.prefs().ui.heat_pump_boiler, 'both');
  c.click({target:{closest:() => ({dataset:{act:'heat-pair', mode:'one'}, setAttribute() {}})}});
  assert.equal(c.prefs().ui.heat_pump_boiler, undefined);
});

test('an open valve gets heat from either source, and waits only when both stand still', () => {
  const note = (watts, burner) => { const c = home({watts, burner}); c.heatValve = () => 45; return c.heatRoomState(c.heatRooms()[0]).note; };
  assert.match(note(1450, 'off'), /grzeje/);
  assert.match(note(0, 'on'), /grzeje/);
  assert.match(note(0, 'off'), /czeka na kocioł/);
});

test('“both” with the heat pump as the boiler thermostat: no boiler is drawn, only the pump', () => {
  const ui = {heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.lg', heat_pump_climate:'climate.lg'};
  const c = home({ui});
  assert.equal(c.heatPair(), false);
  assert.equal(c.heatPumpOnly(), true);
  const html = body(c);
  assert.doesNotMatch(html, /src-pair|Kocioł/);
  assert.match(html, /hp-art/);
  // the choice stays visible in Settings, and a burner means a real boiler
  assert.match(c.heatPumpTile(), /data-act="heat-pair" data-mode="both" aria-pressed="true"/);
  assert.equal(home({ui:{...ui, heat_boiler_burner:'binary_sensor.burner'}}).heatPair(), true);
});

test('a pump with no sensor of its work shows a hint, not a lost reading', () => {
  const c = home({ui:{heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.viessmann'}}), now = c.heatPumpNow();
  assert.deepEqual([now.unk, now.word], [false, '']);
  const pump = cards(c)[1].html;
  assert.match(pump, /Wybierz czujniki pompy ciepła w Ustawieniach/);
  assert.doesNotMatch(pump, /Brak odczytu/);
  assert.equal(home({watts:'unavailable'}).heatPumpNow().word, 'Brak odczytu');
});

test('“both”: the thermostat of the device that also heats the tank is the pump, not a boiler', () => {
  const pair = device => { const c = cardWith(makeHass({devices:[{id:'hp',name:'Pump'},{id:'gas',name:'Gas'}],entities:[{...thermo('climate.zone'), device},
    {id:'water_heater.tank', device:'hp', name:'Tank', state:'heat_pump', attrs:{current_temperature:49, temperature:50}}]}), {heating_page:{source:'climate.zone', rooms:[]}});
    c.setPrefs(p => { Object.assign(p.ui, {heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.zone', heat_pump_hot_water:'water_heater.tank'}); }); return c.heatPair(); };
  assert.deepEqual([pair('hp'), pair('gas')], [false, true]);
});

test('no sensor of the pump: the bar at the top says nothing about it; a lost direction sensor is a lost reading', () => {
  assert.doesNotMatch(body(home({ui:{heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.viessmann'}})), /Pompa ciepła: /);
  assert.match(body(home()), /Pompa ciepła: grzeje/);
  const now = state => { const c = cardWith(makeHass({entities:[thermo('climate.viessmann'), s('sensor.aquarea_direction', state)]}), {heating_page:{source:'climate.viessmann', rooms:[]}});
    c.setPrefs(p => { Object.assign(p.ui, {heat_pump:'on', heat_pump_boiler:'both', heat_source:'climate.viessmann', heat_pump_dhw_valve:'sensor.aquarea_direction'}); }); return c.heatPumpNow(); };
  assert.equal(now('unavailable').word, 'Brak odczytu');
  assert.equal(now('Water').on, true);
});
