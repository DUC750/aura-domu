// Robot lawn mower (lawn_mower.*): the same card as a robot vacuum, with Mow / Pause / Dock
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const mower = {type:'mower', name:'Mower', entity:'lawn_mower.garden', battery:'sensor.mower_battery', rows:[{entity:'sensor.mower_blades', label:'Blades'}]};
const setup = (state, features = 7) => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'lawn_mower.garden', name:'Mower', state, attrs:{supported_features:features}},
    {id:'sensor.mower_battery', state:'64', attrs:{unit_of_measurement:'%'}},
    {id:'sensor.mower_blades', state:'12', attrs:{unit_of_measurement:'h'}},
    {id:'vacuum.robot', name:'Robot', state:'docked', attrs:{supported_features:8192 + 16 + 4}},
  ]}), {rooms:[{id:'garden', name:'Garden', devices:[mower]}]});
  const calls = [];
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a.slice(1)))); };
  c.queue = () => {};
  return {c, calls, html:c.deviceCard(mower)};
};
const cmds = html => [...html.matchAll(/data-cmd="(\w+)" data-id="lawn_mower\.garden" (disabled)?/g)].map(m => m[1] + (m[2] ? ' off' : ''));
const click = (c, id, cmd) => {
  const b = {dataset:{act:'vacuum', id, cmd}, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? b : null}, preventDefault(){}, stopPropagation(){}});
};

test('state, battery and own rows show on the card', () => {
  const {html} = setup('mowing');
  assert.match(html, /class="tile active"/);
  assert.match(html, /big-value">Mowing</);
  assert.match(html, /Battery<\/span><b>64/);
  assert.match(html, /Blades<\/span><b>12/);
});

test('the buttons follow the state', () => {
  assert.deepEqual(cmds(setup('docked').html), ['start_mowing', 'dock off']);
  assert.deepEqual(cmds(setup('mowing').html), ['pause', 'dock']);
  assert.deepEqual(cmds(setup('paused').html), ['start_mowing', 'dock']);
  assert.deepEqual(cmds(setup('returning').html), ['start_mowing', 'dock off']);
  assert.deepEqual(cmds(setup('error').html), ['start_mowing', 'dock']);
  assert.deepEqual(cmds(setup('unavailable').html), ['start_mowing off', 'dock off']);
});

test('only what the mower supports is shown', () => {
  assert.deepEqual(cmds(setup('docked', 1).html), ['start_mowing']);
  assert.deepEqual(cmds(setup('mowing', 5).html), ['dock']);
});

test('taps call the lawn_mower services; a vacuum keeps its own', () => {
  const {c, calls} = setup('docked');
  for (const cmd of ['start_mowing', 'pause', 'dock']) click(c, 'lawn_mower.garden', cmd);
  click(c, 'vacuum.robot', 'start');
  const no = 'Kosiarka nie przyjęła polecenia.';
  assert.deepEqual(calls, [
    ['lawn_mower', 'start_mowing', {entity_id:'lawn_mower.garden'}, no],
    ['lawn_mower', 'pause', {entity_id:'lawn_mower.garden'}, no],
    ['lawn_mower', 'dock', {entity_id:'lawn_mower.garden'}, no],
    ['vacuum', 'start', {entity_id:'vacuum.robot'}, 'Odkurzacz nie przyjął polecenia.'],
  ]);
});

test('without YAML the mower of an area gets the card', () => {
  const c = cardWith(makeHass({language:'en', areas:[{id:'garden', name:'Garden'}], entities:[
    {id:'lawn_mower.garden', name:'Mower', state:'docked', area:'garden', attrs:{supported_features:7}},
  ]}), {});
  const devices = JSON.parse(JSON.stringify(c.getModel().roomsCfg.flatMap(r => r.devices || [])));
  assert.deepEqual(devices.map(d => [d.type, d.entity]), [['mower', 'lawn_mower.garden']]);
});

test('a mower card whose lawn_mower entity is missing keeps showing its other fields', () => {
  const {c} = setup('docked');
  const html = c.deviceCard({...mower, entity:'lawn_mower.gone', status:'sensor.mower_blades'});
  assert.match(html, /Mower/);
  assert.match(html, /Battery<\/span><b>64/);
  assert.deepEqual(cmds(html), []);
});
