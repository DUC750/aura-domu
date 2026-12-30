// #479: outdoor roller shutters that count as closed with light gaps, e.g. at 19%
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (pos, {state = pos > 0 ? 'open' : 'closed', attrs = {}, own = {closed_at:19}, readonly = false} = {}) => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'cover.kid', name:'Kid', state, attrs:{device_class:'shutter', current_position:pos, supported_features:15, ...attrs}},
    {id:'cover.plain', name:'Plain', state:'open', attrs:{device_class:'shutter', current_position:19, supported_features:15}}]}), {});
  const prefs = {entities:{'cover.kid':{...own, ...(readonly ? {readonly:true} : {})}}, rooms:{}, cameras:{}, energy:{}, ui:{}};
  c.prefs = () => prefs; c.layoutPrefs = k => prefs[k] || {};
  c.queue = () => {}; c.toast = () => {};
  const calls = [];
  c._hass.callService = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); };
  return {c, calls, prefs};
};
const click = async (c, dataset) => {
  const button = {dataset, closest:() => null, matches:() => false};
  c.click({target:{closest:sel => sel === 'button' ? button : null}, preventDefault(){}, stopPropagation(){}});
  await new Promise(r => setTimeout(r, 0));
};

test('at or below the chosen position the blind is closed, above it the rest is 0–100%', () => {
  for (const [raw, state, pos] of [[0,'closed',0], [10,'closed',0], [19,'closed',0], [20,'open',1], [60,'open',50], [100,'open',100]]) {
    const row = setup(raw).c.row('cover.kid');
    assert.deepEqual([row.state, row.attrs.current_position], [state, pos], `raw ${raw}`);
  }
  assert.equal(setup(10).c.stateText(setup(10).c.row('cover.kid')), 'Closed');
  const shut = setup(0).c;
  assert.equal(shut.stateText(shut.row('cover.kid')), 'Fully closed');
});

test('nothing changes without the setting, for a gate, or without positions', () => {
  const {c} = setup(19, {own:{}});
  assert.equal(c.row('cover.kid').state, 'open');
  assert.equal(c.row('cover.plain').attrs.current_position, 19);
  assert.doesNotMatch(c.blindTile({entity:'cover.kid'}), /close_fully/);
  const gate = setup(10, {attrs:{device_class:'gate'}}).c.row('cover.kid');
  assert.deepEqual([gate.state, gate.attrs.current_position], ['open', 10], 'an open gate is never shown as closed');
  assert.equal(setup(10, {attrs:{supported_features:3}}).c.row('cover.kid').state, 'open');
  assert.equal(setup(10, {state:'unavailable'}).c.row('cover.kid').state, 'unavailable');
});

test('Close stops at the chosen position, Close fully goes all the way, positions are converted back', async () => {
  const {c, calls} = setup(100);
  await click(c, {act:'cover', cmd:'close_cover', id:'cover.kid'});
  await click(c, {act:'cover', cmd:'close_fully', id:'cover.kid'});
  await click(c, {act:'cover-preset', val:'50', id:'cover.kid'});
  await click(c, {act:'cover', cmd:'open_cover', id:'cover.kid'});
  assert.deepEqual(calls, [
    ['cover','set_cover_position',{entity_id:'cover.kid', position:19}],
    ['cover','close_cover',{entity_id:'cover.kid'}],
    ['cover','set_cover_position',{entity_id:'cover.kid', position:60}],
    ['cover','open_cover',{entity_id:'cover.kid'}]]);
});

test('Close all: each blind gets its own command, and one that is already closed is not lifted', async () => {
  const both = {entity_id:['cover.kid','cover.plain']};
  const open = setup(80);
  assert.equal(await open.c.call('covers','cover','close_cover',both,''), true);
  assert.deepEqual(open.calls, [['cover','close_cover',{entity_id:['cover.plain']}], ['cover','set_cover_position',{entity_id:'cover.kid', position:19}]]);
  const shut = setup(5);
  await shut.c.call('covers','cover','close_cover',both,'');
  assert.deepEqual(shut.calls, [['cover','close_cover',{entity_id:['cover.plain']}]]);
  const other = setup(80, {own:{}});
  await other.c.call('covers','cover','close_cover',both,'');
  assert.deepEqual(other.calls, [['cover','close_cover',both]], 'without the setting it stays one call');
});

test('a chosen position reads back as the same number for every gap', () => {
  for (let gap = 1; gap <= 60; gap++) for (const p of [5,10,20,25,50,75,95,100]) {
    const raw = Math.round(gap + p * (100 - gap) / 100), {c} = setup(raw, {own:{closed_at:gap}});
    assert.equal(c.row('cover.kid').attrs.current_position, p, `gap ${gap}, position ${p}`);
  }
});

test('Close fully is on the tile and in the window, off when the blind is fully closed, hidden for view only', () => {
  const {c} = setup(19);
  assert.match(c.blindTile({entity:'cover.kid'}), /data-cmd="close_fully" data-id="cover.kid" >Close fully/);
  assert.match(c.deviceParts(c.row('cover.kid')).controls, /close_fully/);
  assert.match(setup(0).c.blindTile({entity:'cover.kid'}), /data-cmd="close_fully" data-id="cover.kid" disabled/);
  assert.doesNotMatch(setup(19, {readonly:true}).c.blindTile({entity:'cover.kid'}), /close_fully/);
});

test('the setting: on takes the current position, fine steps, off removes it', () => {
  const {c, prefs} = setup(19, {own:{}});
  c.editEntity = (id, change) => { change(prefs.entities[id] ||= {}); c.model = null; };
  c.editing = {type:'entity', id:'cover.kid'}; c.renderEditor = () => {};
  const act = val => c.editorAction('ed-gap', val), gap = () => prefs.entities['cover.kid'].closed_at;
  const html = () => c.coverGapEditor(c.row('cover.kid'), prefs.entities['cover.kid']);
  assert.match(html(), /data-val="off" aria-pressed="true"/);
  act('on'); assert.equal(gap(), 19);
  act('1'); act('1'); assert.equal(gap(), 21);
  assert.match(html(), /Use the current position: 19%/, 'the real position, not the converted one');
  assert.match(html(), /<b class="ed-gap">21%<\/b>/);
  act('-1'); assert.equal(gap(), 20);
  act('now'); assert.equal(gap(), 19);
  act('off'); assert.equal(gap(), undefined);
});

test('the blind keeps its gap while it moves, when only its state changes', () => {
  const {c} = setup(60), at = (state, pos) => {
    const prev = c._hass.states, old = prev['cover.kid'], attributes = {...old.attributes, current_position:pos};
    if (pos == null) delete attributes.current_position;
    const next = {...prev, 'cover.kid':{...old, state, attributes}};
    c._hass.states = next;
    const quick = c.refreshStates(prev, next);
    if (!quick) c.model = null;
    const row = c.row('cover.kid');
    return [quick, row.state, row.attrs.current_position];
  };
  c.getModel();
  assert.deepEqual(at('closing', 40), [true, 'closing', 26]);
  assert.deepEqual(at('open', 19), [true, 'closed', 0]);
  assert.deepEqual(at('closed', 0), [true, 'closed', 0]);
  assert.equal(c.stateText(c.row('cover.kid')), 'Fully closed');
  assert.deepEqual(at('open', 100), [true, 'open', 100]);
  assert.deepEqual(at('open', null), [false, 'open', undefined]);
  assert.deepEqual(at('open', 19), [false, 'closed', 0]);
});
