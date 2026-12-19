import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#355: kafelek-link .tile-link[data-act="menu-link"] reaguje na click() oraz keydown Enter/Space', () => {
  const {AuraDomu} = loadCard({specialTileCreation:true, fetchLanguage:()=>null});
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({entities:[]});
  c.applyLang();
  c.queue = c.toast = ()=>{};
  c.$ = ()=>null;
  c.ui.page = 'home';
  c.tabEdit = 'home';

  const res = c.editSpecialTile('home', 'add', null, {
    instance:{type:'link', options:{name:'Handbuch', path:'/smart-handbuch', icon:'spark'}},
  });
  c.tabEdit = null;
  assert.equal(res.ok, true, res.reason);
  const html = c.tabExtraBlock('home', false);
  assert.match(html, /<article class="tile card tile-link" data-act="menu-link" data-path="\/smart-handbuch" role="button" tabindex="0">/);

  const calls = [];
  c.openHaPage = path => calls.push(path);

  const article = {
    dataset:{act:'menu-link', path:'/smart-handbuch'},
    closest: sel => sel.includes('.tile-link[data-act="menu-link"]') ? article : null,
  };
  const innerSpan = {
    dataset:{},
    closest: sel => sel.includes('.tile-link[data-act="menu-link"]') ? article : null,
  };

  // Kliknięcie w element wewnątrz <article class="tile card tile-link">
  c.click({target:innerSpan, preventDefault(){}, stopPropagation(){}});
  assert.deepEqual(calls, ['/smart-handbuch']);

  // Klawiatura: Enter i Space na <article> oraz jego dziecku
  let prevented = 0;
  c.keydown({key:'Enter', target:article, preventDefault(){ prevented++; }});
  assert.equal(prevented, 1);
  assert.deepEqual(calls, ['/smart-handbuch', '/smart-handbuch']);

  c.keydown({key:' ', target:innerSpan, preventDefault(){ prevented++; }});
  assert.equal(prevented, 2);
  assert.deepEqual(calls, ['/smart-handbuch', '/smart-handbuch', '/smart-handbuch']);

  // Powtarzany Space blokuje przewijanie, ale nie otwiera strony ponownie
  c.keydown({key:' ', repeat:true, target:article, preventDefault(){ prevented++; }});
  assert.equal(prevented, 3);
  assert.equal(calls.length, 3);

  // Inny klawisz nie aktywuje kafelka
  c.keydown({key:'Escape', target:article, preventDefault(){ prevented++; }});
  assert.equal(prevented, 3);
  assert.equal(calls.length, 3);
});
