// Okno listy zakupów/zadań na telefonie, przy klawiaturze ekranowej (aplikacja HA na Androidzie zmienia wtedy wysokość
// strony klatka po klatce): zawartość na osobnych warstwach, strona pod spodem widoczna, ale lżejsza, przewija się tylko lista; pole „Dopisz…”
// zostaje tym samym elementem przy odświeżeniu, więc nie traci fokusu; krótka lista nie przewija strony pod spodem
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const flush = () => new Promise(r => setTimeout(r, 0));

function setup(features = 15) {
  const h = makeHass({language:'en', entities:[{id:'todo.shopping_list', name:'Shopping list', state:'1', attrs:{supported_features:features}}]});
  h.callWS = async msg => msg.type === 'todo/item/list' ? {items:[{uid:'m', summary:'Milk', status:'needs_action'}, {uid:'b', summary:'Bread', status:'completed'}]} : [];
  h.callService = async () => {};
  const c = cardWith(h, {});
  c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {}; c.toast = () => {};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){}, close(){}} : $(sel);
  return {c, html};
}

test('the header, list tabs and the add field stay put, only the items scroll', async () => {
  const {c, html} = setup();
  c.openTodo(); await flush();
  const dlg = html['.aura-dialog'];
  assert.match(dlg, /^<div class="todo-head">/);
  // the form sits outside the scrolling part, the open and bought items and Clear inside it
  assert.match(dlg, /<\/form>\s*<div class="todo-scroll" data-list="[^"]+"><div class="todo-list">[\s\S]*Milk[\s\S]*Bought[\s\S]*Bread[\s\S]*data-act="todo-clear"[\s\S]*<\/div><\/div>$/);
});

test('a list without adding still scrolls the same way', async () => {
  const {c, html} = setup(4);
  c.openTodo(); await flush();
  assert.doesNotMatch(html['.aura-dialog'], /todo-form/);
  assert.match(html['.aura-dialog'], /<div class="todo-scroll" data-list="[^"]+"><div class="todo-list">/);
});

test('CSS: the list window itself does not scroll, and other windows with the same header keep scrolling', () => {
  assert.match(src, /\.aura-dialog\[open\]:has\(>\.todo-scroll\)\{display:flex;flex-direction:column;overflow:hidden;padding:0\}/);
  assert.match(src, /\.aura-dialog:has\(>\.todo-scroll\) \.todo-head\{position:static;margin:0;flex:none\}/);
  assert.match(src, /\.todo-scroll\{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;/);
  // the lights and server windows share .todo-head but have no .todo-scroll: with overflow:hidden a long list would be cut off
  assert.doesNotMatch(src, /:has\(>\.todo-head\)/);
  // a short list does not pass the scroll on to the page underneath
  assert.match(src, /\.aura-dialog\{overscroll-behavior:contain;/);
});

test('CSS: on touch screens the keyboard does not repaint the window or the page underneath', () => {
  const touch = src.match(/@media\(hover:none\) and \(pointer:coarse\)\{\n\.aura-dialog:has[\s\S]*?\n\}/)?.[0] || '';
  // own layers and a plain background: only moved, not painted again
  assert.match(touch, /\.todo-scroll>\*\{will-change:transform\}/);
  assert.match(touch, /background:color-mix\([^;]+;box-shadow:none\}/);
  // the page stays visible under the dimming, only lighter: no shadows or blur, every tile on its own layer
  assert.match(touch, /\{box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;transition:none!important\}/);
  assert.match(touch, /:is\(\.tile,\.entity,\.stage,[^)]*\)\{will-change:transform\}/);
  assert.doesNotMatch(touch, /display:none|visibility:hidden|opacity:0/);
  // only the loops in the pictures stop: an entrance animation paused at its start would leave the element invisible
  assert.match(touch, / :is\(svg \*,\.orb-zone \*\)\{animation-play-state:paused!important\}/);
});

test('redrawing the window keeps the add field and the scroll position of the list', () => {
  assert.match(src, /else if \(!this\.keepForm\(container,value\)\) container\.innerHTML = value;/);
  assert.match(src, /list && list\.dataset\.list === oldList\.dataset\.list\) list\.scrollTop = listTop;/);
  const {c} = setup();
  // without a form in the window (any other dialog) nothing is kept
  assert.equal(c.keepForm({querySelector: () => null}, '<p>x</p>'), false);
});
