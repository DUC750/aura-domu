import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {cardWith, withTileTools} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const helper = 'input_button.request';
const button = 'button.signal';
const stamp = '2026-12-01T10:00:00+00:00';
const entities = [
  {id:helper,name:'Test request',state:'unknown',attrs:{icon:'mdi:bell'}},
  {id:button,name:'Test signal',state:stamp},
  {id:'button.view',name:'Read only',state:stamp},
  {id:'script.other',name:'Other script'},
  {id:'camera.entry',name:'Entry camera',state:'idle'},
];
const setup = (config = {}, rows = entities) => {
  const hass = makeHass({entities:rows,language:'en'});
  const calls = [], toasts = [];
  hass.callService = async (...args) => { calls.push(args); };
  const card = withTileTools(cardWith(hass,config));
  card.idleDelay = () => 1;
  card.queue = () => {};
  card.toast = msg => toasts.push(msg);
  card.ui.page = 'security';
  card.getModel();
  return {card,hass,calls,toasts};
};
const plain = v => JSON.parse(JSON.stringify(v));
const add = (card,id,options = {}) => card.editTabTile('security','action',id,[],1,options);
const render = card => {
  const html = {};
  card.setHTML = (selector,body) => { html[selector] = body; };
  card.renderSecurity();
  return Object.values(html).join('');
};
const actionButtons = html => [...html.matchAll(/data-act="sec-action-run" data-id="([^"]+)"/g)].map(m=>m[1]);

test('#205: graphical picker can add the first Security action without monitored devices', () => {
  const {card,calls} = setup({},entities.filter(e=>e.id !== 'camera.entry'));
  card.setPrefs(q=>{ q.entities['button.view'] = {readonly:true}; });
  assert.equal(card.tabAvailable('security'),false);
  assert.doesNotMatch(render(card),/data-sec="actions"/);
  assert.deepEqual(plain(card.pickOptions('security_action','').options.map(([id])=>id)),[helper,button]);
  card.picking = {kind:'security_action',id:''};
  card.choosePicked(helper);
  assert.equal(card.tabAvailable('security'),true);
  assert.deepEqual(plain(card.securityActions()),{[helper]:{}});
  const html = render(card);
  assert.match(html,/data-sec="actions"/);
  assert.match(html,/Test request/);
  assert.match(html,/icon="mdi:bell"/);
  assert.doesNotMatch(html,/security_page|aria-pressed|Unavailable/);
  assert.deepEqual(actionButtons(html),[helper]);
  assert.deepEqual(calls,[]);
});

test('#205: actions reuse tile membership, ordering, removal and account backups', () => {
  const {card,calls} = setup();
  card.editTabTile('security','add',helper);
  assert.match(card.tabExtraBlock('security'),/Test request/);
  add(card,helper,{name:'<b>Custom request</b>',icon:'mdi:star',confirm:true});
  add(card,button,{name:'Signal now',icon:'bolt'});
  card.secEdit = true;
  card.editTabTile('security','down',`ent:${helper}`,[`ent:${helper}`,`ent:${button}`]);
  const html = render(card);
  assert.doesNotMatch(card.tabExtraBlock('security'),/Custom request|Test request/);
  assert.deepEqual(plain(card.tabCustom('security').add),[helper,button]);
  assert.deepEqual(actionButtons(html),[button,helper]);
  assert.match(html,/&lt;b&gt;Custom request&lt;\/b&gt;/);
  assert.match(html,/data-act="sec-action-edit"/);
  assert.doesNotMatch(html,new RegExp(stamp.replace('+','\\+')));
  const {card:restored} = setup();
  assert.equal(restored.importPrefs(card.backupText()),true);
  assert.deepEqual(actionButtons(render(restored)),[button,helper]);
  assert.deepEqual(plain(restored.securityActions()),plain(card.securityActions()));
  restored.editTabTile('security','hide',`ent:${helper}`);
  assert.deepEqual(actionButtons(render(restored)),[button]);
  assert.equal(restored.securityActions()[helper],undefined);
  assert.deepEqual(calls,[]);
});

test('#205: restored options are validated and missing entities stay configured', () => {
  const {card} = setup({},entities.filter(e=>e.id !== helper));
  const saved = {ui:{tab_tiles:{security:{add:[helper,'script.other'],actions:{
    [helper]:{name:'Saved request',icon:'<script>',confirm:'yes'},[button]:{},'script.other':{},
  }}}}};
  assert.equal(card.importPrefs(JSON.stringify(saved)),true);
  assert.deepEqual(plain(card.securityActions()),{[helper]:{name:'Saved request'}});
  const html = render(card);
  assert.match(html,/Saved request/);
  assert.match(html,/Entity not found in HA/);
  assert.match(html,/data-act="sec-action-run"[^>]+disabled/);
  assert.deepEqual(plain(card.tabCustom('security').add),[helper,'script.other']);
});

test('#205: one press per activation for both domains, including a never-pressed helper', async () => {
  const {card,hass,calls} = setup();
  add(card,helper);
  add(card,button);
  let finish;
  hass.callService = (...args) => { calls.push(args); return new Promise(resolve=>{ finish = resolve; }); };
  const first = card.runSecurityAction(helper);
  assert.ok(card.pending.has(helper));
  await card.runSecurityAction(helper);
  finish();
  await first;
  await card.runSecurityAction(helper);
  const second = card.runSecurityAction(button);
  finish();
  await second;
  assert.deepEqual(plain(calls),[['input_button','press',{entity_id:helper}],['button','press',{entity_id:button}]]);
  assert.equal(card.lastPreset,undefined,'Security does not highlight Home quick actions');
  assert.match(card.presets(card.getModel().rows),/^$/);
});

test('#205: services are blocked when editing, disconnected, read-only, missing or unavailable', async () => {
  const {card,hass,calls} = setup();
  add(card,helper);
  card.secEdit = true;
  await card.runSecurityAction(helper);
  card.secEdit = false;
  card.tabEdit = 'security';
  await card.runSecurityAction(helper);
  card.tabEdit = null;
  hass.connected = false;
  await card.runSecurityAction(helper);
  hass.connected = true;
  card.setPrefs(q=>{ q.entities[helper] = {readonly:true}; });
  await card.runSecurityAction(helper);
  card.setPrefs(q=>{ delete q.entities[helper]; });
  hass.states[helper].state = 'unavailable';
  await card.runSecurityAction(helper);
  delete hass.states[helper];
  await card.runSecurityAction(helper);
  await card.runSecurityAction(button);
  await card.runSecurityAction('script.other');
  assert.deepEqual(calls,[]);
});

test('#205: optional confirmation requires a deliberate second press and service failures use the usual toast', async () => {
  const {card,hass,calls,toasts} = setup();
  add(card,helper,{confirm:true});
  hass.callService = async (...args) => { calls.push(args); throw Error('Rejected'); };
  await card.runSecurityAction(helper);
  assert.match(render(card),/Tap again/);
  await card.runSecurityAction(helper);
  assert.deepEqual(calls,[]);
  await delay(525);
  await card.runSecurityAction(helper);
  assert.deepEqual(plain(calls),[['input_button','press',{entity_id:helper}]]);
  assert.equal(toasts.length,1);
  assert.equal(card.lockArm,null);
  assert.equal(card.pending.size,0);
  assert.doesNotMatch(render(card),/Tap again/);
});

test('#205: existing YAML and Home quick actions are independent from Security action options', async () => {
  const yaml = {cameras:[{entity:'camera.entry',name:'YAML camera'}]};
  const {card,calls} = setup({security_page:yaml});
  card.setPrefs(q=>{ q.ui.quick = [helper]; });
  add(card,helper,{name:'Custom security name',confirm:true});
  assert.match(render(card),/YAML camera/);
  assert.match(card.presets(card.getModel().rows),/Test request/);
  assert.doesNotMatch(card.presets(card.getModel().rows),/Custom security name/);
  await card.activateScene(helper);
  assert.deepEqual(plain(calls),[['input_button','press',{entity_id:helper}]]);
  assert.equal(card.lastPreset.id,helper);
});
