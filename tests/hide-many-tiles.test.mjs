// Several tiles hidden in one go, and the lamps of a camera that are no room lights.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const lights = 'room-grid:lights:living', sensors = 'room-grid:sensors:living';
function setup() {
  const c = cardWith(makeHass({language:'en',areas:[{id:'living',name:'Living'}],entities:[
    ...['ceiling','desk','wall'].map(n=>({id:`light.${n}`,name:n,area:'living',state:'off'})),
    ...['door','window'].map(n=>({id:`binary_sensor.${n}`,name:n,area:'living',state:'off',attrs:{device_class:'window'}})),
  ]}));
  const html = {}, body = {contains:()=>false};
  c.ui.page = 'room'; c.ui.area = 'living'; c.queue = c.toast = () => {};
  c.$ = sel => sel === '#room-body' ? body : null; c.setHTML = (k,v) => { html[k] = v; };
  c.toggleDraft(c.pageScope(),on=>{ c.editMode = on; });
  const render = () => { c.pickedTools = ''; c.renderRoom(c.getModel().rooms); return html['#room-body']; };
  const press = act => { const b = {dataset:{act},closest:s=>s === 'button' ? b : null}; c.click({target:b,preventDefault(){},stopPropagation(){}}); };
  const tap = (tab,val) => { const slot = {querySelector:()=>({dataset:{tab,val}})}; c.click({target:{closest:s=>s === '.tile-edit-item' ? slot : null},detail:1,preventDefault(){},stopPropagation(){}}); };
  return {c,render,press,tap};
}
const hidden = (c,tab) => plain(c.tabCustom(tab).hide).sort();

test('tiles of two sections are marked and hidden together, one Undo brings all back', () => {
  const {c,render,press,tap} = setup();
  render(); assert.match(c.draftBar(),/data-act="marks-start"/);
  press('marks-start'); render();
  assert.doesNotMatch(render(),/tile-grip/); assert.doesNotMatch(c.draftBar(),/marks-hide/);
  tap(lights,'entity:light.desk'); tap(sensors,'entity:binary_sensor.door'); render();
  assert.match(c.draftBar(),/Selected: 2[\s\S]*data-act="marks-hide">Hide</);
  press('marks-hide');
  assert.deepEqual(hidden(c,lights),['entity:light.desk']); assert.deepEqual(hidden(c,sensors),['entity:binary_sensor.door']);
  assert.equal(c.marking(),null); assert.doesNotMatch(render(),/tile-pick[^>]*data-val="entity:light.desk"/);
  press('draft-undo');
  assert.deepEqual([hidden(c,lights),hidden(c,sensors)],[[],[]]);
  press('draft-redo'); assert.equal(hidden(c,lights).length,1);
});

test('the whole section in one tap, a second tap unmarks, and leaving the page ends the marking', () => {
  const {c,render,press,tap} = setup();
  press('marks-start'); render(); tap(lights,'entity:light.desk'); render(); press('marks-section'); render();
  assert.match(c.draftBar(),/Selected: 3/); assert.doesNotMatch(c.draftBar(),/marks-section/);
  tap(lights,'entity:light.wall'); render(); press('marks-hide');
  assert.deepEqual(hidden(c,lights),['entity:light.ceiling','entity:light.desk']);
  press('marks-start'); c.closeEdit(c.pageScope()); assert.equal(c.marking(),null);
});

test('a room can hide more than 80 tiles', () => {
  const {c} = setup();
  c.setPrefs(q=>{ q.ui.tab_tiles = {[sensors]:{hide:Array.from({length:120},(_,i)=>`entity:binary_sensor.s${i}`)}}; });
  assert.equal(c.tabCustom(sensors).hide.length,120);
});

test('infrared and illuminator of a camera are no room lights, a floodlight is, and an own choice wins', () => {
  const light = (id,name,device) => ({id:`light.${id}`,name,device,state:'off',platform:'dahua'});
  const hass = makeHass({language:'en',areas:[{id:'y',name:'Yard'}],devices:[{id:'cam',area:'y',name:'Yard cam'},{id:'sauna',area:'y',name:'Sauna'}],entities:[
    {id:'camera.yard',name:'Yard cam',device:'cam'},light('yard_infrared','Infrared','cam'),light('yard_illuminator','Illuminator','cam'),light('yard_ir','IR light','cam'),
    light('yard_floodlight','Floodlight','cam'),light('sauna_infrared','Infrared','sauna'),light('yard_first','First lamp','cam')]});
  const ids = c => plain(c.getModel().roomsCfg[0].lights.map(x=>x.entity)).sort();
  assert.deepEqual(ids(cardWith(hass)),['light.sauna_infrared','light.yard_first','light.yard_floodlight']);
  const c = cardWith(hass); c.editEntity('light.yard_infrared',o=>{ o.kind = 'light'; });
  assert.ok(ids(c).includes('light.yard_infrared'));
});
