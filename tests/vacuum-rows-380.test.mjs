// #380: karta robota pokazuje `filter`, `water_full` i własne wiersze `rows` jak inne karty urządzeń
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const robot = {type:'vacuum', name:'Robot', entity:'vacuum.robot', battery:'sensor.robot_battery', filter:'sensor.robot_filter_life', water_full:'binary_sensor.robot_water',
  rows:[{entity:'sensor.robot_brush', label:'Main brush'}, {entity:'sensor.robot_count', label:'Total cleanings'}, {entity:'sensor.robot_area'}, {entity:'sensor.robot_gone', label:'Gone'}]};
const setup = (device = robot) => {
  const hass = makeHass({language:'en', entities:[
    {id:'vacuum.robot', state:'docked', attrs:{supported_features:8192 + 16 + 4}},
    {id:'sensor.robot_battery', state:'88', attrs:{unit_of_measurement:'%'}},
    {id:'sensor.robot_filter_life', state:'72', attrs:{unit_of_measurement:'%'}},
    {id:'binary_sensor.robot_water', state:'off'},
    {id:'sensor.robot_brush', state:'40', attrs:{unit_of_measurement:'%'}},
    {id:'sensor.robot_count', state:'153'},
    {id:'sensor.robot_area', name:'Cleaned area', state:'512', attrs:{unit_of_measurement:'m²'}},
    {id:'sensor.robot_gone', state:'unavailable'},
  ]});
  const c = cardWith(hass, {rooms:[{id:'utility', name:'Utility', devices:[device]}]});
  return c.vacuumCard(device);
};

test('filter, water tank and own rows show on the robot card with labels', () => {
  const out = setup();
  assert.match(out, /Battery<\/span><b>88/);
  assert.match(out, /Filter<\/span><b>72/);
  assert.match(out, /Water tank<\/span><b>OK/);
  assert.match(out, /Main brush<\/span><b>40/);
  assert.match(out, /Total cleanings<\/span><b>153/);
  assert.match(out, /Cleaned area<\/span><b>512/);
  assert.doesNotMatch(out, /Gone/, 'an unavailable row is left out');
  // przyciski bez zmian
  assert.match(out, /data-cmd="start"/);
  assert.match(out, /data-cmd="return_to_base"/);
});

test('without extra fields the card stays as before', () => {
  const out = setup({type:'vacuum', name:'Robot', entity:'vacuum.robot', battery:'sensor.robot_battery'});
  assert.equal((out.match(/<div><span>/g) || []).length, 1);
});
