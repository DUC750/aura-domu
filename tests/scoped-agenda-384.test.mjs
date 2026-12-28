import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = ()=>new Promise(resolve=>setImmediate(resolve));
const id = 't'+'1'.repeat(32), cal = 't'+'2'.repeat(32);
const tasks = {type:'tasks',options:{entities:['todo.school','todo.club']}};
const events = {type:'events',options:{entities:['calendar.school']}};
function setup() {
  const h = makeHass({language:'en',entities:[
    ...['todo.school','todo.club','todo.home'].map(id=>({id,state:'1',attrs:{supported_features:7}})),
    {id:'calendar.school',state:'off'},{id:'calendar.home',state:'off'}
  ]});
  const requests = [], writes = [];
  h.callWS = async ({entity_id})=>({items:[{uid:'1',summary:'Task '+entity_id}]});
  h.callApi = async (_,path)=>{
    requests.push(path);
    return [{summary:'School lesson',start:{dateTime:new Date(Date.now()+3600000).toISOString()},end:{dateTime:new Date(Date.now()+7200000).toISOString()}}];
  };
  const c = cardWith(h,{task_lists:['todo.home'],calendar:{entities:['calendar.home']}});
  c.queue = c.toast = c.setHTML = ()=>{};
  c.call = async (...args)=>writes.push(args);
  c.$ = sel=>sel === '.aura-dialog' ? {showModal(){}} : null;
  c.ui.page = 'own1';
  c.gotPrefs('user',{own:{own1:{icon:'tree',tiles:{special:{[id]:tasks,[cal]:events},order:['tile:'+cal,'tile:'+id]}}}});
  return {c,h,requests,writes};
}

test('#384 source pickers, saved order and calendar selection independent of Home',async ()=>{
  const {c,requests} = setup();
  const opts = c.pickOptions('tab_add','own1').options.map(o=>o[0]);
  assert.ok(opts.includes('special:events') && opts.includes('special:tasks'));
  const p = c.specialPickerOptions('events','entities',events.options);
  assert.deepEqual([...p.options.map(o=>o[0])].sort(),['calendar.home','calendar.school']);
  assert.deepEqual([...c.tabCustom('own1').order],['tile:'+cal,'tile:'+id]);
  const render = ()=>c.specialTileItem('own1',cal,c.tabCustom('own1').special[cal]).html;
  render(); await flush();
  assert.match(render(),/School lesson/);
  assert.equal(requests.length,1);
  assert.match(requests[0],/^calendars\/calendar.school\?/);
  assert.equal(c.calIds()[0].entity,'calendar.home');
  assert.equal(c.calEvents,undefined);
});

test('#384 tasks dialog and writes stay scoped even after a source disappears',async ()=>{
  const {c,h,writes} = setup();
  const render = ()=>c.specialTileItem('own1',id,tasks).html;
  render(); await flush();
  const html = render();
  assert.match(html,/Task todo.school/);
  assert.doesNotMatch(html,/todo.home/);
  c.openGroup(html.match(/data-group="([^"]+)"/)[1]);
  await flush();
  assert.deepEqual([...c.todoModeLists()],tasks.options.entities);
  assert.doesNotMatch(c.todoDialog(),/todo.home/);
  await c.todoDo('update_item',{item:'1',status:'completed'});
  assert.equal(writes[0][3].entity_id,'todo.school');
  delete h.states['todo.school'];
  delete h.states['todo.club'];
  await c.todoDo('remove_completed_items',{});
  assert.equal(writes.length,1);
  assert.doesNotMatch(c.todoDialog(),/Task todo/);
  assert.doesNotMatch(render(),/todo.home|data-group=/);
  c.openTodo('tasks');
  assert.deepEqual([...c.todoModeLists()],['todo.home']);
});

test('#384 permission errors and account changes do not expose cached events or tasks',async ()=>{
  const {c,h} = setup();
  c.scopedEvents(events.options.entities);
  c.scopedTasks(tasks.options.entities,{tab:'own1',id});
  await flush();
  h.user = {id:'new'};
  h.callApi = h.callWS = async ()=>{throw Error('denied');};
  assert.doesNotMatch(c.scopedEvents(events.options.entities),/School lesson/);
  assert.doesNotMatch(c.scopedTasks(tasks.options.entities,{tab:'own1',id}),/Task todo/);
  await flush();
  assert.doesNotMatch(c.scopedEvents(events.options.entities),/School lesson/);
  assert.doesNotMatch(c.scopedTasks(tasks.options.entities,{tab:'own1',id}),/data-group=/);
});

test('#384 backup round trip retains both source lists and tile order',()=>{
  const {c} = setup(), restored = cardWith(makeHass({}),{});
  restored.queue = restored.toast = ()=>{};
  assert.equal(restored.importPrefs(c.backupText()),true);
  const tc = restored.tabCustom('own1');
  assert.deepEqual([...tc.order],['tile:'+cal,'tile:'+id]);
  assert.deepEqual([...tc.special[id].options.entities],tasks.options.entities);
  assert.deepEqual([...tc.special[cal].options.entities],events.options.entities);
});
