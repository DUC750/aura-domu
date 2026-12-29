// #37: każda roleta ma własne przyciski pozycji (domyślnie 25/50/75), ustawiane w oknie urządzenia, bez wpływu na inne rolety
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (prefs = {}) => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'cover.left', name:'Left', state:'open', attrs:{current_position:50, supported_features:15}},
    {id:'cover.right', name:'Right', state:'closed', attrs:{current_position:0, supported_features:3}}]}), {});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  const calls = [];
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); };
  return {c, calls};
};

test('a blind with position support shows the default buttons, one without position shows none', () => {
  const {c} = setup();
  const left = c.blindTile({entity:'cover.left'});
  assert.match(left, /class="blind-presets"/);
  for (const p of [25, 50, 75]) assert.match(left, new RegExp(`data-act="cover-preset" data-id="cover.left" data-val="${p}"`));
  assert.match(left, /class="mini on" data-act="cover-preset" data-id="cover.left" data-val="50"/);
  assert.doesNotMatch(c.blindTile({entity:'cover.right'}), /blind-presets/);
});

test('own positions per blind, an empty list hides the buttons', () => {
  const {c} = setup({'cover.left':{presets:[30, 80]}});
  const left = c.blindTile({entity:'cover.left'});
  assert.match(left, /data-val="30"[\s\S]*data-val="80"/);
  assert.doesNotMatch(left, /data-val="25"/);
  const none = setup({'cover.left':{presets:[]}}).c.blindTile({entity:'cover.left'});
  assert.doesNotMatch(none, /blind-presets/);
});

test('a position button moves only that blind', async () => {
  const {c, calls} = setup();
  const button = {dataset:{act:'cover-preset', id:'cover.left', val:'25'}, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
  await new Promise(r => setTimeout(r, 0));
  const call = calls.find(a => a[2] === 'set_cover_position');
  assert.ok(call, 'set_cover_position was called');
  assert.deepEqual(call[3], {entity_id:'cover.left', position:25});
});

test('only blinds get the position buttons setting, not gates or doors', () => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'cover.left', name:'Left', state:'open', attrs:{current_position:50, supported_features:15, device_class:'shade'}},
    {id:'cover.drive_gate', name:'Drive gate', state:'closed', attrs:{current_position:0, supported_features:15, device_class:'gate'}}]}), {});
  const html = {};
  c.setHTML = (k,v) => { html[k] = v; };
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);
  c.editing = {type:'entity', id:'cover.left'}; c.renderEditor();
  assert.match(html['.aura-dialog'], /data-act="ed-preset"/);
  c.editing = {type:'entity', id:'cover.drive_gate'}; c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /data-act="ed-preset"/);
});

test('position buttons are chosen in the editor: up to four, off again, and back to the default', () => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'cover.left', name:'Left', state:'open', attrs:{current_position:50, supported_features:15, device_class:'shade'}}]}), {});
  c.editing = {type:'entity', id:'cover.left'};
  c.renderEditor = () => {};
  const pick = val => { c.editorAction('ed-preset', val); return [...c.coverPresets('cover.left')].join(); };
  assert.equal(pick('10'), '10,25,50,75');
  assert.equal(pick('90'), '10,25,50,75');
  assert.equal(pick('50'), '10,25,75');
  assert.equal(pick('reset'), '25,50,75');
});
