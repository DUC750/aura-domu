// Device card: scenes, scripts and input buttons listed in `switches` or used as an action (`feed`, `clean`, …)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (device, {prefs = {}, ...config} = {}) => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'sensor.printer', name:'Printer', state:'printing'},
    {id:'scene.calm', name:'Calm', state:'unknown'},
    {id:'script.nozzle', name:'Clean nozzle', state:'off'},
    {id:'input_button.feed', name:'Feed cat', state:'unknown'},
    {id:'script.gone', name:'Gone', state:'unavailable'},
    {id:'switch.lamp', name:'Lamp', state:'off'},
    {id:'button.pause', name:'Pause print', state:'unknown'},
    {id:'sensor.washer', name:'Washer', state:'running'},
  ]}), {rooms:[{id:'utility', name:'Utility', devices:[device]}], ...config});
  const base = c.prefs.bind(c), calls = [];
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a.slice(1, 4)))); };
  c.queue = () => {}; c.toast = () => {};
  return {c, calls, html:() => c.deviceCard(device)};
};
const button = (html, id) => html.match(new RegExp(`<button[^>]*data-id="${id.replace('.', '\\.')}"[\\s\\S]*?</button>`))?.[0] || '';
const click = (c, html, id) => {
  const tag = button(html, id), attr = n => tag.match(new RegExp(`data-${n}="([^"]*)"`))?.[1];
  const b = {dataset:{act:attr('act'), id, ...(attr('confirm') ? {confirm:'1'} : {})}, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? b : null}, preventDefault(){}, stopPropagation(){}});
};
const tick = () => new Promise(r => setTimeout(r, 0));
const printer = {type:'printer', name:'Printer', status:'sensor.printer', feed:'input_button.feed',
  switches:[{entity:'scene.calm', name:'Quiet light'}, {entity:'script.nozzle'}, {entity:'script.gone'}, {entity:'switch.lamp', name:'Lamp'}, {entity:'button.pause'}]};

test('scene, script and input_button show as buttons and run once per tap', async () => {
  const {c, calls, html} = setup(printer);
  assert.match(button(html(), 'scene.calm'), /Quiet light/);
  assert.match(button(html(), 'script.nozzle'), /Clean nozzle/, 'without a name the entity name is used');
  assert.match(button(html(), 'input_button.feed'), /Feed/);
  assert.doesNotMatch(button(html(), 'scene.calm'), /disabled/, 'a scene that was never used still works');
  for (const id of ['scene.calm', 'script.nozzle', 'input_button.feed']) click(c, html(), id);
  await tick();
  assert.deepEqual(calls, [
    ['scene', 'turn_on', {entity_id:'scene.calm'}],
    ['script', 'turn_on', {entity_id:'script.nozzle'}],
    ['input_button', 'press', {entity_id:'input_button.feed'}],
  ]);
});

test('an unavailable script is disabled and a view-only one is left out', () => {
  assert.match(button(setup(printer).html(), 'script.gone'), /disabled/);
  assert.equal(button(setup(printer, {prefs:{'script.nozzle':{readonly:true}}}).html(), 'script.nozzle'), '');
});

test('with a confirmation the first tap only asks', async () => {
  const {c, calls, html} = setup(printer, {confirm_toggles:['script.nozzle']});
  click(c, html(), 'script.nozzle');
  await tick();
  assert.deepEqual(calls, []);
  assert.match(button(html(), 'script.nozzle'), /Tap again/);
  click(c, html(), 'script.nozzle');
  await tick();
  assert.deepEqual(calls, [['script', 'turn_on', {entity_id:'script.nozzle'}]]);
  clearTimeout(c.lockArmTimer);
});

test('an appliance shows them too, but not when it is view only', () => {
  const washer = {type:'washer', name:'Washer', status:'sensor.washer', switches:[{entity:'script.nozzle', name:'Remind me'}]};
  assert.match(button(setup(washer).html(), 'script.nozzle'), /Remind me/);
  assert.equal(button(setup(washer, {prefs:{'sensor.washer':{readonly:true}}}).html(), 'script.nozzle'), '');
});

test('switches and buttons stay as they were', () => {
  const html = setup(printer).html();
  assert.match(button(html, 'switch.lamp'), /data-act="toggle"[\s\S]*Lamp/);
  assert.match(button(html, 'button.pause'), /data-act="press"/);
});
