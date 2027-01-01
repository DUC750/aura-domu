import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tabs = {own1:{name:'Auto',icon:'mdi:car-electric',tiles:{add:['lock.car','switch.car_climate']}}};
function setup(config) {
  const {AuraDomu} = loadCard(), card = new AuraDomu();
  card.queue = () => {};
  card._hass = {...makeHass({}),user:{id:'u',is_admin:true}};
  card.setConfig(config);
  return card;
}
const plain = value => JSON.parse(JSON.stringify(value));

test('own tabs and menu names come from managed YAML',()=>{
  const card = setup({managed:{customTabs:tabs,navigation:{names:{rooms:'Stanze'}}}});
  assert.deepEqual(plain(card.ownTabs()),tabs);
  assert.equal(card.sharedArea('navigation').names.rooms,'Stanze');
});
test('an invalid or unknown section is ignored',()=>{
  const card = setup({managed:{customTabs:{own9:{name:'x'}},nope:{}}});
  assert.equal(card.sharedArea('customTabs'),undefined);
  assert.equal(card.sharedArea('nope'),undefined);
});
test('a managed area is read-only in the UI',()=>{
  const card = setup({managed:{customTabs:tabs}});
  card.toast = () => {};
  assert.equal(card.editSharedArea('customTabs',()=>assert.fail('must not edit')),true);
});
test('an open admin draft does not offer editing of a managed area, and Aura names the YAML as the source',()=>{
  const card = setup({managed:{customTabs:tabs,navigation:{},entities:{}}}), toasts = [];
  card.toast = text=>toasts.push(text);
  const draft = {base:null,enabled:true,sections:{customTabs:{own1:{name:'Draft'}},navigation:{},entities:{},rooms:{}}};
  card.activeSharedDraft = () => draft;
  assert.equal(card.canEditOwnTabs(),false);
  assert.equal(card.canPlaceDevices(),false);
  assert.equal(card.tabHideButton('climate'),'');
  assert.equal(card.ownSave(()=>assert.fail('must not edit')),false);
  assert.deepEqual(toasts,['Z konfiguracji YAML']);
  assert.match(card.savedWhere(true,false,'navigation'),/Z konfiguracji YAML/);
  card.managed = {};
  assert.equal(card.canEditOwnTabs(),true);
  assert.match(card.savedWhere(true,false,'navigation'),/Wspólna konfiguracja pulpitu/);
});
test('a managed section replaces the personal one, which comes back without it',()=>{
  const card = setup({});
  card._hass = {...makeHass({entities:[{id:'light.a',name:'A',state:'on'},{id:'light.b',name:'B',state:'on'}]}),user:{id:'u',is_admin:true}};
  card.prefs().entities['light.a'] = {name:'Mine'};
  const names = () => { card.invalidate(); return plain(['light.a','light.b'].map(id=>card.layoutPrefs('entities')[id]?.name ?? '')); };
  card.setConfig({managed:{entities:{'light.b':{name:'YAML'}}}});
  assert.deepEqual(names(),['','YAML']);
  card.setConfig({});
  assert.deepEqual(names(),['Mine','']);
});
