// Moving header pictures: they move only when something happens in the tab, and at rest the plain picture stays
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const areas = [{id:'living', name:'Living'}];
function moves(render, entities, config = {}, prefs) {
  const c = cardWith(makeHass({language:'en', areas, entities}), config), seen = {};
  if (prefs) c.setPrefs(prefs);
  c.setHTML = () => {}; c.queue = () => {}; c.renderPageScene = () => {};
  c.sceneMotion = (key, ...tokens) => { seen[key] = tokens.filter(Boolean); };
  render(c);
  return seen;
}
const player = state => [{id:'media_player.tv', area:'living', state, attrs:{friendly_name:'TV'}}];

test('Media moves only while something plays', () => {
  const run = state => moves(c => c.renderMedia(), player(state)).media;
  assert.deepEqual(run('playing'), ['play']);
  for (const state of ['paused', 'off', 'unavailable']) assert.deepEqual(run(state), [], state);
});

test('People moves when someone is away, not when the place is unknown to Home Assistant', () => {
  const run = (...states) => moves(c => c.renderPersons(), states.map((state, i) => ({id:`person.p${i}`, state, attrs:{friendly_name:`P${i}`}}))).persons;
  assert.deepEqual(run('home', 'not_home'), ['away', 'road']);
  assert.deepEqual(run('home', 'Work'), ['away'], 'at a known place: no dot on the road');
  assert.deepEqual(run('home', 'home'), []);
  assert.deepEqual(run('home', 'unavailable'), []);
});

test('Climate: the fan and the cooling separately; an unavailable device does not move', () => {
  const run = (fan, ac) => moves(c => { c.ui.page = 'climate'; c.renderClimate(c.getModel().rooms.filter(r => r.id !== '__unassigned')); },
    [{id:'fan.desk_fan', area:'living', state:fan, attrs:{friendly_name:'Desk fan'}}, {id:'climate.ac', area:'living', state:ac, attrs:{friendly_name:'AC', hvac_modes:['off','cool'], temperature:22, current_temperature:24}}]).climate;
  assert.deepEqual(run('on', 'cool'), ['fan', 'cool']);
  assert.deepEqual(run('off', 'cool'), ['cool']);
  assert.deepEqual(run('unavailable', 'unavailable'), []);
});

test('Bins: the bin that goes out jumps', () => {
  const c = cardWith(makeHass({language:'en', entities:[]}), {});
  const pick = text => c.binPicture(c.binKind(text));
  assert.equal(pick('Recycling'), 'b1'); assert.equal(pick('Paper'), 'b1');
  assert.equal(pick('Food waste'), 'b2'); assert.equal(pick('Garden waste'), 'b2');
  assert.equal(pick('General waste'), 'b3'); assert.equal(pick('Black bin'), 'b3');
});

test('nothing happens, animations off, or a hidden header: no moving picture and no file to load', () => {
  const {AuraDomu, run} = loadCard(), c = new AuraDomu();
  run('var files = []; var Image = class { set src(v) { files.push(v); this.onload(); } };');
  const files = () => run('files.length');
  c.queue = () => {}; c.animMode = () => 'idle'; c.pageHeroSize = () => 'large';
  assert.equal(c.liveHTML('media', []), '');
  c.animMode = () => 'off'; assert.equal(c.liveHTML('media', ['play']), ''); c.animMode = () => 'idle';
  run('var plain = matchMedia; matchMedia = () => ({matches:true})'); assert.equal(c.liveHTML('media', ['play']), ''); run('matchMedia = plain');
  c.pageHeroSize = () => 'hidden'; assert.equal(c.liveHTML('media', ['play']), ''); c.pageHeroSize = () => 'large';
  assert.equal(files(), 0);
  assert.match(c.liveHTML('media', ['play']), /class="wx-scene illustration scene-live scene-(light|dark)"/);
  c.liveHTML('media', ['play']); assert.equal(files(), 1, 'the file is loaded once');
});

test('every part that moves is on its sheet; F1 has no motion', () => {
  const from = src.indexOf('const SCENE_MOVE = {'), to = src.indexOf('function pageScene(key)', from);
  const {SCENE_MOVE, SCENE_LIVE, sceneLive} = Function(`const headerImage = f => f, SCENE_IMG = new Proxy({}, {get:() => 'x.webp'}), SCENE_IMG_DARK = SCENE_IMG;${src.slice(from, to)};return {SCENE_MOVE, SCENE_LIVE, sceneLive}`)();
  assert.deepEqual(Object.keys(SCENE_LIVE).sort(), Object.keys(SCENE_MOVE).sort());
  assert.ok(!('f1' in SCENE_LIVE));
  const all = ['fan', 'cool', 'clock', 'bell', 'road', 'flow', 'mid', 'any', 'b1', 'b2', 'b3'];
  for (const key of Object.keys(SCENE_LIVE)) for (const theme of ['light', 'dark']) {
    const html = sceneLive(key, theme, all), [w, h] = SCENE_MOVE[key].sheet;
    assert.doesNotMatch(html, /NaN|undefined/);
    for (const [name, [,, tw, th, x, y]] of Object.entries(SCENE_MOVE[key].tiles)) assert.ok(x + tw <= w && y + th <= h, `${key} ${name}`);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, name] of html.matchAll(/animation:(mv-[a-z]+)/g)) assert.ok(src.includes(`@keyframes ${name}{`), name);
    // dark parts come from the lower half of the sheet and are moved to the place they have in the dark picture
    if (theme === 'light') assert.match(html, /<g transform="translate\(0\)">/);
  }
});

test('Security moves only when an alarm is armed or the home has a protection mode switched on', () => {
  const run = (config, entities) => {
    const c = cardWith(makeHass({language:'en', areas, entities}), {security_page:config}), seen = [];
    c.setHTML = () => {}; c.queue = () => {}; c.liveHTML = (key, tokens) => { seen.push(...tokens); return ''; };
    c.renderSecurity(c.getModel().rows);
    return seen;
  };
  const guard = state => run({guard:'select.guard', windows:[{entity:'binary_sensor.window'}]}, [{id:'select.guard', state, attrs:{options:['Home', 'Away', 'Disarmed']}}, {id:'binary_sensor.window', state:'off', attrs:{device_class:'window'}}]);
  assert.deepEqual(guard('Away'), ['armed']); assert.deepEqual(guard('Disarmed'), []); assert.deepEqual(guard('unavailable'), []);
  const alarm = state => run({alarm:'alarm_control_panel.home'}, [{id:'alarm_control_panel.home', state, attrs:{}}]);
  assert.deepEqual(alarm('armed_away'), ['armed']); assert.deepEqual(alarm('disarmed'), []); assert.deepEqual(alarm('unavailable'), []);
});

test('Energy: the plain picture moves while the home takes power, not at 0 W, without a reading or beside the live picture', () => {
  const run = (state, more = [], config = {}) => moves(c => { const nodes = {}; c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'sensor.grid_energy'}], device_consumption:[]}; c.fillDiagram = () => {}; c.$ = selector => nodes[selector] ??= {}; c.renderEnergy(c.getModel().rows); },
    [{id:'sensor.demand', state, attrs:{unit_of_measurement:'W', device_class:'power'}}, ...more], {energy_page:{power:'sensor.demand', ...config.page}, ...config}).energy;
  assert.deepEqual(run('520'), ['flow', 'slow']);
  assert.deepEqual(run('1500'), ['flow', 'mid']);
  assert.deepEqual(run('3000'), ['flow', 'fast']);
  for (const state of ['0', '-300', 'unavailable', 'unknown']) assert.deepEqual(run(state), [], state);
  const plug = [{id:'sensor.heater', state:'200', attrs:{unit_of_measurement:'W', device_class:'power', friendly_name:'Heater'}}];
  assert.deepEqual(run('520', plug, {page:{flow_devices:['sensor.heater']}}), [], 'the live picture has its own motion');
});

test('Energy: with solar or a battery only power taken from the grid moves; the pace has a margin', () => {
  const c = cardWith(makeHass({language:'en', entities:[]}), {}), now = grid => ({home:500, grid, src:{solar:[{}], battery:[]}});
  assert.deepEqual([...c.gridFlow(null, now(0))], []);
  assert.deepEqual([...c.gridFlow(null, now(-900))], []);
  assert.deepEqual([...c.gridFlow(null, now(null))], []);
  const pace = [990, 1010, 950, 840].map(w => c.gridFlow(null, now(w))[1]);
  assert.deepEqual(pace, ['slow', 'mid', 'mid', 'slow']);
});

test('Energy: no file of its own, the picture of the tab is enough', () => {
  const {AuraDomu, run} = loadCard(), c = new AuraDomu();
  run('var files = []; var Image = class { set src(v) { files.push(v); this.onload(); } };');
  c.queue = () => {}; c.animMode = () => 'idle'; c.pageHeroSize = () => 'large';
  assert.match(c.liveHTML('energy', ['flow', 'slow']), /data-live="energy (light|dark) flow slow"/);
  assert.equal(run('files.length'), 1);
  assert.ok(!run('files[0]').includes('undefined'));
});
