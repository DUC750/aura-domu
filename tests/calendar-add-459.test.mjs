// #459: add an event from the Calendar tab, into the calendar chosen in Settings
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const make = (config = {}) => {
  const h = makeHass({language: 'en', entities: [
    {id: 'calendar.family', name: 'Family', state: 'off', attributes: {supported_features: 1}},
    {id: 'calendar.holidays', name: 'Holidays', state: 'off', attributes: {}},
    {id: 'calendar.work', name: 'Work', state: 'off', attributes: {supported_features: 7}},
  ]});
  for (const [id, f] of [['family', 1], ['holidays', 0], ['work', 7]]) h.states[`calendar.${id}`].attributes.supported_features = f;
  h.config.time_zone = 'Europe/Warsaw';
  const c = cardWith(h, config), sent = [], said = [], dialog = {closed: 0, close() { this.closed++; }, querySelectorAll: () => []};
  c.queue = () => {}; c.renderEditor = () => {}; c.toast = m => said.push(m); c.signatures = {};
  c.$ = s => s === '.aura-dialog' ? dialog : null;
  c.openEditor = what => { c.editing = what; };
  h.callService = async (...a) => { sent.push(a); };
  return {c, h, sent, said, dialog};
};
globalThis.requestAnimationFrame ||= f => f();
const plain = x => JSON.parse(JSON.stringify(x));
const draft = more => ({cal: 'calendar.family', summary: 'Dentist', all: false, d0: '2026-12-31', t0: '23:30', d1: '2027-01-01', t1: '00:30', location: '', description: '', ...more});

test('only calendars that Home Assistant can add to are offered', () => {
  const {c} = make();
  assert.deepEqual(plain(c.calWritable().map(x => x.entity)), ['calendar.family', 'calendar.work']);
  c.readOnly = id => id === 'calendar.family';
  assert.deepEqual(plain(c.calWritable().map(x => x.entity)), ['calendar.work']);
});

test('the default calendar comes from Settings, a calendar that is gone falls back to the first one', () => {
  const {c} = make();
  assert.equal(c.calDefault().entity, 'calendar.family');
  c.uiPrefs = () => ({cal_add: 'calendar.work'});
  assert.equal(c.calDefault().entity, 'calendar.work');
  c.uiPrefs = () => ({cal_add: 'calendar.gone'});
  assert.equal(c.calDefault().entity, 'calendar.family');
});

test('the form starts on the tapped day at 10:00, or today at the next full hour, also near midnight', () => {
  const {c} = make();
  c.dayKey = () => '2026-12-31'; c.minuteOfDay = () => 23 * 60 + 20;
  c.openCalAdd('2027-01-05');
  let o = c.editing.draft;
  assert.deepEqual([o.d0, o.t0, o.d1, o.t1], ['2027-01-05', '10:00', '2027-01-05', '11:00']);
  c.openCalAdd();
  o = c.editing.draft;
  assert.deepEqual([o.d0, o.t0, o.d1, o.t1], ['2027-01-01', '00:00', '2027-01-01', '01:00']);
});

test('what is sent: local time for a timed event, an exclusive end for all-day, no empty fields', () => {
  const {c} = make();
  assert.deepEqual(plain(c.calEventData(draft({summary: ' Dentist '}))), {entity_id: 'calendar.family', summary: 'Dentist', start_date_time: '2026-12-31 23:30:00', end_date_time: '2027-01-01 00:30:00'});
  assert.deepEqual(plain(c.calEventData(draft({all: true, d1: '2026-12-31', location: 'Home', description: 'x'}))), {entity_id: 'calendar.family', summary: 'Dentist', start_date: '2026-12-31', end_date: '2027-01-01', location: 'Home', description: 'x'});
});

test('no name, an end before the start and missing times are stopped before sending', () => {
  const {c} = make();
  assert.equal(c.calEventError(draft()), '');
  assert.equal(c.calEventError(draft({all: true, d1: '2026-12-31'})), '', 'one all-day day');
  assert.notEqual(c.calEventError(draft({summary: '  '})), '');
  for (const bad of [{d1: '2026-12-31', t1: '23:30'}, {t0: ''}, {t1: ''}, {d1: ''}, {all: true, d1: '2026-12-30'}]) assert.notEqual(c.calEventError(draft(bad)), '', JSON.stringify(bad));
});

test('saving sends once, closes the window, shows the day and reads the calendars again', async () => {
  const {c, sent, said, dialog} = make();
  c.calView = () => 'month'; c.calMonths = new Map([['a', {at: 5}]]); c.calAt = 5; c.tileCalendars = new Map([['b', {at: 5}]]);
  c.editing = {type: 'calevent', draft: draft()};
  await Promise.all([c.calEditorAction('ed-cal-save'), c.calEditorAction('ed-cal-save')]);
  clearTimeout(c.calLater);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].slice(0, 2), ['calendar', 'create_event']);
  assert.equal(dialog.closed, 1);
  assert.deepEqual([c.calMonth, c.calSel, c.calAt, c.calMonths.get('a').at, c.tileCalendars.get('b').at], ['2026-12', '2026-12-31', 0, 0, 0]);
  assert.match(said[0], /Dentist/);
});

test('when Home Assistant refuses, the window stays open with the text that was typed', async () => {
  const {c, h, dialog} = make();
  h.callService = async () => { throw new Error('no'); };
  const ed = c.editing = {type: 'calevent', draft: draft()};
  await c.calEditorAction('ed-cal-save');
  assert.equal(dialog.closed, 0);
  assert.equal(ed.saving, false); assert.ok(ed.error); assert.equal(ed.draft.summary, 'Dentist');
});

test('a moved start takes the end with it', () => {
  const {c} = make(), f = {d0: {value: '2027-01-10'}, t0: {value: '08:00'}, d1: {value: '2027-01-01'}, t1: {value: '00:30'}};
  c.$ = s => f[/name=(\w+)/.exec(s)?.[1]] || null;
  c.calCapture = () => {};
  c.calStartMoved({draft: draft()});
  assert.deepEqual([f.d1.value, f.t1.value], ['2027-01-10', '09:00']);
});

test('the setting is kept only for a real calendar, and typed text is escaped', () => {
  const {c} = make(), src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /id === 'cal_add' \? \(typeof v === 'string' && \/\^calendar/);
  const html = c.calDialog({draft: draft({summary: '"><img src=x>', description: '</textarea><img>'})});
  assert.ok(!html.includes('<img')); assert.match(html, /data-val="calendar\.work"/); assert.ok(!html.includes('calendar.holidays'));
});
