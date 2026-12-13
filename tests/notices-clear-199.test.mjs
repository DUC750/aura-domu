import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const ago = min => new Date(Date.now() - min * 6e4).toISOString();
const card = () => {
  const hass = makeHass({entities:[
    {id:'input_boolean.post', name:'Post', state:'on'},
    {id:'input_boolean.paczka', name:'Paczka', state:'on'},
  ]});
  hass.states['input_boolean.post'].last_changed = ago(30);
  hass.states['input_boolean.paczka'].last_changed = ago(10);
  const c = cardWith(hass, {notices:{open:false, done:false}});
  c.queue = () => {};
  return c;
};
const tap = c => {
  const btn = {dataset:{act:'notice-clear'}, closest:()=>null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
};

test('#199: „Wyczyść wszystkie” tylko przy co najmniej 2 komunikatach z ×', () => {
  const c = card();
  let listener;
  c._hass.connection = {subscribeMessage:cb=>{ listener = cb; return Promise.resolve(()=>{}); }};
  c.subscribeNotices();
  listener({type:'current', notifications:{a:{notification_id:'a', title:'A', message:'a', created_at:ago(2)}}});
  const one = c.noticeList(c.getModel().rows);
  assert.equal(one.length, 1);
  assert.equal(c.noticeClearHTML(one), '');
  assert.doesNotMatch(c.stageNoticesHTML(one,false), /notice-clear/);
  listener({type:'added', notifications:{b:{notification_id:'b', title:'B', message:'b', created_at:ago(1)}}});
  const two = c.noticeList(c.getModel().rows);
  assert.match(c.noticeClearHTML(two), /data-act="notice-clear"[^>]*>Wyczyść wszystkie</);
  assert.match(c.stageNoticesHTML(two,false), /class="sn-tools"[\s\S]*data-act="notice-clear"/);
  // komunikat bez × się nie liczy
  assert.equal(c.noticeClearHTML([two[0], {...two[1], dismiss:false}]), '');
});

test('#199: pierwsze stuknięcie uzbraja, drugie usuwa każdy komunikat HA osobno i chowa własne', async () => {
  const c = card();
  const calls = [], toasts = [];
  let listener;
  c._hass.connection = {subscribeMessage:cb=>{ listener = cb; return Promise.resolve(()=>{}); }};
  c._hass.callService = async (...a) => { calls.push(a); };
  c.toast = m => toasts.push(m);
  c.setPrefs(q=>{ q.ui.notice_entities = ['input_boolean.post','input_boolean.paczka']; });
  c.subscribeNotices();
  listener({type:'current', notifications:{
    login:{notification_id:'login', title:'Login failed', message:'x', created_at:ago(3)},
    dev:{notification_id:'dev', title:'New devices', message:'y', created_at:ago(1)},
  }});
  const before = c.noticeList(c.getModel().rows);
  assert.deepEqual(plain(before.map(n=>n.kind).sort()), ['ha','ha','own','own']);

  tap(c);
  assert.equal(c.lockArm, 'notices-clear');
  assert.match(c.noticeClearHTML(before), /class="quiet notice-clear arm"[^>]*>Stuknij ponownie</);
  assert.deepEqual(calls, []);
  assert.equal(c.noticeList(c.getModel().rows).length, 4);

  tap(c);
  await new Promise(r=>setTimeout(r, 0));
  assert.equal(c.lockArm, null);
  // pojedyncze dismiss, nigdy dismiss_all
  assert.deepEqual(plain(calls).sort((a,b)=>a[2].notification_id.localeCompare(b[2].notification_id)), [
    ['persistent_notification','dismiss',{notification_id:'dev'}],
    ['persistent_notification','dismiss',{notification_id:'login'}],
  ]);
  assert.ok(!calls.some(a=>a[1] === 'dismiss_all'));
  assert.equal(c.noticeList(c.getModel().rows).length, 0);
  assert.equal(toasts.at(-1), 'Wyczyszczono komunikaty: 4');
  // własne wracają przy zmianie stanu
  c._hass.states['input_boolean.post'] = {...c._hass.states['input_boolean.post'], last_changed:new Date().toISOString()};
  c.invalidate();
  assert.deepEqual(plain(c.noticeList(c.getModel().rows).map(n=>n.kind)), ['own']);
  clearTimeout(c.lockArmTimer);
});

test('#199: uzbrojenie wygasa po 5 s', async (t) => {
  t.mock.timers.enable({apis:['setTimeout']});
  const c = card();
  c.setPrefs(q=>{ q.ui.notice_entities = ['input_boolean.post','input_boolean.paczka']; });
  tap(c);
  assert.equal(c.lockArm, 'notices-clear');
  t.mock.timers.tick(5000);
  assert.equal(c.lockArm, null);
  assert.equal(c.noticeList(c.getModel().rows).length, 2);
});
