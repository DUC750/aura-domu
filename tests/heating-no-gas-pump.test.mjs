// #39: heating without gas (oil, pellets, heat pump) and circuits that follow the circulation pump.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const trv = (id, attrs = {}) => ({id, name:id, state:'heat', attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const bin = (id, state) => ({id, name:id, state, attrs:{}});
function render(entities, heating, setup = () => {}) {
  const c = cardWith(makeHass({entities:[trv('climate.main', {hvac_action:'heating'}), ...entities]}), {heating_page:{source:'climate.main', ...heating}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null}); c.queue = () => {};
  setup(c);
  c.renderHeating();
  return {c, body:html['#heating-body']};
}

test('no gas meter and no gas in the HA energy settings: the "Gas today" tile is hidden', () => {
  const {body} = render([], {});
  assert.doesNotMatch(body, /Gaz dziś/);
  assert.match(body, /class="heat-foot no-gas"/);
});

test('gas from the card config is shown as before', () => {
  const {body} = render([{id:'sensor.gas_today', name:'Gas', state:'4.2', attrs:{unit_of_measurement:'kWh'}}], {gas_kwh:'sensor.gas_today'});
  assert.match(body, /class="heat-foot"/);
  assert.match(body, /Gaz dziś<\/span><div class="card-body"><span class="big-value">4[.,]2/);
});

test('gas from the HA energy settings fills the tile when the card has no gas entity', () => {
  const {body} = render([], {}, c => {
    c.energyExtras = () => ({gas:['sensor.gas_meter'], devices:[]});
    c.loadEnergyDay = async () => {};
    c.gasUnits = {'sensor.gas_meter':'kWh'};
    c.energyDayFor = c.dayKey(Date.now()); c.energyDay = {'sensor.gas_meter':3.5};
  });
  assert.match(body, /Gaz dziś<\/span><div class="card-body"><span class="big-value">3[.,]5/);
});

test('with a pump set, circuits follow the pump, not the cycling burner', () => {
  const rooms = [{name:'Living', climate:'climate.a'}, {name:'Kitchen', climate:'climate.b'}];
  const ents = burner => [bin('binary_sensor.burner', burner), bin('binary_sensor.pump', 'on'), trv('climate.a', {hvac_action:'heating'}), trv('climate.b')];
  for (const burner of ['on', 'off']) {
    const {c, body} = render(ents(burner), {boiler:'binary_sensor.burner', pump:'binary_sensor.pump', rooms});
    const states = c.heatRooms().map(r => c.heatRoomState(r));
    assert.deepEqual(states.map(x => x.flow), [true, false], `burner ${burner}`);
    assert.match(body, /Aktywne obiegi<\/span><b>1 \/ 2/);
  }
  const {c} = render([bin('binary_sensor.burner', 'on'), bin('binary_sensor.pump', 'off'), trv('climate.a', {hvac_action:'heating'})],
    {boiler:'binary_sensor.burner', pump:'binary_sensor.pump', rooms:[{name:'Living', climate:'climate.a'}]});
  assert.equal(c.heatRoomState({climate:'climate.a'}).flow, false);
});

test('without a pump (or pump unavailable) circuits follow the burner as before', () => {
  const rooms = [{name:'Living', climate:'climate.a'}];
  for (const extra of [[], [bin('binary_sensor.pump', 'unavailable')]]) {
    const pump = extra.length ? {pump:'binary_sensor.pump'} : {};
    for (const [burner, flow] of [['on', true], ['off', false]]) {
      const {c} = render([bin('binary_sensor.burner', burner), trv('climate.a', {hvac_action:'heating'}), ...extra], {boiler:'binary_sensor.burner', rooms, ...pump});
      assert.equal(c.heatRoomState(rooms[0]).flow, flow, `burner ${burner} ${extra.length ? 'pump unavailable' : 'no pump'}`);
    }
  }
});

const pumps = [
  {entity:'binary_sensor.pump_hc1', name:'Radiators'},
  {entity:'binary_sensor.pump_hc2', name:'Underfloor'}
];
const circuits = [
  {name:'Living', climate:'climate.a', pump:pumps[0].entity},
  {name:'Kitchen', climate:'climate.b', pump:pumps[1].entity},
  {name:'Office', climate:'climate.c'}
];
const demand = circuits.map(room => trv(room.climate, {hvac_action:'heating'}));

test('mapped rooms follow their own pump while unmapped rooms use the legacy pump', () => {
  for (const [first, second] of [['on','off'], ['off','on']]) {
    const {c, body} = render([
      ...demand, bin('binary_sensor.burner', 'on'), bin('binary_sensor.pump', 'off'),
      bin(pumps[0].entity, first), bin(pumps[1].entity, second)
    ], {boiler:'binary_sensor.burner', pump:'binary_sensor.pump', pumps, rooms:circuits});
    assert.deepEqual(c.heatRooms().map(r => c.heatRoomState(r).flow), [first === 'on', second === 'on', false]);
    assert.match(body, /Aktywne obiegi<\/span><b>1 \/ 3/);
    assert.match(body, /Radiators<\/span><b>(pracuje|stop)<\/b>/);
    assert.match(body, /Underfloor<\/span><b>(pracuje|stop)<\/b>/);
  }
});

test('missing and unavailable mapped pumps do not report flow despite thermostat demand', () => {
  const {c, body} = render([...demand, bin('binary_sensor.burner', 'on'), bin(pumps[1].entity, 'unavailable')],
    {boiler:'binary_sensor.burner', pumps, rooms:circuits});
  const states = c.heatRooms().map(r => c.heatRoomState(r));
  assert.deepEqual(states.map(x => x.wants), [true, true, true]);
  assert.deepEqual(states.map(x => x.flow), [false, false, true]);
  assert.match(body, /Radiators<\/span><b>Brak odczytu<\/b>/);
  assert.match(body, /Underfloor<\/span><b>Brak odczytu<\/b>/);
});

test('incomplete pump lists keep single-pump behavior', () => {
  for (const incomplete of [[pumps[0]], [pumps[0], pumps[0]]]) {
    const {c, body} = render([...demand, bin(pumps[0].entity, 'off'), bin('binary_sensor.pump', 'on')],
      {pump:'binary_sensor.pump', pumps:incomplete, rooms:circuits});
    assert.deepEqual(c.heatRooms().map(r => c.heatRoomState(r).flow), [true, true, true]);
    assert.doesNotMatch(body, /Radiators<\/span>/);
  }
});

test('rooms-only heating summary lists active rooms by mapped pump and thermostat demand', () => {
  const {c, body} = render([...demand, bin(pumps[0].entity, 'off'), bin(pumps[1].entity, 'on')],
    {system:'rooms', pumps, rooms:circuits});
  assert.deepEqual(c.heatRooms().map(r => c.heatRoomState(r).flow), [false, true, true]);
  assert.match(body, /Pokoje grzeją<\/span><b>Kitchen, Office<\/b>/);
});
