// groups of blinds and gates: no way around the question of a gate, one command for each blind
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const cover = (id,position,attrs = {}) => ({id:`cover.${id}`,name:id,state:position ? 'open' : 'closed',attrs:{device_class:'shutter',supported_features:15,current_position:position,...attrs}});
const gate = (id,position) => cover(id,position,{device_class:'gate'});
const group = (id,members,position,attrs = {}) => cover(id,position,{entity_id:members.map(x=>`cover.${x}`),...attrs});
const person = (state = 'on',id = 'person') => ({id:`binary_sensor.${id}`,name:id,state,attrs:{device_class:'occupancy'}});
const setup = (entities,prefs = {}) => {
  const c = cardWith(makeHass({areas:[{id:'salon',name:'Salon'}],entities:entities.map(e=>({area:'salon',...e}))})), calls = [];
  const dialog = {open:false,showModal(){ this.open = true; },close(){ this.open = false; c.gateAsk = null; },querySelector:()=>null,contains:()=>false};
  c._hass.callService = async (...a) => { calls.push(plain(a.slice(1,3))); };
  c.queue = () => {}; c.toast = () => {}; c.renderEditor = () => {}; c.renderPopup = () => {}; c.signatures = {};
  c.$ = sel => sel === '.aura-dialog' ? dialog : null;
  c.setPrefs(p=>{ for (const [id,v] of Object.entries(prefs)) p.entities[`cover.${id}`] = v; }); clearTimeout(c.prefsTimer);
  return {c,calls,dialog};
};
const click = (c,dataset) => { const button = {dataset,closest:s=>s === 'button' ? button : null}; c.click({target:button,detail:1,preventDefault(){},stopPropagation(){}}); clearTimeout(c.lockArmTimer); };
const checks = (...ids) => ({gate_check:(ids.length ? ids : ['person']).map(x=>`binary_sensor.${x}`)});

test('the slider of a group asks when a gate inside has something in its way', () => {
  const list = on => [cover('blind',100),gate('gate',0),group('all',['blind','gate'],50),person(on)];
  const busy = setup(list('on'),{gate:checks()});
  busy.c.coverPos('cover.all',60);
  assert.deepEqual(busy.calls,[]);
  assert.equal(busy.c.gateAsk.id,'cover.all'); assert.equal(busy.c.gateAsk.position,60);
  const clear = setup(list('off'),{gate:checks()});
  clear.c.coverPos('cover.all',60);
  assert.deepEqual(clear.calls,[['set_cover_position',{entity_id:'cover.all',position:60}]]);
});

test('sensors chosen on a group inside another group count too', () => {
  const {c} = setup([gate('gate',0),group('inner',['gate'],0,{device_class:'gate'}),group('outer',['inner'],0,{device_class:'gate'}),person()],{inner:checks()});
  assert.equal(c.gateHeld('cover.outer','close_cover'),true);
});

test('a position equal to the average of a group still asks, and still needs the second tap', () => {
  const list = on => [cover('blind',100),gate('gate',0),group('all',['blind','gate'],50,{device_class:'gate'}),person(on)];
  const busy = setup(list('on'),{gate:checks()});
  click(busy.c,{act:'cover-preset',id:'cover.all',val:'50'});
  assert.deepEqual(busy.calls,[]); assert.equal(busy.c.gateAsk.id,'cover.all');
  const clear = setup(list('off'),{gate:checks()});
  click(clear.c,{act:'cover-preset',id:'cover.all',val:'50'});
  assert.deepEqual(clear.calls,[]);
  click(clear.c,{act:'cover-preset',id:'cover.all',val:'50'});
  assert.equal(clear.calls.length,1);
});

test('a view-only blind gets no command of its own when its group is split', async () => {
  const close = async prefs => { const x = setup([cover('a',100),cover('b',100),cover('c',100),group('all',['a','b','c'],100)],prefs);
    await x.c.call('cover.all:close_cover','cover','close_cover',{entity_id:'cover.all'},''); return x.calls; };
  assert.deepEqual(await close({a:{closed_at:20},b:{readonly:true}}),[['close_cover',{entity_id:['cover.c']}],['set_cover_position',{entity_id:'cover.a',position:20}]]);
  assert.deepEqual(await close({a:{closed_at:20,readonly:true}}),[['close_cover',{entity_id:['cover.b','cover.c']}]],'the group itself is not closed over the light gaps');
});

test('light gaps on a group and on its blind: one command for each, the blind goes first', () => {
  const list = [cover('a',100),cover('b',100),group('all',['a','b'],100)], both = setup(list,{a:{closed_at:20},all:{closed_at:15}}).c;
  const want = ['cover.a 20','cover.b 15'], sent = (c,ids) => plain(c.coverCalls('close_cover',{entity_id:ids})).map(([,d])=>`${d.entity_id} ${d.position}`).sort();
  for (const ids of [['cover.all','cover.a','cover.b'],['cover.a','cover.b','cover.all'],['cover.all']]) assert.deepEqual(sent(both,ids),want);
  const one = setup(list,{all:{closed_at:15}}).c;
  assert.deepEqual(sent(one,['cover.all']),['cover.all 15']);
  assert.deepEqual(sent(one,['cover.a','cover.all','cover.b']),['cover.a,cover.b 15']);
});

test('the question stays for an open group while the gate inside is closed', () => {
  const {c} = setup([cover('blind',100),gate('gate',0),group('all',['blind','gate'],100),person()],{gate:checks()});
  assert.equal(c.gateHeld('cover.all','open_cover'),true);
  assert.equal(c.gateAskFor(c.row('cover.all'))?.id,'cover.all');
  c.row('cover.gate').state = 'opening';
  assert.equal(c.gateAskFor(c.row('cover.all')),null);
});

test('one button, two gates: the window asks about each of them', async () => {
  const make = () => setup([gate('g1',100),gate('g2',100),group('one',['g1'],100),group('two',['g2'],100),person('on','p1'),person('on','p2')],{g1:checks('p1'),g2:checks('p2')});
  const x = make(), all = {entity_id:['cover.one','cover.two']}, ask = (val,id) => click(x.c,{act:'gate-ask',val,id});
  await x.c.call('covers','cover','close_cover',all,'');
  assert.equal(x.c.gateAsk.id,'cover.one');
  ask('no','cover.one');
  assert.equal(x.c.gateAsk.id,'cover.two'); assert.equal(x.dialog.open,true); assert.deepEqual(x.calls,[]);
  ask('go','cover.two'); assert.deepEqual(x.calls,[],'the second gate needs its own confirmation');
  ask('go','cover.two'); assert.deepEqual(x.calls,[['close_cover',{entity_id:'cover.two'}]]);
  assert.equal(x.c.gateAsk,null);
  const y = make();
  await y.c.call('covers','cover','close_cover',all,'');
  for (let i = 0; i < 2; i++) click(y.c,{act:'gate-ask',val:'go',id:'cover.one'});
  assert.deepEqual(y.calls,[['close_cover',{entity_id:'cover.one'}]]);
  assert.equal(y.c.gateAsk.id,'cover.two');
  click(y.c,{act:'gate-ask',val:'no',id:'cover.two'});
  assert.equal(y.dialog.open,false); assert.equal(y.calls.length,1);
});

test('the buttons for all blinds are off when no blind answers', () => {
  const bar = state => { const {c} = setup([{...cover('a',100),state}]); let html = ''; c.setHTML = (sel,h) => { if (sel === '#covers-body') html = h; };
    c.renderPageScene = () => {}; c.popLag = () => {}; c.renderCovers(); return html.match(/<button class="mini" data-act="covers"[^>]*>/g) || []; };
  assert.ok(bar('unavailable').length && bar('unavailable').every(b=>b.includes('disabled')));
  assert.ok(bar('open').length && bar('open').every(b=>!b.includes('disabled')));
});

test('the average position says that it means open', () => {
  const {c} = setup([cover('a',100),cover('b',0)]);
  assert.equal(c.shadesText(c.shadeRows()),'otwarte · 50%');
});
