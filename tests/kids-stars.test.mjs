import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Kids view in Calendar: reads the sensors of the TaskMate integration, sends its services
const chore = (id, more = {}) => ({id, name: id, points: 2, time_category: 'anytime', assigned_to: ['a'], assignment_mode: 'everyone', enabled: true, ...more});
const did = (chore_id, child_id, approved = true, more = {}) => ({completion_id: `${chore_id}-${child_id}`, chore_id, child_id, approved, points: 2, bonus_subtask_id: '', ...more});
const make = ({chores = [], done = [], can = {}, rewards = [], claims = [], pending = {}, main = {}, child = {}, calendars = true, admin = true, on = true, source = true, ui = {}} = {}) => {
  const e = (id, attrs) => ({id, state: '1', platform: 'taskmate', attrs});
  const h = makeHass({language: 'en', entities: [
    ...(calendars ? [{id: 'calendar.family', name: 'Family', state: 'off'}] : []),
    ...(source ? [
      e('sensor.kids_overview', {children: [{id: 'a', name: 'Anna', points: 12, spendable_balance: 12, ...child}, {id: 'b', name: 'Ben', points: 3, spendable_balance: 3}, {id: 'g', name: 'Dad', is_adult: true, points: 0}],
        total_children: 3, points_name: 'Stars', parent_user_ids: [], today_day_of_week: 'monday', companion_entities: {chores: 'sensor.renamed_chores'}, ...main}),
      e('sensor.renamed_chores', {chores, todays_completions: done}),
      e('sensor.taskmate_chore_availability', {chore_availability: can}),
      e('sensor.taskmate_rewards', {rewards, pending_reward_claims: claims}),
      e('sensor.taskmate_pending_approvals', {chore_completions: [], reward_claims: [], ...pending})] : []),
  ]});
  h.user.is_admin = admin;
  const c = cardWith(h, {}), sent = [], toasts = [];
  const uiState = {...(on ? {kids_on: true} : {}), ...ui};
  c.uiPrefs = () => uiState;
  c.queue = () => {};
  c.toast = t => toasts.push(t);
  h.callService = async (...a) => { sent.push(a); };
  return {c, h, sent, toasts, uiState};
};
const states = c => Object.fromEntries(c.kidList()[0].tasks.map(t => [t.id, t.state]));

test('off by default: no Kids view and no Calendar tab, also with TaskMate installed', () => {
  const {c} = make({on: false, calendars: false});
  assert.equal(c.kidsOn(), false);
  assert.equal(c.tabAvailable('calendar'), false);
  assert.notEqual(c.calView(), 'kids');
});

test('turned on without TaskMate: nothing in Calendar, Settings say what is missing', () => {
  const {c} = make({source: false, calendars: false});
  assert.equal(c.tabAvailable('calendar'), false);
  assert.match(c.kidsPref((a, b, x) => `${a}|${b}|${x}`), /needs the free TaskMate integration/);
});

test('without a calendar the Calendar tab opens straight on Kids; with one the choice is kept', () => {
  const {c} = make({calendars: false});
  assert.equal(c.tabAvailable('calendar'), true);
  assert.equal(c.calView(), 'kids');
  const {c: b, uiState} = make();
  assert.equal(b.calView(), 'list');
  b.calViewMode = 'kids';
  assert.equal(b.calView(), 'kids');
  uiState.kids_on = false;
  assert.equal(b.calView(), 'list');
});

test('a sensor of another integration with children is not taken for TaskMate', () => {
  const {c, h} = make();
  h.entities['sensor.kids_overview'].platform = 'other';
  assert.equal(c.kidSource(), null);
});

test('tasks for today: day, person, availability, limits and parents', () => {
  const {c} = make({
    chores: [chore('today', {due_days: ['monday']}), chore('tuesday', {due_days: ['tuesday']}), chore('moved', {due_days: ['tuesday'], occ_today: true}), chore('removed', {occ_today: false}),
      chore('ben', {assigned_to: ['b']}), chore('all', {assigned_to: []}), chore('blocked'), chore('off', {enabled: false}), chore('once', {enabled: false}),
      chore('waits'), chore('twice', {daily_limit: 2}), chore('parent'), chore('week', {weekly_target: 2})],
    can: {blocked: {a: false}},
    done: [did('once', 'a'), did('waits', 'a', false), did('twice', 'a'), did('parent', '__parent__')],
    child: {weekly_chore_progress: {week: 2}},
  });
  assert.deepEqual(states(c), {today: 'open', moved: 'open', all: 'open', once: 'done', waits: 'wait', twice: 'open', parent: 'done'});
  assert.deepEqual([...c.kidList()].map(k => k.name), ['Anna', 'Ben']);
});

test('a shared task done by a sibling is gone for the others; a sick day asks for nothing', () => {
  const race = {chores: [chore('race', {assigned_to: [], assignment_mode: 'first_come'})], done: [did('race', 'b')]};
  assert.deepEqual(states(make(race).c), {});
  assert.deepEqual(states(make({chores: [chore('x')], child: {sick_today: true}}).c), {});
});

test('tasks with a photo, a note, an amount, a timer, steps or set times have no button in Aura', () => {
  const kinds = [{require_photo: true}, {open_ended: true}, {quantity_unit: 'pages'}, {task_type: 'timed'}, {steps: [{id: 's'}]}, {times: [{id: 't'}]}, {team: {size: 2}}];
  for (const k of kinds) {
    const html = make({chores: [chore('x', k)]}).c.kidsHTML();
    assert.doesNotMatch(html, /data-act="kid-done"/, JSON.stringify(k));
    assert.match(html, /Do it in TaskMate/);
  }
});

test('rewards: ready ones, the next goal, a waiting claim; pooled and secret ones stay in TaskMate', () => {
  const r = (id, cost, more = {}) => ({id, name: id, cost, icon: '', assigned_to: [], is_available: true, ...more});
  const {c} = make({rewards: [r('small', 5), r('big', 30), r('next', 20), r('jackpot', 1, {is_jackpot: true}), r('box', 1, {mystery: {count: 2}}), r('sold', 1, {is_available: false}), r('limit', 1, {limit_reached: {a: '2027-01-01'}}), r('asked', 4)],
    claims: [{claim_id: 'c', child_id: 'a', reward_id: 'asked', reward_name: 'asked'}]});
  const a = c.kidList()[0];
  assert.deepEqual([...a.ready].map(x => x.id), ['small']);
  assert.equal(a.goal.id, 'next');
  assert.deepEqual([...a.waiting].map(x => x.id), ['asked']);
  // 20 stars do not fit in a row: a bar
  assert.match(c.kidsHTML(), /kid-bar"><i style="width:60%"/);
});

test('only an administrator or a TaskMate parent sees the approvals', () => {
  const pending = {chore_completions: [{completion_id: 'x1', child_id: 'a', chore_name: 'Homework', points: 2, completed_at: '2026-12-27T15:00:00Z'}]};
  assert.match(make({pending}).c.kidsHTML(), /data-act="kid-ok"/);
  assert.doesNotMatch(make({pending, admin: false}).c.kidsHTML(), /kid-ok|kid-no/);
  assert.match(make({pending, admin: false, main: {parent_user_ids: ['u1']}}).c.kidsHTML(), /data-act="kid-ok"/);
});

test('every button sends its own TaskMate service and a second tap is ignored', async () => {
  const {c, sent} = make();
  await c.kidAct('kid-done', {id: 't', kid: 'a', key: 'kid:a:t:t:0'});
  await c.kidAct('kid-done', {id: 't', kid: 'a', key: 'kid:a:t:t:0'});
  await c.kidAct('kid-claim', {id: 'r', kid: 'a'});
  await c.kidAct('kid-ok', {id: '1', kind: 'chore'});
  await c.kidAct('kid-no', {id: '2', kind: 'chore'});
  await c.kidAct('kid-ok', {id: '3', kind: 'reward'});
  await c.kidAct('kid-no', {id: '4', kind: 'reward'});
  assert.deepEqual(JSON.parse(JSON.stringify(sent)), [['taskmate', 'complete_chore', {chore_id: 't', child_id: 'a'}], ['taskmate', 'claim_reward', {reward_id: 'r', child_id: 'a'}],
    ['taskmate', 'approve_chore', {completion_id: '1'}], ['taskmate', 'reject_chore', {completion_id: '2'}], ['taskmate', 'approve_reward', {claim_id: '3'}], ['taskmate', 'reject_reward', {claim_id: '4'}]]);
});

test('a refused command says so and the button can be used again', async () => {
  const {c, h, toasts} = make();
  h.callService = async () => { throw new Error('no'); };
  await c.kidAct('kid-ok', {id: '1', kind: 'chore'});
  assert.deepEqual(toasts, ['TaskMate did not accept the command.']);
  assert.equal(c.kidBusy('kid:ask:1'), false);
});

test('names from TaskMate are escaped and a photo must come from this Home Assistant', () => {
  const {c} = make({chores: [chore('x', {name: '<img src=x onerror=1>'})], child: {name: '<b>Eve</b>', avatar_image: 'https://example.com/a.png'}});
  const html = c.kidsHTML();
  assert.doesNotMatch(html, /<img|<b>Eve/);
});

test('hidden kids are left out and the setting is cleaned', () => {
  assert.deepEqual([...make({ui: {kids_hide: ['a']}}).c.kidList()].map(k => k.id), ['b']);
  assert.match(make({ui: {kids_hide: ['a', 'b']}}).c.kidsHTML(), /All kids are hidden/);
  const {run} = loadCard();
  assert.equal(run("normPrefs({v:1,ui:{kids_on:'yes'}}).ui?.kids_on"), undefined);
  assert.equal(run("normPrefs({v:1,ui:{kids_hide:[5]}}).ui?.kids_hide"), undefined);
  assert.equal(run("normPrefs({v:1,ui:{kids_on:true,kids_hide:['a','a']}}).ui.kids_hide.length"), 1);
});
