// Karta „Zadania” na Domu: tylko listy todo.* wybrane w Ustawieniach (albo `task_lists` w YAML), terminy z HA (`due`),
// zadania po terminie i na dziś najpierw; karta „Zakupy” działa jak dotąd
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = () => new Promise(r => setTimeout(r, 0));
const plain = x => JSON.parse(JSON.stringify(x));

function setup({config = {}, chosen = null, items = null} = {}) {
  const h = makeHass({language:'en', entities:[
    {id:'todo.shopping_list', name:'Shopping list', state:'1', attrs:{supported_features:15}},
    {id:'todo.chores', name:'Chores', state:'4', attrs:{supported_features:127}},
    {id:'todo.games', name:'Games', state:'1', attrs:{supported_features:127}},
    {id:'light.hall', name:'Hall', state:'off'},
  ]});
  const c0 = cardWith(h, {});
  const day = n => c0.dayKey(Date.now() + n * 864e5);
  const data = items || {
    'todo.shopping_list':[{uid:'s', summary:'Milk', status:'needs_action'}],
    'todo.chores':[
      {uid:'a', summary:'No date', status:'needs_action'},
      {uid:'b', summary:'Next week', status:'needs_action', due:day(6)},
      {uid:'c', summary:'Late', status:'needs_action', due:day(-2)},
      {uid:'d', summary:'Today', status:'needs_action', due:day(0)},
      {uid:'e', summary:'Done long ago', status:'completed', due:day(-9)},
    ],
    'todo.games':[{uid:'g', summary:'Chess', status:'needs_action'}],
  };
  const calls = [];
  h.callWS = async msg => msg.type === 'todo/item/list' ? {items:data[msg.entity_id] || []} : [];
  h.callService = async (domain, service, d) => { calls.push([domain, service, d]); };
  const c = cardWith(h, config);
  if (chosen) c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{task_lists:chosen}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {}; c.toast = () => {};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){}, close(){}} : $(sel);
  return {c, html, calls, day};
}

test('without chosen lists there is no Tasks card, even when HA has to-do lists', () => {
  const {c} = setup();
  assert.deepEqual(plain(c.taskLists()), []);
  assert.equal(c.taskHomeCard(), '');
});

test('only lists chosen in Settings, in their order; missing and non-todo entities are skipped', () => {
  const {c} = setup({chosen:['todo.games', 'todo.gone', 'light.hall', 'todo.chores']});
  assert.deepEqual(plain(c.taskLists()), ['todo.games', 'todo.chores']);
});

test('YAML task_lists is the default, a choice in Settings wins', () => {
  assert.deepEqual(plain(setup({config:{task_lists:['todo.chores']}}).c.taskLists()), ['todo.chores']);
  assert.deepEqual(plain(setup({config:{task_lists:['todo.chores']}, chosen:['todo.games']}).c.taskLists()), ['todo.games']);
});

test('the card counts open tasks and names overdue and today tasks first', async () => {
  const {c} = setup({chosen:['todo.chores']});
  c.taskHomeCard(); await flush();
  const card = c.taskHomeCard();
  assert.match(card, /data-card="tasks"/);
  assert.match(card, /4 tasks/);
  assert.match(card, /<small class="task-late">1 overdue · 1 due today<\/small>/);
});

test('without due dates the card lists the first tasks; with nothing open it says all done', async () => {
  const {c} = setup({chosen:['todo.games']});
  c.taskHomeCard(); await flush();
  assert.match(c.taskHomeCard(), /1 task<\/span><small>Chess<\/small>/);
  const {c: d} = setup({chosen:['todo.games'], items:{'todo.games':[]}});
  d._hass.states['todo.games'].state = '0'; d.model = null;
  d.taskHomeCard(); await flush();
  assert.match(d.taskHomeCard(), /All done/);
});

test('the window sorts open tasks by due date and shows the dates; done tasks use task wording', async () => {
  const {c, html, calls} = setup({chosen:['todo.chores', 'todo.games']});
  c.openTodo('tasks'); await flush();
  const dlg = html['.aura-dialog'];
  const order = [...dlg.matchAll(/data-act="todo-tick" data-val="(\w)" data-done="false"/g)].map(m => m[1]);
  assert.deepEqual(order, ['c', 'd', 'b', 'a']);
  assert.match(dlg, /<small class="todo-due late">Overdue · /);
  assert.match(dlg, /<small class="todo-due today">Today<\/small>/);
  assert.match(dlg, /data-act="todo-list" data-val="todo.games"/);
  assert.doesNotMatch(dlg, /data-val="todo.shopping_list"/);
  assert.match(dlg, /Done<\/p>[\s\S]*Done long ago/);
  assert.match(dlg, /Clear done/);
  assert.doesNotMatch(dlg, /Bought/);
  await c.todoDo('update_item', {item:'c', status:'completed'});
  assert.deepEqual(plain(calls[0]), ['todo', 'update_item', {entity_id:'todo.chores', item:'c', status:'completed'}]);
});

test('a due date with a time is overdue once the time has passed', () => {
  const {c} = setup();
  const past = c.todoDue(new Date(Date.now() - 3600e3).toISOString());
  assert.equal(past.over, true);
  const later = c.todoDue(new Date(Date.now() + 2 * 864e5).toISOString());
  assert.equal(later.over, false);
  assert.equal(later.day, 2);
  assert.match(c.todoDueText(later), / · \d{1,2}:\d{2}/);
  assert.equal(c.todoDue(''), null);
  assert.equal(c.todoDue('soon'), null);
});

test('the Shopping card and its window stay as before', async () => {
  const {c, html} = setup({chosen:['todo.chores']});
  assert.deepEqual(plain(c.todoLists()), ['todo.shopping_list']);
  c.openTodo(); await flush();
  assert.match(html['.aura-dialog'], /Shopping list/);
  assert.doesNotMatch(html['.aura-dialog'], /todo-due/);
});

test('without shopping-named lists, the Shopping card leaves out the lists chosen for Tasks', () => {
  const {c} = setup({chosen:['todo.chores']});
  delete c._hass.states['todo.shopping_list'];
  c.model = null;
  assert.deepEqual(plain(c.todoLists()), ['todo.games']);
});

test('Settings: the Tasks row offers a list picker right away, and the picker lists every todo list', () => {
  const {c, html: put} = setup();
  const m = c.getModel();
  c.renderSettingsBlocks(m.rooms, m.rows);
  const html = Object.values(put).join('\n');
  assert.match(html, /<b>Tasks<\/b><small>Choose lists to show the card<\/small><\/div><button class="mini" data-act="pick" data-pick="ui" data-id="task_lists"/);
  assert.match(html, /<p>Task lists<\/p><p class="note-line">None chosen. The Tasks card will not show.<\/p>/);
  const opts = c.pickOptions('ui', 'task_lists');
  assert.deepEqual(plain(opts.options.map(([v]) => v)).sort(), ['todo.chores', 'todo.games', 'todo.shopping_list']);
});
