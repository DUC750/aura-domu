// #413 #392: arrows in the camera window, from the movement buttons of the camera's own device
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const btn = (id, name, o = {}) => ({id:`button.${id}`, name, state:'unknown', device:'cam', ...o});
// the device of a hass-aarlo camera, as shown in #413
const arlo = [btn('e3_garage_ptz_pan_left', 'E3 Garage PTZ Pan left'), btn('e3_garage_ptz_pan_right', 'E3 Garage PTZ Pan right'), btn('e3_garage_ptz_return_home', 'E3 Garage PTZ Return home'),
  btn('e3_garage_ptz_tilt_down', 'E3 Garage PTZ Tilt down'), btn('e3_garage_ptz_tilt_up', 'E3 Garage PTZ Tilt up'),
  {id:'switch.e3_garage_ptz_siren', name:'E3 Garage PTZ Siren', state:'off', device:'cam'}, {id:'switch.e3_garage_ptz_snapshot', name:'E3 Garage PTZ Snapshot', state:'off', device:'cam'}];
const setup = (entities = arlo, prefs = {}, edit) => {
  const hass = makeHass({language:'en', areas:[{id:'g', name:'Garage'}], devices:[{id:'cam', area:'g', name:'E3 Garage PTZ'}, {id:'other', area:'g', name:'Other'}],
    entities:[{id:'camera.e3_garage_ptz', name:'E3 Garage PTZ', state:'idle', device:'cam', attrs:{entity_picture:'/x', has_pan:true, has_tilt:true}}, ...entities]});
  edit?.(hass);
  const c = cardWith(hass, {});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  c.queue = () => {};
  return c;
};
const CAM = 'camera.e3_garage_ptz';
const shown = c => [...String(c.cameraParts(c.row(CAM)).controls || '').matchAll(/data-act="cam-move" data-id="[^"]+" data-val="(\w+)" aria-label="([^"]+)"/g)].map(m => `${m[1]}:${m[2]}`);
const click = (c, val) => {
  const button = {dataset:{act:'cam-move', id:CAM, val}, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
};
const tick = () => new Promise(r => setTimeout(r, 0));

test('an Arlo camera that can move gets four arrows and the home position; siren and snapshot stay out', () => {
  assert.deepEqual(shown(setup()), ['left:Left', 'up:Up', 'down:Down', 'right:Right', 'home:Home position']);
});

test('one tap presses one button; the next step waits for the previous one', async () => {
  const c = setup(), sent = [];
  let done;
  c._hass.callService = (...a) => { sent.push(JSON.parse(JSON.stringify(a))); return new Promise(r => { done = r; }); };
  click(c, 'left'); click(c, 'left'); click(c, 'up');
  await tick();
  assert.deepEqual(sent, [['button', 'press', {entity_id:'button.e3_garage_ptz_pan_left'}]]);
  assert.match(c.cameraParts(c.row(CAM)).controls, /data-val="up"[^>]*aria-disabled="true"/);
  done(); await tick(); await tick();
  click(c, 'up'); await tick();
  assert.equal(sent.at(-1)[2].entity_id, 'button.e3_garage_ptz_tilt_up');
  done();
});

test('Reolink: names in another language, Stop works during a step, zoom, no diagonals or calibration', async () => {
  const keys = ['ptz_left', 'ptz_right', 'ptz_up', 'ptz_down', 'ptz_stop', 'ptz_zoom_in', 'ptz_zoom_out', 'ptz_left_up', 'ptz_right_down', 'ptz_auto', 'ptz_calibrate', 'guard_set'];
  const c = setup(keys.map((k, i) => btn(`kamera_${i}x`, `Kamera ${i}x`)), {}, h => keys.forEach((k, i) => { h.entities[`button.kamera_${i}x`].translation_key = k; }));
  assert.deepEqual(shown(c).map(x => x.split(':')[0]), ['left', 'up', 'stop', 'down', 'right', 'out', 'in']);
  const sent = [];
  c._hass.callService = (d, s, data) => { sent.push(data.entity_id); return new Promise(() => {}); };
  click(c, 'left'); click(c, 'stop'); await tick();
  assert.deepEqual(sent, ['button.kamera_0x', 'button.kamera_4x']);
});

test('no arrows: a fixed camera, buttons of another device, a view-only camera', () => {
  assert.deepEqual(shown(setup([btn('e3_garage_ptz_restart', 'Restart')])), []);
  assert.deepEqual(shown(setup(arlo.map(e => ({...e, device:'other'})))), []);
  assert.deepEqual(shown(setup(arlo, {[CAM]:{readonly:true}})), []);
  assert.equal(setup([]).cameraParts(setup([]).row(CAM)).controls, undefined);
});

test('a view-only button disappears, an unavailable one is disabled and sends nothing', async () => {
  const c = setup(arlo.map(e => e.id.endsWith('pan_left') ? {...e, state:'unavailable'} : e), {'button.e3_garage_ptz_return_home':{readonly:true}});
  assert.deepEqual(shown(c).map(x => x.split(':')[0]), ['left', 'up', 'down', 'right']);
  assert.match(c.cameraParts(c.row(CAM)).controls, /data-val="left"[^>]* disabled>/);
  const sent = [];
  c._hass.callService = async (...a) => { sent.push(a); };
  click(c, 'left'); click(c, 'home'); await tick();
  assert.equal(sent.length, 0);
});

test('two cameras in one device: each uses the buttons with its own name', () => {
  const second = arlo.filter(e => e.id.startsWith('button.')).map(e => ({...e, id:e.id.replace('e3_garage_ptz', 'yard'), name:e.name.replace('E3 Garage PTZ', 'Yard')}));
  const c = setup([...second, ...arlo]);
  assert.equal(c.camMoves(CAM).left, 'button.e3_garage_ptz_pan_left');
});

test('button names are read safely', () => {
  const {run} = loadCard();
  for (const [text, want] of [['Pan left', 'left'], ['cam_ptz_up_2', 'up'], ['Return home', 'home'], ['PTZ left up', null], ['Restart', null], ['Volume up', null], ['guard_set', null], ['', null]])
    assert.equal(run(`camMoveOf(${JSON.stringify(text)})`), want, text);
});

test('a camera with movement buttons and a stream uses the live player on its own', () => {
  const withStream = h => { h.states[CAM].attributes.supported_features = 2; };
  assert.equal(setup(arlo, {}, withStream).camPlayer(CAM), true);
  assert.equal(setup([], {}, withStream).camPlayer(CAM), false);
  assert.equal(setup().camPlayer(CAM), false);
});
