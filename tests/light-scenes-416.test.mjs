// #416: scenes in the light window: from the same room (Hue) or with this light in them
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const scene = (id, name, o = {}) => ({id:`scene.${id}`, name, state:'unknown', ...o});
const setup = (extra = [], prefs = {}) => {
  const c = cardWith(makeHass({language:'en',
    areas:[{id:'living', name:'Living room'}, {id:'bed', name:'Bedroom'}],
    devices:[{id:'hue_living', area:'living', name:'Living room'}],
    entities:[
      {id:'light.lamp', name:'Lamp', state:'on', area:'living', attrs:{brightness:128, supported_color_modes:['brightness']}},
      {id:'light.off', name:'Off', state:'off', area:'living', attrs:{supported_color_modes:['brightness']}},
      {id:'light.alone', name:'Alone', state:'on', attrs:{brightness:128, supported_color_modes:['brightness']}},
      scene('living_relax', 'Living room Relax', {device:'hue_living'}),
      scene('living_read', 'Living room Read', {device:'hue_living'}),
      scene('bed_night', 'Bedroom Nightlight', {area:'bed'}),
      ...extra,
    ]}), {});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  c.queue = () => {};
  return c;
};
const controls = (c, id) => String(c.genericParts(c.row(id)).controls || '');
const ids = html => [...html.matchAll(/data-act="scene" data-id="([^"]+)"/g)].map(m => m[1]);

test('the light window offers the scenes of its room, without the room name, also before their first use', () => {
  const out = controls(setup(), 'light.lamp');
  assert.deepEqual(ids(out), ['scene.living_read', 'scene.living_relax']);
  assert.match(out, /<\/svg>Read<\/button>/);
  assert.match(out, /<\/svg>Relax<\/button>/);
});

test('a light that is off gets them too; a light without scenes gets no empty heading', () => {
  const c = setup();
  assert.equal(ids(controls(c, 'light.off')).length, 2);
  assert.doesNotMatch(controls(c, 'light.alone'), /light-scenes/);
});

test('a Home Assistant scene with this light in it is offered from any room', () => {
  const c = setup([scene('evening', 'Evening', {attrs:{entity_id:['light.alone', 'light.other']}})]);
  assert.deepEqual(ids(controls(c, 'light.alone')), ['scene.evening']);
  assert.ok(!ids(controls(c, 'light.lamp')).includes('scene.evening'));
});

test('hidden, view-only and unavailable scenes are left out; a view-only light gets none', () => {
  const more = [scene('gone', 'Living room Gone', {area:'living', state:'unavailable'}), scene('reg', 'Living room Reg', {area:'living', hidden:true})];
  const c = setup(more, {'scene.living_read':{hidden:true}, 'scene.living_relax':{readonly:true}, 'light.off':{readonly:true}});
  assert.deepEqual(ids(controls(c, 'light.lamp')), []);
  assert.doesNotMatch(controls(setup([], {'light.lamp':{readonly:true}}), 'light.lamp'), /light-scenes/);
});

test('at most six scenes until "Show all"', () => {
  const c = setup(Array.from({length:7}, (_, i) => scene(`s${i}`, `Scene ${i}`, {area:'living'})));
  assert.equal(ids(controls(c, 'light.lamp')).length, 6);
  assert.match(controls(c, 'light.lamp'), /Show all \(9\)/);
  const button = {dataset:{act:'light-scenes-all', id:'light.lamp'}, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
  assert.equal(ids(controls(c, 'light.lamp')).length, 9);
  assert.match(controls(c, 'light.lamp'), /Show less/);
});

test('names are escaped and the usual Hue scenes get their icon', () => {
  const c = setup([scene('x', '<img src=x>', {area:'living'})]);
  assert.doesNotMatch(controls(c, 'light.lamp'), /<img/);
  const {run} = loadCard();
  assert.equal(run("lightSceneIcon('Relax')"), 'sofa');
  assert.equal(run("lightSceneIcon('Zachód słońca')"), 'sunrise');
  assert.equal(run("lightSceneIcon('Read')"), 'paper');
  assert.equal(run("lightSceneIcon('Nightlight')"), 'moon');
  assert.equal(run("lightSceneIcon('Abc')"), 'spark');
  // "Dobranoc" has "rano" (morning) inside, but means good night, also on Home
  assert.equal(run("presetIcon('Dobranoc')"), 'moon');
  assert.equal(run("presetIcon('Rano')"), 'sunrise');
});

// The Hue integration: the light of a room/zone has is_hue_group and the list of its lamps, and shares its device with the scenes
const hue = (lampArea, group = {}) => {
  const h = makeHass({language:'en',
    areas:[{id:'amb', name:'Library Ambient'}, {id:'lib', name:'Library'}],
    devices:[{id:'zone', area:'amb', name:'Library Ambient'}, {id:'zone2', area:'amb', name:'Other'}],
    entities:[
      {id:'light.lamp', name:'Lamp', state:'on', area:lampArea, platform:'hue', attrs:{brightness:128, supported_color_modes:['xy']}},
      {id:'light.library_ambient', name:'Library Ambient', state:'on', device:'zone', platform:'hue', attrs:{brightness:128, supported_color_modes:['xy'], is_hue_group:true, entity_id:['light.lamp'], ...group}},
      scene('galaxy', 'Library Ambient Galaxy', {device:'zone', platform:'hue', attrs:{group_name:'Library Ambient', name:'Galaxy'}}),
      scene('foreign', 'Other Sunset', {device:'zone2', platform:'hue', attrs:{group_name:'Other', name:'Sunset'}}),
    ]});
  const c = cardWith(h, {});
  c.queue = () => {};
  return c;
};

test('Hue scenes are found through the Hue room, also when the lamp has another area or none', () => {
  for (const area of ['lib', undefined]) {
    const out = controls(hue(area), 'light.lamp');
    assert.deepEqual(ids(out), ['scene.galaxy']);
    assert.match(out, /<\/svg>Galaxy<\/button>/);
  }
});

test('the light of the Hue room offers its own scenes; a lamp outside the Hue room gets none', () => {
  assert.ok(ids(controls(hue('lib'), 'light.library_ambient')).includes('scene.galaxy'));
  assert.deepEqual(ids(controls(hue('lib', {entity_id:['light.other']}), 'light.lamp')), []);
  assert.deepEqual(ids(controls(hue('lib', {is_hue_group:undefined}), 'light.lamp')), []);
});
