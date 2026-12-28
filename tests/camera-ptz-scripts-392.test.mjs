// #392: a camera moved by the owner's scripts: hold to move, release to stop, saved positions
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const CAM = 'camera.gate', plain = v => JSON.parse(JSON.stringify(v)), wait = ms => new Promise(r => setTimeout(r, ms));
const full = {move:'script.move', stop:'script.stop', preset:'script.preset'};
const setup = (ptz = full, fields = {}) => {
  const hass = makeHass({language:'en', entities:[
    {id:CAM, name:'Gate', state:'idle', attrs:{entity_picture:'/x'}}, {id:'camera.yard', name:'Yard', state:'idle', attrs:{entity_picture:'/y'}},
    ...['move', 'stop', 'preset', 'left', 'right'].map(n => ({id:`script.${n}`, name:`Cam ${n}`, state:'off'})), {id:'light.lamp', name:'Lamp', state:'off'}]});
  hass.services = {...hass.services, script:Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, {fields:f}]))};
  const c = cardWith(hass); c.sent = [];
  c._hass.callService = async (d, s, data) => { c.sent.push(plain([d, s, data.entity_id, data.variables])); };
  c.queue = () => {}; c.toast = t => { c.toasted = t; };
  if (ptz) c.setCamPtz(CAM, o => Object.assign(o, ptz));
  return c;
};
const names = c => c.sent.map(x => x[2]);
const btn = val => { const b = {dataset:{act:'cam-move', id:CAM, val}, closest:s => ['button', '[data-hold]'].includes(s) ? b : null, matches:() => false}; return b; };
const down = (c, val, pointerId = 1) => c.camPointerStart({target:btn(val), pointerId, isPrimary:true, button:0});
const up = (c, pointerId = 1) => c.camPointerEnd({pointerId});
const click = (c, val) => c.click({target:btn(val), detail:1, preventDefault(){}, stopPropagation(){}});

test('nothing changes for a camera without scripts', () => {
  const c = setup(null);
  assert.equal(c.cameraParts(c.row(CAM)).controls, undefined);
  assert.equal(c.camScripts(CAM), null);
});

test('the window shows arrows, Stop and the saved positions; no zoom unless the script has it', () => {
  const html = setup().cameraParts(setup().row(CAM)).controls;
  assert.deepEqual([...html.matchAll(/data-act="cam-move"[^>]*data-val="(\w+)"/g)].map(m => m[1]), ['left', 'up', 'stop', 'down', 'right']);
  assert.equal(html.split(' data-hold').length - 1, 4);
  assert.deepEqual([...html.matchAll(/data-act="cam-preset"[^>]*data-val="(\d)"/g)].map(m => m[1]), ['1', '2', '3']);
  assert.ok(setup(full, {move:{zoom:{}}}).camScripts(CAM).in);
});

test('hold moves until release, then stops once; the click after it sends nothing', async () => {
  const c = setup();
  down(c, 'left'); await wait(400);
  assert.deepEqual(c.sent, [['script', 'turn_on', 'script.move', {pan:-50, tilt:0, zoom:0, direction:'left'}]]);
  up(c, 2); await wait(5); assert.equal(c.sent.length, 1, 'another finger does not stop it');
  up(c); click(c, 'left'); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop']);
  assert.deepEqual(c.sent[1][3], {pan:0, tilt:0, zoom:0, direction:'stop'});
});

test('a quick tap still moves for a moment before Stop, and Stop never comes first', async () => {
  const c = setup(); let ack;
  c._hass.callService = (d, s, data) => { c.sent.push([d, s, data.entity_id]); return data.entity_id === 'script.move' ? new Promise(r => { ack = r; }) : Promise.resolve(); };
  down(c, 'up'); up(c); await wait(20);
  assert.deepEqual(names(c), ['script.move']);
  const at = Date.now(); ack(); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop']);
  assert.ok(Date.now() - at >= 280);
});

test('the next arrow waits for the Stop of the previous one', async () => {
  const c = setup();
  down(c, 'left'); up(c); down(c, 'up', 3); down(c, 'down', 4); up(c, 4); await wait(400);
  assert.deepEqual(names(c), ['script.move', 'script.stop', 'script.move']);
  assert.equal(c.sent[2][3].direction, 'up');
  up(c, 3); await c.camJob;
  assert.equal(names(c).at(-1), 'script.stop');
});

test('closing the window or losing focus stops the camera', async () => {
  const c = setup();
  down(c, 'right'); await wait(5); c.camHoldEnd(); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop']);
});

test('Stop is sent also after a failed start, tried twice, and a failure is shown', async () => {
  const c = setup();
  c._hass.callService = async (d, s, data) => { c.sent.push([d, s, data.entity_id]); throw new Error('x'); };
  down(c, 'left'); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop', 'script.stop']);
  assert.match(c.toasted, /Tap Stop|Stuknij Zatrzymaj/);
});

test('keyboard: key down moves, key up stops, repeats are ignored', async () => {
  const c = setup(), key = (type, repeat = false) => c.camKey({type, key:'Enter', repeat, target:btn('down'), preventDefault(){}});
  key('keydown'); key('keydown', true); await wait(5); key('keyup'); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop']);
});

test('a click alone (screen reader) is one short step; the Stop button stops', async () => {
  const c = setup();
  click(c, 'left'); await c.camJob;
  assert.deepEqual(names(c), ['script.move', 'script.stop']);
  click(c, 'stop'); await wait(5);
  assert.equal(names(c).at(-1), 'script.stop');
});

test('without a stop script one tap runs the movement script once', async () => {
  const c = setup({move:'script.move'});
  assert.doesNotMatch(c.camMovesHTML(CAM), /data-hold/);
  down(c, 'left'); up(c); click(c, 'left'); await wait(5);
  assert.deepEqual(names(c), ['script.move']);
});

test('own script fields: other names, range and a list of directions', () => {
  const c = setup(full, {move:{x:{selector:{number:{min:-1, max:1}}}, y:{}, direction:{selector:{select:{options:['LEFT', 'RIGHT', 'UP', 'DOWN']}}}}, preset:{preset_id:{selector:{select:{options:['1', '2']}}}}});
  const v = plain(c.camVars('script.move', {move:'left', speed:100}));
  assert.equal(v.x, -1); assert.equal(v.pan, -100); assert.equal(v.y, 0); assert.equal(v.direction, 'LEFT');
  assert.deepEqual(plain(c.camVars('script.preset', {preset:2})), {preset:2, preset_id:'2'});
});

test('one script per direction', async () => {
  const c = setup({split:true, left:'script.left', right:'script.right', stop:'script.stop', move:'script.move'});
  assert.deepEqual(plain(c.camScripts(CAM)), {left:'script.left', right:'script.right', stop:'script.stop'});
  down(c, 'right'); up(c); await c.camJob;
  assert.deepEqual(names(c), ['script.right', 'script.stop']);
});

test('saved positions send their number, only within the chosen count', async () => {
  const c = setup({...full, count:2});
  await c.camPreset(CAM, 2); await c.camPreset(CAM, 3); await c.camPreset(CAM, 0);
  assert.deepEqual(c.sent, [['script', 'turn_on', 'script.preset', {preset:2}]]);
});

test('view-only camera or script, no connection: nothing is sent', async () => {
  for (const id of [CAM, 'script.move']) { const c = setup(); c.editEntity(id, o => { o.readonly = true; }); down(c, 'left'); up(c); await wait(5); assert.equal(c.sent.length, 0, id); }
  const c = setup(); c._hass.connected = false; down(c, 'left'); up(c); await c.camPreset(CAM, 1);
  assert.equal(c.sent.length, 0);
});

test('Settings: only scripts can be chosen, the choice survives a backup, bad values are dropped', () => {
  const c = setup(null), p = c.pickOptions('camptz', `${CAM}|move`);
  assert.ok(p.options.every(([v]) => !v || v.startsWith('script.')));
  p.apply('script.move'); c.pickOptions('camptz', `${CAM}|stop`).apply('script.stop');
  assert.deepEqual(plain(c.camPtz(CAM)), {move:'script.move', stop:'script.stop'});
  assert.deepEqual(plain(c.camPtz('camera.yard')), {});
  assert.match(c.camPtzTile(), /data-pick="camptz" data-id="camera.gate\|move"/);
  const r = cardWith(setup(null)._hass); r.toast = () => {}; r.queue = () => {};
  assert.equal(r.importPrefs(c.backupText()), true);
  assert.deepEqual(plain(r.camPtz(CAM)), {move:'script.move', stop:'script.stop'});
  c.pickOptions('camptz', `${CAM}|move`).apply(''); c.pickOptions('camptz', `${CAM}|stop`).apply('');
  assert.deepEqual(plain(c.camPtz(CAM)), {});
  c.setPrefs(q => { q.entities[CAM] = {ptz:{move:'light.lamp'}}; });
  assert.deepEqual(plain(c.camPtz(CAM)), {});
});

test('a camera you can move uses the live player on its own when it has a stream; the choice in Settings still wins', () => {
  const stream = c => { c._hass.states[CAM].attributes.supported_features = 2; c.getModel?.(); return c; };
  assert.equal(setup().camPlayer(CAM), false, 'no stream in Home Assistant: the ordinary picture stays');
  assert.equal(stream(setup(null)).camPlayer(CAM), false, 'a camera that cannot move stays as before');
  const c = stream(setup());
  assert.equal(c.camPlayer(CAM), true);
  assert.match(c.popCamera(c.row(CAM)), /data-player="camera\.gate"/);
  c.setCamPlayer(CAM, 'no');
  assert.equal(c.camPlayer(CAM), false);
  c.setCamPlayer(CAM, '');
  assert.equal(c.camPlayer(CAM), true);
});
