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
