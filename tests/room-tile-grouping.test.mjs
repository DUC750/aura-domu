import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, withTileTools} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const lights = ['entity:light.ceiling','entity:light.desk','entity:light.wall'];
const living = 'room-grid:lights:living', other = 'room-grid:lights:office';
const plain = value => JSON.parse(JSON.stringify(value));

function setup() {
  const c = cardWith(makeHass({language:'en',areas:[{id:'living',name:'Living'},{id:'office',name:'Office'}],entities:[
    ...['ceiling','desk','wall'].map(name=>({id:`light.${name}`,name,area:'living',state:'on'})),
    {id:'light.office',name:'Office lamp',area:'office',state:'on'},
    {id:'sensor.temp',name:'Temperature',area:'living',state:'22',attrs:{device_class:'temperature',unit_of_measurement:'°C'}},
  ]}));
  const html = {}, body = {contains:()=>true};
  withTileTools(c);
  c.ui.page = 'room';
  c.ui.area = 'living';
  c.editMode = true;
  c.queue = c.toast = () => {};
  c.$ = sel => sel === '#room-body' ? body : null;
  c.setHTML = (key,value) => { html[key] = value; };
  const render = () => { c.renderRoom(c.getModel().rooms); return html['#room-body']; };
  const click = (dataset,bar = false) => {
    const button = {dataset,closest:sel=>sel === 'button' ? button : sel === '.tile-edit-bar' && bar ? {} : null};
    c.click({target:button,preventDefault(){},stopPropagation(){}});
  };
  return {c,render,click};
}

test('Room Customise reuses header and move actions inside the light grid', () => {
  const {c,render,click} = setup();
  assert.match(render(),/data-act="own-sep-add" data-val="room-grid:lights:living"/);
  c.openEditor = value => { c.editing = value; };
  click({act:'own-sep-add',val:living});
  assert.equal(c.editing?.type,'ownsep');

  click({act:'tab-tile-down',tab:living,val:lights[0],order:JSON.stringify(lights)},true);
  assert.deepEqual(plain(c.tabCustom(living).order),[lights[1],lights[0],lights[2]]);
  assert.equal(c.ownSepEdit(living,'add','','Reading <corner>'),true);
  assert.equal(c.ownSepEdit(living,'move-to',lights[0],'s1'),true);
  assert.match(render(),/Reading &lt;corner&gt;[\s\S]*data-act="tab-tile-hide"[^>]*data-val="entity:light.ceiling"/);
  assert.doesNotMatch(render(),/Reading <corner>/);

  click({act:'tab-tile-hide',tab:living,val:'sep:s1'},true);
  assert.doesNotMatch(render(),/data-id="light.ceiling"/);
  click({act:'tab-tile-show',tab:living,val:'sep:s1'});
  assert.match(render(),/data-id="light.ceiling"/);
  click({act:'tab-tile-hide',tab:living,val:lights[0]},true);
  assert.doesNotMatch(render(),/data-id="light.ceiling"/);
  click({act:'tab-tile-show',tab:living,val:lights[0]});
  assert.match(render(),/data-id="light.ceiling"/);
  assert.deepEqual(plain(c.tabCustom(living).order),[lights[1],lights[2],'sep:s1',lights[0]]);
});

test('room groups survive backup, new discovery and a device temporarily leaving the room', () => {
  const {c} = setup();
  c.ownSepEdit(living,'add','','Reading');
  c.ownSepEdit(living,'move-to',lights[0],'s1');
  const copy = setup();
  assert.equal(copy.c.importPrefs(c.backupText()),true);
  copy.c.editEntity('light.ceiling',e=>{ e.room = 'office'; });
  assert.doesNotMatch(copy.render(),/data-id="light.ceiling"/);
  assert.equal(copy.c.ownSepEdit(living,'rename','sep:s1','Reading lamps'),true);
  assert.ok(copy.c.tabCustom(living).order.includes(lights[0]));
  copy.c.editEntity('light.ceiling',e=>{ delete e.room; });
  assert.match(copy.render(),/Reading lamps[\s\S]*data-id="light.ceiling"/);
  const layout = copy.c.roomTileGroups(copy.c.tabCustom(living),[...lights,'entity:light.new']);
  assert.ok(layout[0].keys.includes('entity:light.new'));
  assert.ok(layout[1].keys.includes(lights[0]));
});

test('room reset clears only the active room’s layouts and keeps entity and custom-tab preferences', () => {
  const {c,render,click} = setup();
  const virtual = `virtual:${'a'.repeat(32)}`;
  c.gotPrefs('user',{v:1,entities:{'sensor.temp':{hidden:true}},own:{own1:{icon:'tree',tiles:{add:['sensor.temp']}}},ui:{tab_tiles:{
    'room:living':{hide:[virtual]},[other]:{hide:['entity:light.office']},
  }}});
  c.ownSepEdit(living,'add','','Reading');
  assert.match(render(),/data-act="tab-reset" data-val="room:living"/);
  assert.equal(c.ownSepEdit(other,'add','','Wrong room'),false);
  click({act:'tab-reset',val:'room:living'});
  assert.deepEqual(plain(c.uiPrefs().tab_tiles),{[other]:{hide:['entity:light.office']}});
  assert.equal(c.prefs().entities['sensor.temp'].hidden,true);
  assert.deepEqual(plain(c.tabCustom('own1').add),['sensor.temp']);
  c.editMode = false;
  assert.doesNotMatch(render(),/tile-edit-item|data-sep|own-sep-add/);
  for (const id of lights) assert.ok(render().includes(`data-id="${id.slice(7)}"`));
});
