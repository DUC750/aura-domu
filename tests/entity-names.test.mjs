import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const garage = 'light.garage_light';
const parking = 'switch.parking_light';

function setup() {
  const hass = makeHass({
    areas: [{id:'garage', name:'Garage'}, {id:'parking', name:'Parking'}],
    devices: [
      {id:'garage_switch', area:'garage', name:'Garage Switch'},
      {id:'parking_switch', area:'parking', name:'Parking Switch'},
    ],
    entities: [
      {id:garage, name:'Garage Switch Garage Light', device:'garage_switch'},
      {id:parking, name:'Parking Switch Parking Light', device:'parking_switch'},
      {id:'light.fallback', name:'Garage Ceiling', area:'garage'},
      {id:'light.no_name', attrs:{friendly_name:null}, noRegistry:true},
      {id:'light.blank', attrs:{friendly_name:null}, area:'garage'},
    ],
  });
  Object.assign(hass.entities[garage], {name:'Garage Light', original_name:'Relay'});
  Object.assign(hass.entities[parking], {name:' ', original_name:'Parking Light'});
  hass.entities['light.blank'].name = ' ';
  return hass;
}

test('automatic tiles keep the full individual entity name from HA', () => {
  const card = cardWith(setup());
  for (const [id, expected] of [[garage, 'Garage Light'], [parking, 'Parking Light']]) {
    const row = card.row(id);
    const item = card.getModel().roomsCfg.find(room => room.id === row.room).lights.find(light => light.entity === id);
    assert.equal(item?.name, expected);
    assert.match(card.entityTile(row, item), new RegExp(`>${expected}<`));
  }
});

test('manual YAML names win and missing registry names use the existing fallback', () => {
  const hass = setup();
  const manual = cardWith(hass, {rooms:[{id:'garage', lights:[{entity:garage, name:'Main lamp'}]}]});
  assert.match(manual.entityTile(manual.row(garage)), />Main lamp</);

  const auto = cardWith(hass);
  assert.equal(auto.labelFor(auto.row('light.fallback')), 'Ceiling');
  assert.equal(auto.labelFor(auto.row('light.no_name')), 'light.no_name');
  assert.equal(auto.labelFor(auto.row('light.blank')), 'light.blank');
});

test('numbered generic names keep the HA device prefix', () => {
  const hass = makeHass({entities:[
    {id:'binary_sensor.motion',name:'Hall Motion 2'},
    {id:'sensor.energy',name:'Plug Energy 12'},
    {id:'sensor.custom',name:'Plug Energy dd'},
  ]});
  hass.entities['binary_sensor.motion'].original_name = 'Motion 2';
  hass.entities['sensor.energy'].original_name = 'Energy 12';
  hass.entities['sensor.custom'].original_name = 'Energy dd';
  const c = cardWith(hass);
  assert.equal(c.labelFor(c.row('binary_sensor.motion')),'Hall Motion 2');
  assert.equal(c.labelFor(c.row('sensor.energy')),'Plug Energy 12');
  assert.equal(c.labelFor(c.row('sensor.custom')),'Energy dd');
});
