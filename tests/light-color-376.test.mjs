// #376: barwa bieli i kolor w okienku światła, tylko dla świateł, które je obsługują
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const entities = () => [
  {id:'light.strip', name:'Strip', state:'on', attrs:{brightness:128, supported_color_modes:['color_temp','hs'], color_mode:'hs', hs_color:[221, 80], min_color_temp_kelvin:2200, max_color_temp_kelvin:6500, color_temp_kelvin:null}},
  {id:'light.white', name:'White', state:'on', attrs:{brightness:128, supported_color_modes:['color_temp'], color_mode:'color_temp', color_temp_kelvin:2700, min_color_temp_kelvin:2700, max_color_temp_kelvin:6500}},
  {id:'light.rgbw', name:'RGBW', state:'off', attrs:{supported_color_modes:['rgbw']}},
  {id:'light.plain', name:'Plain', state:'on', attrs:{brightness:128, supported_color_modes:['brightness']}},
];
const setup = (prefs = {}) => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), {});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  const calls = [];
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); };
  c.queue = () => {};
  return {c, calls};
};
const controls = (c, id) => String(c.genericParts(c.row(id)).controls || '');
const click = (c, dataset) => {
  const button = {dataset, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
};
const tick = () => new Promise(r => setTimeout(r, 0));

test('a colour light gets the white temperature slider, the colour slider and colour buttons', () => {
  const {c} = setup();
  const out = controls(c, 'light.strip');
  assert.match(out, /class="ct" type="range" min="2200" max="6500" step="50" value="4350" data-id="light.strip"/);
  assert.match(out, /class="hue" type="range" min="0" max="359" step="1" value="221"/);
  assert.equal([...out.matchAll(/data-act="light-hue"/g)].length, 6);
  // odcień 221 ≈ niebieski (220): ten przycisk jest zaznaczony
  assert.match(out, /data-val="220" style="--sw:hsl\(220 90% 55%\)" aria-pressed="true" aria-label="Blue"/);
  assert.match(out, /aria-label="Red"/);
});

test('a white-only light gets only the temperature slider; simple, switched-off and view-only lights get none', () => {
  const {c} = setup({'light.strip':{readonly:true}});
  const white = controls(c, 'light.white');
  assert.match(white, /class="ct"[^>]*value="2700"/);
  assert.doesNotMatch(white, /class="hue"|light-swatches/);
  assert.doesNotMatch(controls(c, 'light.plain'), /class="ct"|class="hue"/);
  assert.doesNotMatch(controls(c, 'light.rgbw'), /class="ct"|class="hue"/);
  assert.doesNotMatch(controls(c, 'light.strip'), /class="ct"|class="hue"/);
});

test('sliders and colour buttons call light.turn_on with kelvin or hue', async () => {
  const {c, calls} = setup();
  c.lightColor('light.strip', {color_temp_kelvin:3000});
  click(c, {act:'light-hue', id:'light.strip', val:'120'});
  click(c, {act:'light-hue', id:'light.strip', val:'77'}); // spoza listy gotowych kolorów: nic
  await tick();
  assert.deepEqual(calls.map(a => a.slice(1, 4)), [
    ['light', 'turn_on', {entity_id:'light.strip', color_temp_kelvin:3000}],
    ['light', 'turn_on', {entity_id:'light.strip', hs_color:[120, 100]}],
  ]);
});

test('a view-only light never gets a colour command', async () => {
  const {c, calls} = setup({'light.strip':{readonly:true}});
  click(c, {act:'light-hue', id:'light.strip', val:'0'});
  await c.lightColor('light.strip', {hs_color:[0, 100]});
  assert.equal(calls.length, 0);
});
