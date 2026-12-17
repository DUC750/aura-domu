import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// HA button / input_button / scene keep the time of their last use as state: a never-used one is `unknown` but works
// (https://www.home-assistant.io/integrations/button/)
const tile = (id,state,attrs = {}) => {
  const hass = makeHass({entities:[{id,name:'Test',state,attrs}],language:'en'});
  const card = cardWith(hass,{});
  card.queue = () => {};
  card.getModel();
  return card.entityTile(card.row(id),{id});
};

test('never-used button / input_button / scene (state unknown) is not shown as unavailable', () => {
  for (const id of ['button.never_pressed','input_button.never_pressed','scene.never_activated'])
    assert.match(tile(id,'unknown'),/data-off="false"/,id);
  assert.match(tile('button.pressed','2026-12-01T10:00:00+00:00'),/data-off="false"/);
});

test('unavailable buttons and unknown on other domains stay unavailable', () => {
  for (const [id,state] of [['button.gone','unavailable'],['input_button.gone','unavailable'],['scene.gone','unavailable'],['switch.x','unknown'],['lock.front','unknown'],['sensor.t','unknown']])
    assert.match(tile(id,state),/data-off="true"/,`${id} ${state}`);
});
