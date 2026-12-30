import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup(tab) {
  const c = cardWith(makeHass({entities:[{id:'switch.plug', name:'Plug', state:'on'}]}), {});
  const html = {}, fields = {};
  const stub = {open:true, showModal(){}, close(){}, dataset:{}, hidden:false, textContent:'', querySelector:()=>null, querySelectorAll:()=>[], setAttribute(){}, focus(){}};
  c.queue = () => {};
  c.toast = () => {};
  c.signatures = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = sel => sel in fields ? {value:fields[sel]} : ['.own-tab-name','.own-icon-search','.own-hero-text','.own-hero-img'].includes(sel) ? null : stub;
  if (tab) c.setPrefs(q => { q.own.own1 = {name:'Water', tiles:{add:['switch.plug']}, ...tab}; });
  return {c, html, fields};
}

test('a saved own picture keeps filling the header until the owner changes it', () => {
  const {c, html} = setup({hero:'/local/photo.jpg'});
  c.renderOwnTab('own1');
  assert.doesNotMatch(html['#own1-hero'], /own-hero-whole/);
  c.editing = {type:'owntab', key:'own1', icon:'spark', hero:'/local/photo.jpg', name:'Water', heroFit:'fill'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /data-act="ed-owntab-herofit" data-val="fill" aria-pressed="true"/);
  c.editorAction('ed-owntab-herofit', 'whole');
  c.editorAction('ed-owntab-save');
  assert.equal(c.ownTabs().own1.hero_fit, 'whole');
  c.renderOwnTab('own1');
  assert.match(html['#own1-hero'], /own-hero-pic own-hero-whole"/);
});

test('a newly entered own picture is shown whole, the same path keeps the choice', () => {
  const {c, fields} = setup({hero:'/local/photo.jpg'});
  c.editing = {type:'owntab', key:'own1', icon:'spark', hero:'/local/photo.jpg', name:'Water', heroFit:'fill'};
  fields['.own-hero-img'] = '/local/photo.jpg';
  c.editorAction('ed-owntab-heroimg');
  assert.equal(c.editing.heroFit, 'fill');
  fields['.own-hero-img'] = '/local/softener.png';
  c.editorAction('ed-owntab-heroimg');
  assert.equal(c.editing.heroFit, 'whole');
  c.editorAction('ed-owntab-herofit', 'fill');
  c.editorAction('ed-owntab-save');
  assert.equal(c.ownTabs().own1.hero_fit, undefined);
});

test('the choice is only there for an own picture', () => {
  const {c, html} = setup({hero:'rooms'});
  c.editing = {type:'owntab', key:'own1', icon:'spark', hero:'rooms', name:'Water'};
  c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /ed-owntab-herofit/);
});
