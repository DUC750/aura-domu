import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const windowSensor = 'binary_sensor.office_window';
const leakSensor = 'binary_sensor.kitchen_leak';
const fixture = () => makeHass({
  areas:[{id:'office',name:'Office'},{id:'kitchen',name:'Kitchen'}],
  entities:[
    {id:'light.office',area:'office',state:'off'},
    {id:'light.kitchen',area:'kitchen',state:'on'},
    {id:windowSensor,name:'Office window <north>',area:'office',state:'off'},
    {id:leakSensor,name:'Leak under sink',area:'kitchen',state:'off'},
    {id:'sensor.humidity',area:'office',state:'65'},
  ],
});
const config = {language:'en'};
const room = (card,id) => card.getModel().rooms.find(r=>r.id === id);
const select = (card,id,value) => {
  Object.assign(card.ui,{page:'room',area:id});
  card.editMode = true;
  card.picking = {kind:'room_notice',id};
  card.choosePicked(value);
};

test('room indicator uses the binary-sensor picker and persists a removable personal preference per room', () => {
  const storage = new Map(), hass = fixture(), card = cardWith(hass,config,{storage});
  assert.match(card.roomEditTools(room(card,'office')),/data-kind="room_notice"[^>]*>.*Room tile indicator/);
  Object.assign(card.ui,{page:'room',area:'office'});
  card.editMode = true;
  const picker = card.pickOptions('room_notice','office');
  assert.equal(picker.value,'');
  assert.deepEqual(Array.from(picker.options,([id])=>id).sort(),['',leakSensor,windowSensor]);
  select(card,'office','sensor.humidity');
  assert.equal(card.roomPrefs('office').room_notice,undefined);

  card.setPrefs(p=>{ p.rooms.office = {pos:2}; });
  select(card,'office',windowSensor);
  select(card,'kitchen',leakSensor);
  const reopened = cardWith(hass,config,{storage});
  assert.equal(reopened.roomPrefs('office').room_notice,windowSensor);
  assert.equal(reopened.roomPrefs('kitchen').room_notice,leakSensor);
  const restored = cardWith(hass,config);
  restored.toast = () => {};
  assert.equal(restored.importPrefs(reopened.backupText()),true);
  assert.equal(restored.roomPrefs('office').room_notice,windowSensor);
  restored.setPrefs(p=>{ p.rooms.office.room_notice = 'sensor.humidity'; });
  assert.equal(restored.roomPrefs('office').room_notice,undefined);
  select(reopened,'office','');
  const saved = cardWith(hass,config,{storage});
  assert.equal(saved.roomPrefs('office').room_notice,undefined);
  assert.equal(saved.roomPrefs('office').pos,2);
  assert.equal(reopened.roomPrefs('kitchen').room_notice,leakSensor);
});

test('room indicator uses the escaped HA name and follows each configured sensor through HA updates', () => {
  const card = cardWith(fixture(),config);
  const markup = id => card.roomTile(room(card,id));
  const chip = /class="state-chip room-notice"/;
  const update = (id,state) => {
    const hass = card._hass, states = {...hass.states};
    if (state === null) delete states[id];
    else states[id] = {...states[id],state};
    card.hass = {...hass,states};
  };
  select(card,'office',windowSensor);
  select(card,'kitchen',leakSensor);
  assert.doesNotMatch(markup('office'),chip);
  update(windowSensor,'on');
  assert.match(markup('office'),/class="state-chip room-notice" title="Office window &lt;north&gt;"/);
  assert.match(markup('office'),/class="bulb"[^>]*aria-pressed="false"/);
  assert.doesNotMatch(markup('kitchen'),chip);
  update(leakSensor,'on');
  assert.match(markup('kitchen'),/class="state-chip room-notice" title="Leak under sink"/);
  for (const state of ['off','unknown','unavailable',null]) {
    update(windowSensor,state);
    assert.doesNotMatch(markup('office'),chip);
    assert.match(markup('kitchen'),chip);
  }
  select(card,'kitchen','');
  assert.doesNotMatch(markup('kitchen'),chip);
});
