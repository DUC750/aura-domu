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
  assert.deepEqual(Array.from(picker.options,([id])=>id).sort(),['',leakSensor,windowSensor,'sensor.humidity']);
  assert.equal(picker.options.at(-1)[0],leakSensor,'sensors of other rooms come last');
  select(card,'office','light.office');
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
  restored.setPrefs(p=>{ p.rooms.office.room_notice = 'light.office'; });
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

test('room indicator always shows the name and value of a chosen normal sensor (#493)', () => {
  const salt = 'sensor.salt', hass = makeHass({
    areas:[{id:'tech',name:'Technika'}],
    entities:[
      {id:'sensor.tech_temp',area:'tech',state:'20.5',attrs:{device_class:'temperature',unit_of_measurement:'°C'}},
      {id:salt,name:'Softener <salt>',area:'tech',state:'62',attrs:{unit_of_measurement:'%'}},
    ],
  });
  const card = cardWith(hass,config), markup = () => card.roomTile(room(card,'tech'));
  assert.doesNotMatch(markup(),/room-notice/);
  select(card,'tech',salt);
  assert.equal(card.roomPrefs('tech').room_notice,salt);
  assert.match(markup(),/20\.5/);
  assert.match(markup(),/room-reading" title="Softener &lt;salt&gt;: 62\s?%"/);
  assert.match(markup(),/<span>Softener &lt;salt&gt;<\/span><b>62\s?%<\/b>/);
  const states = card._hass.states;
  card.hass = {...card._hass,states:{...states,[salt]:{...states[salt],state:'unavailable'}}};
  assert.match(markup(),/<b>—<\/b>/);
  card.hass = {...card._hass,states:Object.fromEntries(Object.entries(states).filter(([id])=>id !== salt))};
  assert.doesNotMatch(markup(),/room-notice/);
});
