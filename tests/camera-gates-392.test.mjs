// #392: gate, door and garage buttons on a camera, always with a second tap
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const cam = 'camera.intercom', gate = 'input_button.gate', door = 'input_button.door', plain = v => JSON.parse(JSON.stringify(v));
const house = (extra = []) => makeHass({entities:[
  {id:cam, name:'Intercom', state:'idle', attrs:{entity_picture:`/api/camera_proxy/${cam}?token=t`}},
  {id:'camera.yard', name:'Yard', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.yard?token=t'}},
  {id:gate, name:'Swing gate', state:'unknown'}, {id:door, name:'Street door', state:'2026-12-01T10:00:00Z'},
  {id:'light.lamp', name:'Lamp', state:'off'}, ...extra]});
const setup = (gates = [gate,door], extra) => {
  const c = cardWith(house(extra)); c.sent = [];
  c._hass.callService = async (...a) => { c.sent.push(plain(a)); };
  c.queue = () => {}; c.toast = t => { c.toasted = t; }; c.stopSectionEnter = () => {};
  if (gates.length) c.pickOptions('camgates',cam).save(gates);
  return c;
};
// wait out the double-tap guard without slowing the test
const later = c => { c.camGateAt -= 600; };
const done = c => clearTimeout(c.lockArmTimer);
const tap = (c,id,on = cam,detail = 1) => {
  const button = {dataset:{act:'cam-gate',cam:on,id},closest:s=>s === 'button' ? button : null};
  c.click({target:button,detail,preventDefault(){},stopPropagation(){}});
};

test('without a choice a camera looks exactly as before', () => {
  const c = setup([]);
  assert.match(c.cameraTile({entity:cam}),/^<button class="tile cam"/);
  assert.equal(c.cameraParts(c.row(cam)).controls,undefined);
});

test('the choice is made in Settings, only for things that open, and survives a backup', () => {
  const c = setup([]), p = c.pickOptions('camgates',cam);
  assert.equal(p.max,3);
  assert.deepEqual(plain(p.options.map(([v])=>v)).sort(),[door,gate]);
  assert.match(c.camGateTile(),/data-pick="camgates" data-id="camera.intercom"/);
  p.save([gate,door]);
  assert.deepEqual(plain(c.camGates(cam)),[gate,door]);
  assert.deepEqual(plain(c.camGates('camera.yard')),[]);
  const r = cardWith(house()); r.toast = () => {};
  assert.equal(r.importPrefs(c.backupText()),true);
  assert.deepEqual(plain(r.camGates(cam)),[gate,door]);
  c.pickOptions('camgates',cam).save([]);
  assert.deepEqual(plain(c.camGates(cam)),[]);
});

test('buttons show under the picture and in the live window; the tile itself does not change when armed', () => {
  const c = setup(), before = c.cameraTile({entity:cam});
  assert.match(before,/^<div class="cam-box"><button class="tile cam"[\s\S]*<div class="cam-gates" data-cam="camera.intercom"><\/div><\/div>$/);
  assert.match(c.cameraParts(c.row(cam)).controls,/Swing gate[\s\S]*Street door/);
  tap(c,gate);
  assert.equal(c.cameraTile({entity:cam}),before);
  assert.match(c.camGateButtons(cam),/class="mini arm"[^>]*data-id="input_button.gate"[\s\S]*Stuknij ponownie · Swing gate/);
  assert.equal(c.camGateButtons(cam).split(' arm"').length,2);
  done(c);
});

test('one tap or a double click never opens; the second tap does, once', () => {
  const c = setup();
  tap(c,gate); assert.equal(c.sent.length,0);
  tap(c,gate); assert.equal(c.sent.length,0);
  later(c); tap(c,gate,cam,2); assert.equal(c.sent.length,0);
  tap(c,gate);
  assert.deepEqual(c.sent,[['input_button','press',{entity_id:gate}]]);
  tap(c,gate); assert.equal(c.sent.length,1);
  done(c);
});

test('arming one button does not confirm another button or another camera', () => {
  const c = setup(); c.pickOptions('camgates','camera.yard').save([gate]);
  tap(c,gate); later(c); tap(c,door); later(c); tap(c,gate,'camera.yard'); later(c);
  assert.equal(c.sent.length,0);
  tap(c,'light.lamp'); later(c); tap(c,'light.lamp');
  assert.equal(c.sent.length,0);
  done(c);
});

test('cover, lock, switch and script get the right command for their state', () => {
  const g = 'cover.gate', s = state => [{id:g,name:'Gate',state,attrs:{device_class:'gate',supported_features:11}}];
  const cmd = (id,extra) => { const c = setup([id],extra); return plain(c.camGateCmd(id)); };
  assert.equal(cmd(g,s('closed')).service,'open_cover');
  assert.equal(cmd(g,s('open')).service,'close_cover');
  assert.equal(cmd(g,s('opening')).service,'stop_cover');
  assert.equal(cmd(g,s('unavailable')),null);
  assert.equal(cmd('lock.d',[{id:'lock.d',state:'locked'}]).service,'unlock');
  assert.equal(cmd('lock.d',[{id:'lock.d',state:'unlocked'}]).service,'lock');
  assert.equal(cmd('switch.r',[{id:'switch.r',state:'off'}]).service,'turn_on');
  assert.equal(cmd('script.o',[{id:'script.o',state:'off'}]).service,'turn_on');
  const c = setup([g],s('opening')); tap(c,g);
  assert.deepEqual(c.sent,[['cover','stop_cover',{entity_id:g}]]);
});

test('when the gate moves between the taps, the old confirmation is not used for the new command', () => {
  const g = 'cover.gate', c = setup([g],[{id:g,name:'Gate',state:'closed',attrs:{device_class:'gate',supported_features:3}}]);
  tap(c,g); later(c);
  c._hass = {...c._hass,states:{...c._hass.states,[g]:{...c._hass.states[g],state:'open'}}}; c.model = null; c.modelCache = null;
  if (c.invalidate) c.invalidate();
  if (c.row(g).state === 'open') { tap(c,g); assert.equal(c.sent.length,0); }
  else assert.fail('the test did not refresh the model');
  done(c);
});

test('unavailable, view-only and customise mode send nothing', () => {
  const c = setup(['switch.r'],[{id:'switch.r',state:'unavailable'}]);
  assert.match(c.camGateButtons(cam),/ disabled>/);
  tap(c,'switch.r'); assert.equal(c.lockArm ?? null,null);
  const d = setup(); d.editEntity(gate,o=>{ o.readonly = true; });
  assert.equal(d.camGateCmd(gate),null);
  const e = setup(); e.ui.page = 'security'; e.secEdit = true;
  tap(e,gate); assert.equal(e.lockArm ?? null,null); assert.equal(e.sent.length,0);
});

test('bad saved values are dropped', () => {
  const c = setup([]);
  c.setPrefs(p=>{ p.entities[cam] = {gates:['light.lamp']}; });
  assert.deepEqual(plain(c.camGates(cam)),[]);
  c.setPrefs(p=>{ p.entities[cam] = {gates:[gate,door,'script.a','script.b']}; });
  assert.deepEqual(plain(c.camGates(cam)),[]);
});

test('"None" at the top of the list removes every button of that camera (#490)', () => {
  const c = setup([gate,door]);
  c.pickOptions('camgates','camera.yard').save([door]);
  const opt = (val,pressed) => ({dataset:{val},pressed,setAttribute(k,v){ this.pressed = v; }});
  const list = [opt('','false'),opt(gate,'true'),opt(door,'true')];
  const dlg = {open:false,dataset:{},showModal(){},
    querySelector:s=>s === '.pick-opt[data-val=""]' ? list[0] : null, querySelectorAll:s=>s === '.pick-opt' ? list : []};
  const $ = c.$.bind(c); c.$ = s => s === '.pick-dialog' ? dlg : $(s);
  c.openPicker('camgates',cam);
  assert.match(dlg.innerHTML,/class="pick-list"[^>]*><button class="pick-opt" data-act="pick-set" data-val="" aria-pressed="false"/);
  c.choosePicked('',list[0]);
  assert.deepEqual(plain(c.camGates(cam)),[]);
  assert.deepEqual(plain(c.camGates('camera.yard')),[door]);
  assert.deepEqual(list.map(o=>o.pressed),['true','false','false']);
  // the window stays open: another button can be chosen at once and "None" goes off
  c.choosePicked(gate,list[1]);
  assert.deepEqual(plain(c.camGates(cam)),[gate]);
  assert.deepEqual(list.map(o=>o.pressed),['false','true','false']);
  // the last button removed the old way turns "None" on
  c.choosePicked(gate,list[1]);
  assert.deepEqual(plain(c.camGates(cam)),[]);
  assert.deepEqual(list.map(o=>o.pressed),['true','false','false']);
});
