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

test('German Hue scene names get their icon, and similar words do not', () => {
  const {run} = loadCard();
  const icons = {Nachtlicht:'moon', Nachts:'moon', 'Schläfrig':'moon', Ruhephase:'bed', Rest:'bed', 'Natürliches Licht':'leaf', 'Natuerliches Licht':'leaf', 'Natural light':'leaf',
    Aktivieren:'sun', 'Festliche Stimmung':'star', 'Rosiger Schimmer':'heart',
    // as before
    Hell:'sun', 'Energie tanken':'sun', Gedimmt:'moon', Entspannen:'sofa', Lesen:'paper', Konzentrieren:'light', Energize:'sun', Dimmed:'moon',
    // the word is only a part of another one
    Weihnachten:'spark', Deaktivieren:'spark', Restaurant:'spark', Everest:'spark'};
  for (const [name, glyph] of Object.entries(icons)) {
    assert.equal(run(`lightSceneIcon(${JSON.stringify(name)})`), glyph, name);
    assert.ok(run(`glyphs[${JSON.stringify(glyph)}]`), glyph);
  }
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

// the room page: only scenes of that room, above its lights
const roomPage = (c, id) => { const room = c.getModel().rooms.find(r => r.id === id); return c.roomTileSections(room).find(s => s.id === 'lights').intro(); };

test('the room page offers the scenes of the room, without scenes that reach other rooms', () => {
  const more = [
    {id:'light.bed', name:'Bed', state:'on', area:'bed', attrs:{supported_color_modes:['onoff']}},
    scene('whole_house', 'Whole house', {attrs:{entity_id:['light.lamp', 'light.bed']}}),
    scene('film', 'Film', {attrs:{entity_id:['light.lamp', 'light.off', 'media_player.tv']}}),
  ];
  const c = setup(more);
  assert.deepEqual(ids(roomPage(c, 'living')), ['scene.film', 'scene.living_read', 'scene.living_relax']);
  assert.deepEqual(ids(roomPage(c, 'bed')), ['scene.bed_night']);
  // the light window still offers the scene of the whole house
  assert.ok(ids(controls(c, 'light.lamp')).includes('scene.whole_house'));
});

test('a room without scenes gets nothing; Settings turn the row off, the light window keeps it', () => {
  const c = setup();
  const ui = c.uiPrefs.bind(c);
  c.uiPrefs = () => ({...ui(), room_scenes:false});
  assert.equal(roomPage(c, 'living'), '');
  assert.equal(ids(controls(c, 'light.lamp')).length, 2);
  const plain = cardWith(makeHass({language:'en', areas:[{id:'a', name:'A'}], entities:[{id:'light.a', name:'A', state:'on', area:'a'}]}), {});
  assert.equal(roomPage(plain, 'a'), '');
});

test('Hue scenes reach the room page through the Hue room when all its lamps are in that room', () => {
  assert.deepEqual(ids(roomPage(hue('lib'), 'lib')), ['scene.galaxy']);
  assert.deepEqual(ids(roomPage(hue('lib', {entity_id:['light.lamp', 'light.elsewhere']}), 'lib')), []);
});

test('the room-scenes switch saves only "off" and removes it again', () => {
  const c = setup();
  const prefs = {ui:{}, entities:{}, rooms:{}};
  c.setPrefs = edit => edit(prefs);
  const button = {dataset:{act:'room-scenes'}, closest:() => null, matches:() => false};
  const press = () => c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
  press(); assert.equal(prefs.ui.room_scenes, false);
  press(); assert.equal('room_scenes' in prefs.ui, false);
});

test('a room from YAML with its own id uses the area of its lights', () => {
  const c = cardWith(makeHass({language:'en', areas:[{id:'living', name:'Living room'}], entities:[
    {id:'light.lamp', name:'Lamp', state:'on', area:'living'}, scene('relax', 'Living room Relax', {area:'living'})]}),
  {rooms:[{id:'salon', name:'Salon', lights:['light.lamp']}]});
  c.queue = () => {};
  assert.deepEqual(ids(roomPage(c, c.getModel().rooms[0].id)), ['scene.relax']);
});

test('a scene moved to another room in Aura shows only there, also when the layout is shared', () => {
  const c = hue('lib');
  const base = c.layoutPrefs.bind(c);
  c.layoutPrefs = section => section === 'entities' ? {...base(section), 'scene.galaxy':{room:'amb'}} : base(section);
  c.model = null;
  assert.deepEqual(ids(roomPage(c, 'lib')), []);
  assert.deepEqual(ids(roomPage(c, 'amb')).filter(id => id === 'scene.galaxy'), ['scene.galaxy']);
});

test('the room name is cut off as whole words, also with letters like ß', () => {
  const c = cardWith(makeHass({language:'de', areas:[{id:'g', name:'Großer Saal'}], entities:[
    {id:'light.a', name:'A', state:'on', area:'g'}, scene('x', 'Großer Saal Galaxie', {area:'g'})]}), {});
  assert.match(roomPage(c, 'g'), /<\/svg>Galaxie<\/button>/);
});
