// Okno listy zakupów i zadań: × w prawym górnym rogu (przyklejony nagłówek), a w Ustawieniach
// opcja ukrywania kupionych/zrobionych pozycji, osobno dla Zakupów i Zadań; „Pokaż” odsłania je do zamknięcia okna
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = () => new Promise(r => setTimeout(r, 0));

function setup(ui = {}) {
  const h = makeHass({language:'en', entities:[
    {id:'todo.shopping_list', name:'Shopping list', state:'1', attrs:{supported_features:15}},
    {id:'todo.chores', name:'Chores', state:'1', attrs:{supported_features:127}},
  ]});
  const data = {
    'todo.shopping_list':[{uid:'m', summary:'Milk', status:'needs_action'}, {uid:'b', summary:'Bread', status:'completed'}, {uid:'e', summary:'Eggs', status:'completed'}],
    'todo.chores':[{uid:'a', summary:'Vacuum', status:'needs_action'}, {uid:'d', summary:'Dishes', status:'completed'}],
  };
  h.callWS = async msg => msg.type === 'todo/item/list' ? {items:data[msg.entity_id] || []} : [];
  h.callService = async () => {};
  const c = cardWith(h, {});
  c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{task_lists:['todo.chores'], ...ui}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {}; c.toast = () => {};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){}, close(){}} : $(sel);
  return {c, html};
}

test('the list window has a close × in its sticky header and no Close button at the bottom', async () => {
  const {c, html} = setup();
  c.openTodo(); await flush();
  const dlg = html['.aura-dialog'];
  assert.match(dlg, /^<div class="todo-head"><h2>Shopping list<\/h2><button class="round pop-x" data-act="ed-close" aria-label="Close"/);
  assert.equal([...dlg.matchAll(/data-act="ed-close"/g)].length, 1);
  assert.match(dlg, /Bought<\/p>[\s\S]*Bread[\s\S]*Eggs/);
  assert.match(dlg, /data-act="todo-clear"/);
});

test('hidden bought items: only a Show button with the count, which reveals them until the window closes', async () => {
  const {c, html} = setup({shopping_hide_done:true});
  c.openTodo(); await flush();
  let dlg = html['.aura-dialog'];
  assert.match(dlg, /Milk/);
  assert.doesNotMatch(dlg, /Bread|Eggs|todo-done/);
  assert.match(dlg, /data-act="todo-show-done">Show bought · 2</);
  assert.match(dlg, /data-act="todo-clear"/);
  c.todoShowDone = true; c.renderEditor();
  dlg = html['.aura-dialog'];
  assert.match(dlg, /Bread[\s\S]*Eggs/);
  assert.doesNotMatch(dlg, /todo-show-done/);
  c.openTodo(); await flush();
  assert.doesNotMatch(html['.aura-dialog'], /Bread/);
});

test('the option is separate for Shopping and Tasks', async () => {
  const {c, html} = setup({tasks_hide_done:true});
  c.openTodo(); await flush();
  assert.match(html['.aura-dialog'], /Bread/);
  c.openTodo('tasks'); await flush();
  const dlg = html['.aura-dialog'];
  assert.match(dlg, /Vacuum/);
  assert.doesNotMatch(dlg, /Dishes/);
  assert.match(dlg, /Show done · 1/);
});
