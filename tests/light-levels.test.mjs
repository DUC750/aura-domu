// Szybkie poziomy jasności: każdy ustawia w Customise dowolne poziomy (1–100 %) dla ściemnianych świateł;
// przyciski są na kafelku i w oknie światła, a YAML `brightness_presets` daje domyślne poziomy
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const entities = () => [
  {id:'light.bed', name:'Bed', state:'on', attrs:{brightness:26, supported_color_modes:['brightness']}},
  {id:'light.night', name:'Night', state:'off', attrs:{supported_color_modes:['color_temp']}},
  {id:'light.plain', name:'Plain', state:'on', attrs:{supported_color_modes:['onoff']}},
  {id:'switch.lamp', name:'Lamp', state:'off'},
];

const setup = (config = {}, prefs = {}) => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), config);
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  const calls = [], toasts = [];
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); };
  c.toast = t => toasts.push(t);
  c.queue = () => {};
  return {c, calls, toasts};
};
const click = (c, dataset) => {
  const button = {dataset, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
};
// tablice z karty pochodzą z innego kontekstu vm, więc porównujemy ich kopie
const eq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);
const tick = () => new Promise(r => setTimeout(r, 0));

test('without any setting no light shows level buttons', () => {
  const {c} = setup();
  assert.doesNotMatch(c.entityTile(c.row('light.bed')), /light-levels/);
  eq(c.lightLevels(c.row('light.bed')), []);
});

test('own levels from Customise: any number, sorted, the current one marked', () => {
  const {c} = setup({}, {'light.bed':{levels:[100, 1, 10, 3, 50]}});
  const tile = c.entityTile(c.row('light.bed'));
  assert.match(tile, /class="entity has-dim has-levels"/);
  const vals = [...tile.matchAll(/data-act="light-level" data-id="light.bed" data-val="(\d+)"/g)].map(m => Number(m[1]));
  eq(vals, [1, 3, 10, 50, 100]);
  // brightness 26 ≈ 10 %
  assert.match(tile, /class="mini on" data-act="light-level" data-id="light.bed" data-val="10" aria-pressed="true"/);
  assert.match(tile, /aria-label="Brightness 3%"/);
});

test('only one level is marked when neighbouring levels are close (1 % is brightness 3 of 255)', () => {
  const {c} = setup({}, {'light.bed':{levels:[1, 2, 4, 10]}});
  const marked = b => {
    const row = {...c.row('light.bed'), state:'on', attrs:{...c.row('light.bed').attrs, brightness:b}};
    return [...c.lightLevelsHTML(row).matchAll(/class="mini on" data-act="light-level" data-id="light.bed" data-val="(\d+)"/g)].map(m => Number(m[1]));
  };
  eq(marked(3), [1]);
  eq(marked(5), [2]);
  eq(marked(10), [4]);
  eq(marked(26), [10]);
  eq(marked(128), []);
});

test('YAML brightness_presets: a list for every dimmable light, a map per light, own setting wins', () => {
  const list = setup({brightness_presets:[5, 30, 30, 0, 140, 'x']}).c;
  eq(list.lightLevels(list.row('light.bed')), [5, 30]);
  eq(list.lightLevels(list.row('light.night')), [5, 30]);
  eq(list.lightLevels(list.row('light.plain')), [], 'on/off-only light gets no levels');
  eq(list.lightLevels(list.row('switch.lamp')), []);
  const map = setup({brightness_presets:{'light.night':[2, 8]}}).c;
  eq(map.lightLevels(map.row('light.night')), [2, 8]);
  eq(map.lightLevels(map.row('light.bed')), []);
  const own = setup({brightness_presets:[5, 30]}, {'light.bed':{levels:[]}}).c;
  eq(own.lightLevels(own.row('light.bed')), [], 'an empty own list hides the YAML levels');
  assert.doesNotMatch(own.entityTile(own.row('light.bed')), /light-levels/);
});

test('a switched-off dimmable light shows the levels too, and a tap turns it on at that level', async () => {
  const {c, calls} = setup({}, {'light.night':{levels:[1, 3]}});
  assert.match(c.entityTile(c.row('light.night')), /class="entity has-levels"[\s\S]*data-val="1"[\s\S]*data-val="3"/);
  click(c, {act:'light-level', id:'light.night', val:'3'});
  await tick();
  const call = calls.find(a => a[1] === 'light' && a[2] === 'turn_on');
  assert.ok(call, 'light.turn_on was called');
  eq(call[3], {entity_id:'light.night', brightness_pct:3});
});

test('a level that is not configured, a read-only light and a non-light do nothing', async () => {
  const {c, calls} = setup({}, {'light.bed':{levels:[10]}, 'light.night':{levels:[5], readonly:true}});
  click(c, {act:'light-level', id:'light.bed', val:'40'});
  click(c, {act:'light-level', id:'light.night', val:'5'});
  click(c, {act:'light-level', id:'switch.lamp', val:'10'});
  await tick();
  eq(calls, []);
  assert.doesNotMatch(c.entityTile(c.row('light.night')), /light-levels/);
});

test('"Confirm before switching" also guards turning a light on with a level', async () => {
  const {c, calls, toasts} = setup({confirm_toggles:['light.night']}, {'light.night':{levels:[5]}});
  click(c, {act:'light-level', id:'light.night', val:'5'});
  await tick();
  eq(calls, []);
  assert.equal(toasts.length, 1);
  assert.match(c.entityTile(c.row('light.night')), /class="mini arm"[\s\S]*Tap again/);
  click(c, {act:'light-level', id:'light.night', val:'5'});
  await tick();
  eq(calls.map(a => a[3]), [{entity_id:'light.night', brightness_pct:5}]);
  clearTimeout(c.lockArmTimer);
});

test('the light window shows the levels under the slider', () => {
  const {c} = setup({}, {'light.bed':{levels:[1, 50]}});
  const parts = c.genericParts(c.row('light.bed'));
  assert.match(parts.controls, /class="pop-dim"[\s\S]*class="light-levels"[\s\S]*data-val="1"[\s\S]*data-val="50"/);
});

test('Customise: add, remove and reset levels; only for dimmable lights', () => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), {brightness_presets:[25, 75]});
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.toast = () => {};
  let typed = '';
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {close(){}} : sel === '.ed-level-new' ? {value:typed, focus(){}} : $(sel);
  const edit = id => { c.editing = {type:'entity', id}; c.renderEditor(); return html['.aura-dialog']; };

  let dlg = edit('light.bed');
  assert.match(dlg, /Quick brightness levels/);
  assert.match(dlg, /data-act="ed-level-del" data-val="25"/);
  assert.match(dlg, /class="level-form"/);
  assert.doesNotMatch(dlg, /ed-level-reset/, 'no reset while the YAML default is used');
  assert.doesNotMatch(edit('light.plain'), /Quick brightness levels/);
  assert.doesNotMatch(edit('switch.lamp'), /Quick brightness levels/);

  c.editing = {type:'entity', id:'light.bed'};
  typed = '3';
  c.editorAction('ed-level-add', '');
  eq(c.prefs().entities['light.bed'].levels, [3, 25, 75], 'starts from the YAML default');
  typed = '1';
  c.editorAction('ed-level-add', '');
  c.editorAction('ed-level-del', '75');
  eq(c.prefs().entities['light.bed'].levels, [1, 3, 25]);
  dlg = edit('light.bed');
  assert.match(dlg, /data-act="ed-level-reset"/);
  c.editorAction('ed-level-reset', '');
  assert.equal(c.prefs().entities['light.bed'], undefined);
});

test('Customise: wrong values are refused and the list stops at 12 levels', () => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), {});
  const toasts = [];
  c.toast = t => toasts.push(t);
  c.setHTML = () => {};
  let typed = '';
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.ed-level-new' ? {value:typed, focus(){}} : $(sel);
  c.editing = {type:'entity', id:'light.bed'};
  for (const v of ['0', '101', '2.5', '', 'abc']) { typed = v; c.editorAction('ed-level-add', ''); }
  assert.equal(c.prefs().entities['light.bed'], undefined);
  assert.equal(toasts.length, 5);
  for (let n = 1; n <= 13; n++) { typed = String(n * 5); c.editorAction('ed-level-add', ''); }
  assert.equal(c.prefs().entities['light.bed'].levels.length, 12);
  assert.match(toasts.at(-1), /At most 12 levels/);
  typed = '5%';
  c.editorAction('ed-level-add', '');
  assert.equal(c.prefs().entities['light.bed'].levels.length, 12, 'an existing level is not added twice');
});

test('saved levels survive the settings clean-up, broken lists are dropped', () => {
  const {run} = loadCard();
  const out = run(`JSON.stringify(normPrefs({entities:{
    'light.a':{levels:[1, 3, 10]},
    'light.b':{levels:[0, 5]},
    'light.c':{levels:[5, 5]},
    'light.d':{levels:Array.from({length:13}, (_, i) => i + 1)},
    'light.e':{levels:[2.5]},
  }}).entities)`);
  eq(JSON.parse(out), {'light.a':{levels:[1, 3, 10]}});
});
