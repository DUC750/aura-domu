import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const fan = {id:'fan.ceiling', name:'Ceiling', area:'den', state:'on'};
const relay = {id:'switch.desk_fan', name:'Desk fan', area:'den', state:'off'};
const thermostat = {id:'climate.den', area:'den', state:'heat', attrs:{hvac_modes:['off','heat'], current_temperature:21, temperature:22}};

function setup(entities, config = {}) {
  const c = cardWith(makeHass({areas:[{id:'den', name:'Den'}], entities}), config);
  c.queue = c.renderPageScene = () => {};
  c.$ = () => ({dataset:{}, style:{setProperty(){}}, querySelector:()=>null});
  c.html = {};
  c.setHTML = (key, value) => { c.html[key] = value; };
  return c;
}

function climate(c) {
  clearTimeout(c.prefsTimer);
  c.renderClimate(c.getModel().rooms);
  return c.html['#climate-body'];
}

test('#165: native fans, detected switches and user overrides share one section', () => {
  const c = setup([fan, relay, {id:'switch.relay', area:'den', state:'off'}, {id:'fan.hidden', area:'den', state:'on'}]);
  c.setPrefs(p=>{
    p.entities['switch.relay'] = {kind:'fan', name:'Biurko'};
    p.entities['fan.hidden'] = {hidden:true};
  });
  const html = climate(c);
  assert.match(html, /Wentylatory<\/h2>/);
  assert.match(html, /Biurko/);
  assert.doesNotMatch(html, /fan\.hidden/);
  for (const id of [fan.id, relay.id, 'switch.relay']) {
    assert.equal(html.split('data-act="details" data-id="' + id + '"').length, 2);
    assert.equal(c.ownTileGroup(c.row(id)), 'fans');
  }
});

test('#165: old custom tiles are not duplicated and other additions stay in place', () => {
  const c = setup([fan, {id:'switch.pump', state:'off'}]);
  assert.ok(!c.pickOptions('tab_add','climate').options.some(([id])=>id === fan.id));
  c.editTabTile('climate','add',fan.id);
  c.editTabTile('climate','add','switch.pump');
  const [other, fans] = climate(c).split('Wentylatory');
  assert.match(other, /switch\.pump/);
  assert.doesNotMatch(other, /fan\.ceiling/);
  assert.match(fans, /fan\.ceiling/);
  c.editTabTile('climate','hide','fan:' + fan.id);
  assert.doesNotMatch(climate(c), /Wentylatory|fan\.ceiling/);
  c.editTabTile('climate','reset');
  assert.match(climate(c), /Wentylatory/);
});

test('#165: Climate stays separate from Heating and supports section ordering and reset', () => {
  const c = setup([fan, thermostat]);
  assert.equal(c.tabVisible('climate'), true);
  const html = climate(c);
  assert.match(html, /Pomieszczenia[\s\S]*Wentylatory/);
  c.tabEdit = 'climate';
  assert.match(climate(c), /data-act="section-up" data-val="fans"/);
  c.tabEdit = null;
  c.moveSection('climate','fans',-1,['rooms','fans']);
  assert.match(climate(c), /Wentylatory[\s\S]*Pomieszczenia/);
  c.moveSection('climate','fans',0,[]);
  assert.equal(climate(c), html);
  c.renderHeating();
  assert.doesNotMatch(c.html['#heating-body'], /Wentylatory|fan\.ceiling/);
  assert.equal(setup([thermostat]).climateMerged(), true);
});

test('#165: unavailable fans keep their status without a toggle, including on own tabs', () => {
  const c = setup([{...fan, area:undefined, state:'unavailable'}]);
  c.setPrefs(p=>{ p.own.own1 = {name:'Test', icon:'fan', tiles:{add:[fan.id]}}; });
  const html = climate(c);
  c.renderOwnTab('own1');
  for (const body of [html, c.html['#own1-body']]) {
    assert.match(body, /Wentylatory[\s\S]*data-off="true"[\s\S]*fan\.ceiling/);
    assert.doesNotMatch(body, /data-act="toggle"/);
  }
});

test('#165: no empty section for unrelated devices, hidden fans or reclassified switches', () => {
  const c = setup([relay, {id:'fan.filter', name:'Air purifier', state:'on'}, {id:'fan.purifier', name:'Air purifier', area:'den', state:'off'}, {id:'humidifier.mist', area:'den', state:'on'}]);
  c.setPrefs(p=>{ p.entities[relay.id] = {kind:'other'}; });
  assert.doesNotMatch(climate(c), /Wentylatory/);
  assert.equal(c.ownTileGroup(c.row(relay.id)), 'switches');
});

test('#165: repeated room entries keep their configured name and read-only state', () => {
  const item = {entity:'switch.relay', type:'fan', name:'Poddasze'};
  const c = setup([{id:item.entity, area:'den', state:'on'}], {rooms:[{id:'den', name:'Den', lights:[item,item]}]});
  c.setPrefs(p=>{ p.entities[item.entity] = {readonly:true}; });
  const html = climate(c);
  assert.match(html, /Wentylatory[\s\S]*Poddasze/);
  assert.equal(html.split('data-act="details" data-id="switch.relay"').length, 2);
  assert.doesNotMatch(html, /data-act="toggle"/);
});
