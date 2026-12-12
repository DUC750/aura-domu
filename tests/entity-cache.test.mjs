import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Keep registries unchanged so the hass setter exercises refreshStates.
function update(c, id, attrs) {
  const h = c._hass, old = h.states[id];
  const attributes = {...old.attributes,...attrs};
  for (const key of Object.keys(attrs)) if (attrs[key] === undefined) delete attributes[key];
  c.hass = {...h,states:{...h.states,[id]:{...old,attributes}}};
  return c.getModel();
}

test('light group membership follows replacements and removal when hiding members', () => {
  const c = cardWith(makeHass({entities:[
    {id:'light.group',attrs:{entity_id:['light.a']}}, {id:'light.a'}, {id:'light.b'}
  ]}));
  const original = c.getModel();
  assert.equal(update(c,'light.group',{entity_id:['light.b']}),original);
  c.toggleRoomPref('@options','group_members');
  const grouped = c.getModel();
  assert.equal(c.row('light.b').hidden,true);
  assert.equal(update(c,'light.group',{entity_id:['light.b'],brightness:80}),grouped);
  update(c,'light.group',{entity_id:['light.a']});
  assert.equal(c.row('light.a').hidden,true);
  assert.ok(!c.row('light.b').hidden);
  const both = update(c,'light.group',{entity_id:['light.a','light.b']});
  assert.equal(update(c,'light.group',{entity_id:['light.b','light.a']}),both);
  assert.deepEqual(c._hass.states['light.group'].attributes.entity_id,['light.b','light.a']);
  update(c,'light.group',{entity_id:undefined});
  assert.ok(!c.row('light.a').hidden);
  assert.ok(!c.row('light.b').hidden);
});

for (const nested of [false,true]) test('thermostat membership changes in ' + (nested ? 'nested' : 'direct') + ' attributes', () => {
  const attrs = ids => nested ? {config:{underlying_entities:ids}} : {underlying_entities:ids};
  const c = cardWith(makeHass({entities:[
    {id:'climate.main',attrs:attrs(['climate.a'])}, {id:'climate.a'}, {id:'climate.b'}
  ]}));
  const original = c.getModel();
  assert.equal(c.row('climate.a').hidden,true);
  assert.equal(update(c,'climate.main',{...attrs(['climate.a']),temperature:21}),original);
  update(c,'climate.main',attrs(['climate.b']));
  assert.ok(!c.row('climate.a').hidden);
  assert.equal(c.row('climate.b').hidden,true);
  update(c,'climate.main',attrs([]));
  assert.ok(!c.row('climate.b').hidden);
});

test('removing a friendly name restores the registry name and search text', () => {
  const h = makeHass({entities:[{id:'sensor.a',name:'Old label'}]});
  h.entities['sensor.a'].name = 'Garden probe';
  const c = cardWith(h);
  c.getModel();
  const next = update(c,'sensor.a',{friendly_name:undefined});
  assert.equal(c.row('sensor.a').name,'Garden probe');
  assert.doesNotMatch(c.row('sensor.a').search,/old label/);
  assert.equal(update(c,'sensor.a',{reading:42}),next);
});
