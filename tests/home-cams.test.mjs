import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// One Home tile for several cameras, changed with arrows
const cam = (id, state = 'idle') => ({id: `camera.${id}`, state, attrs: {friendly_name: id, entity_picture: `/api/camera_proxy/camera.${id}?token=t`}});
const make = (cams, ui = {}) => {
  const c = cardWith(makeHass({language: 'en', devices: [], entities: cams}), {});
  const prefs = {entities: {}, rooms: {}, cameras: {}, energy: {}, ui};
  c.prefs = () => prefs;
  c.queue = () => {};
  return c;
};
const shown = c => /data-id="(camera\.\w+)"/.exec(c.camsHomeCard(c.homeCams()))[1];

test('off by default', () => {
  assert.equal(make([cam('a')]).homeCards().find(x => x.key === 'cams').on, false);
});

test('the arrows go through all cameras and around', () => {
  const c = make([cam('a'), cam('b'), cam('c')]), ids = c.homeCams().map(r => r.id);
  assert.equal(shown(c), ids[0]);
  c.homeCamStep(1); assert.equal(shown(c), ids[1]);
  c.homeCamStep(1); c.homeCamStep(1); assert.equal(shown(c), ids[0]);
  c.homeCamStep(-1); assert.equal(shown(c), ids[2]);
  assert.match(c.camsHomeCard(c.homeCams()), />3\/3</);
});

test('only the chosen cameras, in the chosen order; a removed one is skipped', () => {
  const c = make([cam('a'), cam('b'), cam('c')], {home_cams: ['camera.c', 'camera.gone', 'camera.a']});
  assert.deepEqual([...c.homeCams().map(r => r.id)], ['camera.c', 'camera.a']);
});

test('one camera has no arrows, and the tile opens the usual camera window', () => {
  const c = make([cam('a')]), html = c.camsHomeCard(c.homeCams());
  assert.doesNotMatch(html, /home-cam"/);
  assert.match(html, /data-act="details" data-id="camera\.a"/);
  assert.match(html, /data-home-camera/);
});

test('when the shown camera disappears, the first one is shown', () => {
  const c = make([cam('a'), cam('b')]);
  c.homeCam = 'camera.gone';
  assert.equal(shown(c), c.homeCams()[0].id);
});

test('without a choice a camera that is off waits at the end', () => {
  const c = make([cam('a', 'off'), cam('b')]);
  assert.deepEqual([...c.homeCams().map(r => r.id)], ['camera.b', 'camera.a']);
});
