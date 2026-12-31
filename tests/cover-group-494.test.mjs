// #494: a cover group shows its blinds in the window, and a group without "Show as" is recognised by its members
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const blind = (id,name,extra = {},state = 'open') => ({id:`cover.${id}`,name,state,attrs:{device_class:'blind',current_position:50,supported_features:15,...extra}});
const group = (ids,extra = {},id = 'cover.group') => ({id,name:'Open plan',state:'open',attrs:{supported_features:15,entity_id:ids,...extra}});
const card = (entities,cfg = {}) => cardWith(makeHass({language:'en',areas:[{id:'kitchen',name:'Kitchen'},{id:'living',name:'Living room'}],entities}),cfg);
const members = (c,id = 'cover.group') => c.deviceParts(c.row(id)).members;

test('the window of a group lists its blinds with their own buttons, in the order of the group', () => {
  const c = card([blind('a','Left'),blind('b','Right <b>'),group(['cover.b','cover.a','cover.gone'],{device_class:'blind'})]);
  const html = members(c);
  assert.match(html,/In this group/);
  assert.ok(html.indexOf('data-id="cover.b"') < html.indexOf('data-id="cover.a"'));
  for (const id of ['cover.a','cover.b']) for (const cmd of ['open_cover','stop_cover','close_cover'])
    assert.match(html,new RegExp(`data-act="cover" data-cmd="${cmd}" data-id="${id}"`));
  assert.match(html,/aria-label="Right &lt;b&gt;"/);
  assert.doesNotMatch(html,/cover\.gone|<b>Right <b>/);
});

test('a single blind has no list; a view-only blind stays without buttons', () => {
  const c = card([blind('a','Left'),blind('b','Right'),group(['cover.a','cover.b'],{device_class:'blind'})]);
  assert.equal(members(c,'cover.a'),null);
  c.setPrefs(p=>{ p.entities['cover.b'] = {readonly:true}; });
  assert.match(members(c),/data-id="cover.a"/);
  assert.match(members(c),/<b>Right<\/b>/);
  assert.doesNotMatch(members(c),/data-id="cover.b"/);
});

test('blinds with the same name also show the room', () => {
  const c = card([{...blind('a','Blind'),area:'kitchen'},{...blind('b','Blind'),area:'living'},group(['cover.a','cover.b'])]);
  assert.match(members(c),/Blind · Kitchen/);
  assert.match(members(c),/Blind · Living room/);
});

test('a group without a class is a blind only when every member is one', () => {
  const gate = {id:'cover.gate',name:'Driveway',state:'closed',attrs:{device_class:'gate',supported_features:11}};
  const kind = (ids,extra) => { const c = card([blind('a','Left'),blind('b','Right'),gate,group(ids,extra)]); return c.coverKindOf(c.row('cover.group')); };
  assert.equal(kind(['cover.a','cover.b']),'shade');
  assert.equal(kind(['cover.a','cover.gate']),'other');
  assert.equal(kind(['cover.a','cover.gone']),'other');
  assert.equal(kind([]),'other');
  assert.equal(kind(['cover.a'],{device_class:'gate'}),'gate');
});

test('groups that contain each other do not hang', () => {
  const c = card([group(['cover.two']),group(['cover.group'],{},'cover.two')]);
  assert.equal(c.coverKindOf(c.row('cover.group')),'other');
});

test('a gate inside a group still needs the second tap', () => {
  const c = card([blind('a','Left'),{id:'cover.gate',name:'Driveway',state:'closed',attrs:{device_class:'gate',supported_features:11}},group(['cover.a','cover.gate'])]);
  assert.match(members(c),/data-act="gate-open" data-id="cover.gate"/);
});
