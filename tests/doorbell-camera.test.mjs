// Doorbell → live camera window (request from a user: "get the camera on the screen if someone hits the doorbell")
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const house = ({bellCam = true, yardCams = 1} = {}) => makeHass({
  language:'en',
  areas:[{id:'hall', name:'Hall'}, {id:'yard', name:'Yard'}],
  devices:[{id:'g4', area:'hall', name:'G4 Doorbell', manufacturer:'Ubiquiti', model:'UVC G4 Doorbell'},
    {id:'cam1', area:'yard', name:'Yard camera', manufacturer:'Ubiquiti'}, {id:'cam2', area:'yard', name:'Drive camera', manufacturer:'Ubiquiti'}],
  entities:[
    {id:'event.g4_doorbell_doorbell', device:'g4', platform:'unifiprotect', state:'2026-12-21T10:00:00.000+00:00', name:'G4 Doorbell Doorbell', attrs:{device_class:'doorbell', event_type:'ring', event_types:['ring']}},
    ...(bellCam ? [{id:'camera.g4_doorbell_high', device:'g4', platform:'unifiprotect', state:'idle', name:'G4 Doorbell High', attrs:{entity_picture:'/api/camera_proxy/camera.g4_doorbell_high?token=t'}},
      {id:'camera.g4_doorbell_package', device:'g4', platform:'unifiprotect', state:'unavailable', name:'G4 Doorbell Package'}] : []),
    ...(yardCams ? [{id:'camera.yard', device:'cam1', platform:'unifiprotect', state:'idle', name:'Yard', attrs:{entity_picture:'/api/camera_proxy/camera.yard?token=t'}}] : []),
    ...(yardCams > 1 ? [{id:'camera.drive', device:'cam2', platform:'unifiprotect', state:'idle', name:'Drive', attrs:{entity_picture:'/api/camera_proxy/camera.drive?token=t'}}] : []),
  ],
});
const withUi = (card, ui) => {
  const base = card.prefs.bind(card);
  card.prefs = () => { const p = base(); return {...p, ui:{...p.ui, ...ui}}; };
  card.prefsCache = null;
  return card;
};
// press the bell: a new event state, as Home Assistant sends it
function ring(c, {dialog = null, editing = null, when = new Date().toISOString()} = {}) {
  const opened = [];
  c.details = id => opened.push(id);
  c.queue = () => {}; c.showEvent = () => {};
  c.editing = editing;
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dialog : $(sel);
  const before = c._hass.states, id = 'event.g4_doorbell_doorbell';
  const after = {...before, [id]:{...before[id], state:when, last_changed:new Date().toISOString()}};
  c.observeEvents(before, after);
  clearTimeout(c.bellCameraTimer);
  return opened;
}

test('doorbell press opens the camera of the doorbell device (the available stream)', () => {
  const c = cardWith(house());
  assert.equal(c.autoBellCamera('event.g4_doorbell_doorbell'), 'camera.g4_doorbell_high');
  assert.deepEqual(ring(c), ['camera.g4_doorbell_high']);
  assert.equal(c.events[0].bell, 'event.g4_doorbell_doorbell');
});

test('no camera on the doorbell device: the only camera in the same room, otherwise nothing', () => {
  const hall = house({bellCam:false});
  hall.entities['camera.yard'].area_id = 'hall';
  assert.equal(cardWith(hall).autoBellCamera('event.g4_doorbell_doorbell'), 'camera.yard');
  assert.deepEqual(ring(cardWith(house({bellCam:false}))), []);
});

test('Settings: "Off" turns it off, a chosen camera wins over the automatic one', () => {
  assert.deepEqual(ring(withUi(cardWith(house()), {bell_camera:'off'})), []);
  assert.deepEqual(ring(withUi(cardWith(house({yardCams:2})), {bell_camera:'camera.drive'})), ['camera.drive']);
  // a removed camera does not open anything
  assert.deepEqual(ring(withUi(cardWith(house()), {bell_camera:'camera.gone'})), []);
});

test('the doorbell never interrupts another open window, but replaces a camera window', () => {
  assert.deepEqual(ring(cardWith(house()), {dialog:{open:true}, editing:{type:'special'}}), []);
  assert.deepEqual(ring(cardWith(house({yardCams:1})), {dialog:{open:true}, editing:{type:'devpop', id:'camera.yard'}}), ['camera.g4_doorbell_high']);
  // the same camera already open: nothing reopens
  assert.deepEqual(ring(cardWith(house()), {dialog:{open:true}, editing:{type:'devpop', id:'camera.g4_doorbell_high'}}), []);
});

test('after an HA restart the old ring time of an event entity does not open the camera', () => {
  assert.deepEqual(ring(cardWith(house()), {when:'2026-12-20T08:00:00.000+00:00'}), []);
});

test('popups off in YAML: no camera window', () => {
  assert.deepEqual(ring(cardWith(house(), {popups:false})), []);
});

test('the window closes by itself after 3 minutes, only if it still shows that camera', () => {
  const c = cardWith(house());
  let closed = 0;
  const dialog = {open:false, close() { closed++; }};
  c.details = id => { dialog.open = true; c.editing = {type:'devpop', id}; };
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dialog : $(sel);
  assert.equal(c.openBellCamera('event.g4_doorbell_doorbell'), true);
  clearTimeout(c.bellCameraTimer);
  const at = c.bellCameraAt;
  c.editing = {type:'special'}; c.bellCameraClose('camera.g4_doorbell_high', at); assert.equal(closed, 0);
  c.editing = {type:'devpop', id:'camera.g4_doorbell_high'};
  c.bellCameraClose('camera.g4_doorbell_high', at - 1); assert.equal(closed, 0, 'a newer ring restarted the 3 minutes');
  c.bellCameraClose('camera.g4_doorbell_high', at); assert.equal(closed, 1);
  assert.match(c.openBellCamera.toString() + '', /BELL_CAMERA_MS/);
});

test('Settings → Devices shows "Doorbell camera" with the automatic camera named', () => {
  const c = cardWith(house());
  const tile = c.bellCameraTile();
  assert.match(tile, /Doorbell camera/);
  assert.match(tile, /data-pick="bell_camera"|bell_camera/);
  const opts = c.bellCameraOptions();
  assert.equal(opts.value, '');
  assert.match(opts.options[0][1], /Automatic \(G4 Doorbell High\)/);
  assert.deepEqual(JSON.parse(JSON.stringify(opts.options[1])), ['off', 'Off']);
  assert.equal(cardWith(makeHass({})).bellCameraTile(), '');
});

test('closing the bell window ends its 3 minutes: the same camera opened by hand later stays open', () => {
  const c = cardWith(house());
  let closed = 0;
  const dialog = {open:false, close() { closed++; }};
  c.details = id => { dialog.open = true; c.editing = {type:'devpop', id}; };
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dialog : $(sel);
  c.openBellCamera('event.g4_doorbell_doorbell');
  const at = c.bellCameraAt;
  assert.equal(c.bellCameraOpen(), true, 'holds the screensaver back');
  dialog.open = false; c.editing = null; c.bellCameraEnd();
  c.details('camera.g4_doorbell_high');
  assert.equal(c.bellCameraOpen(), false);
  c.bellCameraClose('camera.g4_doorbell_high', at);
  assert.equal(closed, 0);
});

test('Eufy: "Ringing" (class running) opens the camera of the same device; snooze, debug and motion do not', () => {
  for (const base of ['dzwonek_do_drzwi', 'front_door']) {
    const bs = (key, name, dc) => ({id:`binary_sensor.${base}_${key}`, device:'eufy', platform:'eufy_security', state:'off', name:`Front door  ${name}`, attrs:dc ? {device_class:dc} : {}});
    const c = cardWith(makeHass({language:'en', areas:[{id:'hall', name:'Hall'}],
      devices:[{id:'eufy', area:'hall', name:'Front door', manufacturer:'Eufy'}, {id:'wash', area:'hall', name:'Washer'}],
      entities:[bs('ringing','Ringing','running'), bs('snooze','Snooze'), bs('debug_device','Debug (device)'), bs('motion_detected','Motion detected','motion'),
        {id:`camera.${base}`, device:'eufy', platform:'eufy_security', state:'idle', name:'Front door', attrs:{entity_picture:'/api/x'}},
        {id:'binary_sensor.washer_running', device:'wash', platform:'demo', state:'off', name:'Washer running', attrs:{device_class:'running'}},
        {id:'binary_sensor.phone_ringing', device:'wash', platform:'demo', state:'off', name:'Phone ringing', attrs:{device_class:'running'}}]}));
    c.queue = () => {}; c.showEvent = () => {};
    const press = id => {
      const opened = []; c.details = x => opened.push(x);
      const before = c._hass.states;
      c.observeEvents(before, {...before, [id]:{...before[id], state:'on', last_changed:new Date().toISOString()}});
      clearTimeout(c.bellCameraTimer);
      return opened;
    };
    assert.deepEqual(press(`binary_sensor.${base}_ringing`), [`camera.${base}`], base);
    for (const id of [`${base}_snooze`, `${base}_debug_device`, `${base}_motion_detected`, 'washer_running', 'phone_ringing']) assert.deepEqual(press(`binary_sensor.${id}`), [], id);
  }
});

// #405 Aarlo (Arlo): the doorbell press is a binary_sensor "Ding <name>" without a device class
const aarlo = ({name = 'Ding Front Door', id = 'binary_sensor.aarlo_ding_front_door', attrs = {chimes_silenced:false, calls_silenced:false}, camera = true, other = []} = {}) => {
  const c = cardWith(makeHass({
    areas:[{id:'hall', name:'Hall'}], devices:[{id:'bell', name:'Front Door', area:'hall'}, {id:'garden', name:'Garden', area:'hall'}, {id:'x', name:'X'}],
    entities:[{id, name, device:'bell', platform:'aarlo', state:'off', attrs}, {id:'binary_sensor.aarlo_motion_front_door', name:'Motion Front Door', device:'bell', platform:'aarlo', state:'off', attrs:{device_class:'motion'}},
      ...(camera ? [{id:'camera.aarlo_front_door', name:'Front Door', device:'bell', platform:'aarlo', state:'idle', attrs:{}}] : []),
      {id:'camera.aarlo_garden', name:'Garden', device:'garden', platform:'aarlo', state:'idle', attrs:{}}, {id:'camera.aarlo_drive', name:'Drive', device:'garden', platform:'aarlo', state:'idle', attrs:{}}, ...other]}));
  const press = (sensor = id) => {
    const opened = []; c.details = x => opened.push(x); c.queue = () => {}; c.showEvent = () => {}; c.editing = null;
    const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? null : $(sel);
    const before = c._hass.states, after = {...before, [sensor]:{...before[sensor], state:'on', last_changed:new Date().toISOString()}};
    c.observeEvents(before, after); clearTimeout(c.bellCameraTimer);
    return opened;
  };
  return {c, press};
};

test('#405 Aarlo "Ding": a press opens the camera of that doorbell, also renamed or next to a typed doorbell', () => {
  assert.deepEqual(aarlo().press(), ['camera.aarlo_front_door']);
  assert.deepEqual(aarlo({name:'Voordeur', id:'binary_sensor.voordeur'}).press(), ['camera.aarlo_front_door'], 'recognised by its attribute, whatever the name');
  assert.deepEqual(aarlo({other:[{id:'event.other', name:'Other', device:'x', state:'2026-01-01T00:00:00Z', attrs:{device_class:'doorbell'}}]}).press(), ['camera.aarlo_front_door']);
  assert.deepEqual(aarlo({attrs:{}}).press(), ['camera.aarlo_front_door'], 'without the attribute: "ding" and a camera of the same device');
});

test('#405 Aarlo: a doorbell without a camera uses the camera picked in Settings; motion and other sensors do not ring', () => {
  const {c, press} = aarlo({camera:false});
  assert.deepEqual(press(), [], 'two other cameras: nothing is guessed');
  assert.deepEqual(aarlo().press('binary_sensor.aarlo_motion_front_door'), []);
  withUi(c, {bell_camera:'camera.aarlo_garden'});
  assert.deepEqual(press(), ['camera.aarlo_garden']);
  assert.deepEqual(aarlo({attrs:{}, camera:false}).press(), [], '"ding" alone, without attribute or camera, is not a doorbell');
  assert.deepEqual(aarlo({attrs:{device_class:'door'}}).press(), [], 'a typed sensor called "ding" is not a doorbell');
});
