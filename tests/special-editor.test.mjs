import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const id = 't'+'a'.repeat(32);
const prefs = name=>({own:{own1:{icon:'tree',tiles:name ? {special:{[id]:{type:'sample',options:{name,entity:'sensor.temp'}}}} : {}}}});
function setup(name, enabled = true) {
  const {AuraDomu,run} = loadCard({specialTileCreation:true}), c = new AuraDomu();
  if (enabled) run(`specialTileTypes = ()=>[{
  type:'sample',
  clean(o) { return typeof o.name === 'string' && o.name.trim() && o.name.length <= 120 && ENTITY_REF.test(o.entity) ? {name:o.name.trim(),entity:o.entity} : null; },
  label:o=>o.name,
  render:o=>({html:'<article class="tile">'+escapeHTML(o.name)+'</article>'}),
  editor:{
    title:'Sample <tile>',
    defaults:{name:'',entity:''},
    render:(o,pick)=>'<label>Name<input class="ed-input" name="name" maxlength="120" value="'+escapeHTML(o.name)+'"></label>'+pick('entity'),
    picker:field=>['entity','sensors'].includes(field) ? {title:'Sensor',max:1,accept:r=>r.domain==='sensor'} : null
  }
}];
  globalThis.crypto = {getRandomValues:a=>a.fill(1)};`);
  c.config = {};
  c._hass = makeHass({entities:[{id:'sensor.temp',state:'21'},{id:'light.lamp',state:'on'}]});
  c.applyLang();
  c.ui.page = c.tabEdit = 'own1';
  c.queue = c.toast = ()=>{};
  const dlg = {showModal(){ this.open = true; },close(){ this.open = false; c.editing = null; }};
  c.$ = sel=>sel === '.aura-dialog' ? dlg : null;
  c.setHTML = (sel,html)=>{ if (sel === '.aura-dialog') c.html = html; };
  c.gotPrefs('user',prefs(name));
  return c;
}
function pick(c,kind,id,value) {
  c.picking = {kind,id};
  c.choosePicked(value);
}

test('only available types appear and the entity picker remains unchanged',()=>{
  const c = setup(null,false);
  assert.ok(c.pickOptions('tab_add','own1').options.some(([k])=>k==='special:departures'));
  c.row('sensor.temp').hidden = true;
  assert.ok(c.pickOptions('tab_add','own1').options.every(([k])=>!['special:departures','special:media','special:parcels'].includes(k)));
  pick(c,'tab_add','own1','special:sample');
  assert.ok(!c.editing);
  pick(c,'tab_add','own1','light.lamp');
  assert.equal(c.tabCustom('own1').add[0],'light.lamp');
});

test('add and cancel never persist drafts, reject invalid fields and use existing picker filters',()=>{
  const c = setup(), before = c.backupText();
  assert.ok(!c.pickOptions('tab_add','media').options.some(([k])=>['special:departures','special:media','special:parcels'].includes(k)));
  pick(c,'tab_add','own1','special:sample');
  assert.match(c.html,/Sample &lt;tile&gt;/);
  c.editorAction('ed-special-save');
  assert.match(c.html,/role="alert"/);
  c.editing.draft.name = 'New';
  pick(c,'special','entity','light.lamp');
  assert.equal(c.editing.draft.entity,'');
  pick(c,'special','entity','sensor.temp');
  assert.equal(c.editing.draft.entity,'sensor.temp');
  c.$('.aura-dialog').close();
  assert.equal(c.backupText(),before);
  pick(c,'tab_add','own1','special:sample');
  assert.equal(c.editing.draft.name,'');
  c.editing.draft.name = 'Saved';
  pick(c,'special','entity','sensor.temp');
  c.editorAction('ed-special-save');
  assert.equal(Object.values(c.tabCustom('own1').special)[0].options.name,'Saved');
  assert.equal(c.editing,null);
});

test('editing isolates options, preserves the key and escapes the label',()=>{
  const c = setup('<img>');
  c.openSpecialTileEditor('own1',id);
  assert.doesNotMatch(c.html,/<img>/);
  c.editing.draft.name = 'Edited';
  assert.equal(c.tabCustom('own1').special[id].options.name,'<img>');
  c.editorAction('ed-special-save');
  assert.equal(c.tabCustom('own1').special[id].options.name,'Edited');
  assert.equal(Object.keys(c.tabCustom('own1').special).length,1);
});

test('stale dialogs cannot overwrite changed or deleted data or save to another account',()=>{
  for (const change of [c=>c.gotPrefs('user',prefs('remote')),c=>c.gotPrefs('user',prefs()),c=>{ c.ui.page='home'; },c=>{ c._hass.user={id:'someone_else'}; }]) {
    const c = setup('Initial');
    c.openSpecialTileEditor('own1',id);
    c.editing.draft.name = 'Late';
    change(c);
    c.setPrefs = ()=>assert.fail('stale write');
    c.editorAction('ed-special-save');
    assert.match(c.html,/role="alert"/);
    assert.equal(c.editing.draft.name,'Late');
  }
});

test('multi-select keeps missing references until removed and enforces the draft limit',()=>{
  const c = setup('Initial'), before = c.backupText();
  c.openSpecialTileEditor('own1',id);
  const draft = c.editing.draft;
  draft.sensors = ['sensor.missing'];
  const p = c.pickOptions('special','sensors');
  assert.ok(p.multi && p.options.some(([key])=>key === 'sensor.missing'));
  c.picking = {kind:'special',id:'sensors',selected:new Set(p.selected)};
  c.choosePicked('sensor.temp');
  assert.equal(draft.sensors[0],'sensor.missing');
  c.choosePicked('sensor.missing');
  c.choosePicked('sensor.temp');
  assert.deepEqual(Array.from(draft.sensors),['sensor.temp']);
  c.ui.page = 'home';
  c.choosePicked('sensor.temp');
  assert.equal(draft.sensors.length,1);
  assert.equal(c.backupText(),before);
});
