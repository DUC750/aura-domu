import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const id = 'todo.shopping_list';
function setup() {
  const h = makeHass({entities:[{id,state:'1'}]}), replies = [];
  h.callWS = () => new Promise(resolve=>replies.push(summary=>resolve({items:[{summary}]})));
  return {c:cardWith(h),replies};
}

test('todo: a state change during a list request requires a fresh read', async () => {
  const {c,replies} = setup();
  const first = c.loadTodo(id);
  c.row(id).state = '2';
  c.todoItems(id);
  assert.equal(replies.length,1);
  replies[0]('Old');
  await first;
  c.todoItems(id);
  assert.equal(replies.length,2);
  replies[1]('Fresh');
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(c.todoItems(id)[0].summary,'Fresh');
  assert.equal(replies.length,2);
});

test('todo: a late response cannot overwrite a newer explicit refresh', async () => {
  const {c,replies} = setup();
  const first = c.loadTodo(id), second = c.loadTodo(id);
  replies[1]('Fresh');
  await second;
  replies[0]('Old');
  await first;
  assert.equal(c.todoItems(id)[0].summary,'Fresh');
});

test('todo: the minute refresh keeps the text being typed, another list starts empty', () => {
  const {c} = setup();
  const make = list=>({dataset:{list},value:'',selectionStart:2,selectionEnd:2,focus(){ c.shadowRoot.activeElement = this; },setSelectionRange(a,b){ this.range = [a,b]; }});
  let field = make(id);
  c.shadowRoot = {activeElement:field};
  c.$ = sel=>sel === '.todo-new' ? field : null;
  c.todoDialog = ()=>'';
  c.setHTML = ()=>{ field = make(c.todoList); };
  c.todoList = id;
  field.value = 'Milk';
  c.renderTodo();
  assert.equal(field.value,'Milk');
  assert.deepEqual(field.range,[2,2]);
  assert.equal(c.shadowRoot.activeElement,field);
  c.todoList = 'todo.other';
  c.renderTodo();
  assert.equal(field.value,'');
});
