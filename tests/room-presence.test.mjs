import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const sensor = (name, area, deviceClass, state, extra = {}) => ({
  id:'binary_sensor.'+name, area, state, attrs:{device_class:deviceClass}, ...extra,
});
const fixture = () => makeHass({
  areas:['office','hall','kitchen','bedroom'].map(id=>({id,name:id})),
  entities:[
    sensor('office','office','occupancy','on'),
    sensor('hall','hall','presence','on'),
    sensor('hall_motion','hall','motion','on'),
    sensor('kitchen','kitchen','occupancy','unknown'),
    sensor('bedroom_hidden','bedroom','occupancy','on',{hidden:true}),
    {id:'light.bedroom',area:'bedroom',state:'off'},
  ],
});

test('room cards show a presence chip only for an active visible presence sensor when enabled', () => {
  const card = cardWith(fixture(),{language:'en'});
  const tile = id => card.roomTile(card.getModel().rooms.find(room=>room.id === id));
  const chip = /class="state-chip room-presence" role="img" aria-label="Presence detected"/;
  assert.doesNotMatch(tile('office'),chip);
  card.setPrefs(p=>{ p.ui.room_presence = true; });
  assert.match(tile('office'),chip);
  assert.match(tile('hall'),chip);
  assert.doesNotMatch(tile('kitchen'),chip);
  assert.doesNotMatch(tile('bedroom'),chip);
  const old = card._hass;
  card.hass = {...old,states:{...old.states,'binary_sensor.hall':{...old.states['binary_sensor.hall'],state:'off'}}};
  assert.doesNotMatch(tile('hall'),chip);
  card.hass = {...card._hass,connected:false};
  assert.doesNotMatch(tile('office'),chip);
});

test('the room presence setting persists for the account and can be turned off', () => {
  const storage = new Map(), config = {language:'en'};
  const card = cardWith(fixture(),config,{storage});
  const button = {dataset:{act:'room-presence'},closest:()=>null};
  const event = {target:{closest:selector=>selector === 'button' ? button : null},composedPath:()=>[button],preventDefault(){},stopPropagation(){}};
  card.click(event);
  assert.equal(card.uiPrefs().room_presence,true);
  const reopened = cardWith(fixture(),config,{storage});
  assert.equal(reopened.uiPrefs().room_presence,true);
  reopened.click(event);
  assert.equal(reopened.uiPrefs().room_presence,undefined);
  assert.equal(cardWith(fixture(),config,{storage}).uiPrefs().room_presence,undefined);
});
