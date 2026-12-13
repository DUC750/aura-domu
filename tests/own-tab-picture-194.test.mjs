import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup() {
  const c = cardWith(makeHass({entities:[{id:'switch.plug', name:'Plug', state:'on'}]}), {});
  c.queue = () => {};
  const html = {}, calls = [];
  c.signatures = {};
  // like the real setHTML: the same content is not written twice
  c.setHTML = (sel, v) => { if (c.signatures[sel] === v) return; c.signatures[sel] = v; html[sel] = v; calls.push(sel); };
  c.$ = () => null;
  c.setPrefs(q => { q.own.own1 = {name:'Christmas', hero:'/local/xmas.png', tiles:{add:['switch.plug']}}; });
  return {c, html, calls};
}

test('#194: the banner text comes back after the picture changes', () => {
  const {c, html, calls} = setup();
  c.renderOwnTab('own1');
  assert.match(html['#own1-scene-copy'], /1 z 1|1 of 1/);
  calls.length = 0;
  c.renderOwnTab('own1');
  assert.ok(!calls.includes('#own1-scene-copy'));
  c.ownSave(q => { q.own.own1 = {...q.own.own1, hero:'/local/xmas2.png'}; });
  calls.length = 0;
  c.renderOwnTab('own1');
  assert.ok(calls.includes('#own1-hero'));
  assert.ok(calls.includes('#own1-scene-copy'));
});

test('#194: an own picture can stay as it is in the dark theme', () => {
  const {c, html} = setup();
  c.renderOwnTab('own1');
  assert.doesNotMatch(html['#own1-hero'], /own-hero-asis/);
  c.ownSave(q => { q.own.own1 = {...q.own.own1, hero_dark:'asis'}; });
  c.renderOwnTab('own1');
  assert.match(html['#own1-hero'], /class="wx-scene illustration scene-img own-hero-pic own-hero-asis"/);

  // the dialog offers the choice only for an own picture and saves it with the tab
  const dlg = {};
  c.setHTML = (sel, v) => { dlg[sel] = v; };
  const stub = {open:true, showModal(){}, close(){}, dataset:{}, hidden:false, textContent:'', querySelector:()=>null, querySelectorAll:()=>[], setAttribute(){}, focus(){}};
  c.$ = sel => sel === '.own-tab-name' || sel === '.own-icon-search' ? null : stub;
  c.toast = () => {};
  c.editing = {type:'owntab', key:'own1', icon:'spark', hero:'/local/xmas.png', name:'Christmas', heroDark:'asis'};
  c.renderEditor();
  assert.match(dlg['.aura-dialog'], /data-act="ed-owntab-herodark" data-val="asis" aria-pressed="true"/);
  c.editorAction('ed-owntab-herodark', 'blend');
  c.editorAction('ed-owntab-save');
  assert.equal(c.ownTabs().own1.hero_dark, undefined);
  c.editing = {type:'owntab', key:'own1', icon:'spark', hero:'rooms', name:'Christmas'};
  c.renderEditor();
  assert.doesNotMatch(dlg['.aura-dialog'], /ed-owntab-herodark/);
});
