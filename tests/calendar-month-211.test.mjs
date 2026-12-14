import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #211: month view on the Calendar tab and the optional "Calendar: month" card on Home
const make = (first_weekday, lang = 'en') => {
  const h = makeHass({language:lang, entities:[
    {id:'calendar.family', name:'Family', state:'off'},
    {id:'calendar.work', name:'Work', state:'off'},
  ]});
  h.config.time_zone = 'Europe/Warsaw';
  if (first_weekday) h.locale.first_weekday = first_weekday;
  const c = cardWith(h, {});
  c.queue = () => {};
  return c;
};

test('#211: the grid starts on the week start from the HA profile and covers whole weeks', () => {
  // 1 Dec 2026 is a Tuesday, 31 Dec 2026 a Thursday
  const mon = make('monday').calGrid('2026-12');
  assert.equal(mon[0], '2026-11-30');
  assert.equal(mon.at(-1), '2027-01-03');
  assert.equal(mon.length, 35);
  const sun = make('sunday').calGrid('2026-12');
  assert.equal(sun[0], '2026-11-29');
  assert.equal(sun.at(-1), '2027-01-02');
  const sat = make('saturday').calGrid('2026-12');
  assert.equal(sat[0], '2026-11-28');
  assert.equal(sat.at(-1), '2027-01-01');
  // February 2027 starts on a Monday: four whole weeks
  assert.equal(make('monday').calGrid('2027-02').length, 28);
  for (const g of [mon, sun, sat]) assert.equal(g.length % 7, 0);
  // "language": Polish starts on Monday
  assert.equal(make('language', 'pl').calWeekStart(), 1);
  // no setting (older HA): the card language decides, with Monday as the fallback
  assert.ok([1, 7].includes(make(null, 'en').calWeekStart()));
});

test('#211: the month loads its own range and leaves the 14/60-day list alone', async () => {
  const c = make('monday'), calls = [];
  c._hass.callApi = async (method, path) => {
    calls.push(path);
    return path.startsWith('calendars/calendar.family')
      ? [{summary:'Trip', start:{date:'2026-12-10'}, end:{date:'2026-12-12'}}, {summary:'Late party', start:{dateTime:'2026-12-15T22:00:00+01:00'}, end:{dateTime:'2026-12-16T02:00:00+01:00'}}]
      : [{summary:'Sprint', start:{dateTime:'2026-12-15T09:00:00+01:00'}, end:{dateTime:'2026-12-15T10:00:00+01:00'}}];
  };
  c.loadCalendar = async () => { throw new Error('the list must not load here'); };
  await c.loadCalendarMonth('2026-12');
  assert.equal(calls.length, 2);
  const q = new URLSearchParams(calls[0].split('?')[1]);
  assert.ok(new Date(q.get('start')) <= new Date('2026-11-30T00:00:00+01:00'));
  assert.ok(new Date(q.get('end')) >= new Date('2027-01-04T00:00:00+01:00'));
  assert.equal(c.calEvents, undefined);
  assert.equal(c.calFor, undefined);
  // a second call within 10 minutes uses memory
  await c.loadCalendarMonth('2026-12');
  assert.equal(calls.length, 2);

  const {by} = c.calMonthDays('2026-12');
  const names = k => JSON.parse(JSON.stringify(by.get(k).map(ev => ev.summary)));
  // all-day end is exclusive: 10 and 11, not 12
  assert.deepEqual(names('2026-12-10'), ['Trip']);
  assert.deepEqual(names('2026-12-11'), ['Trip']);
  assert.deepEqual(names('2026-12-12'), []);
  // a timed event over midnight shows on both days; sorted by time
  assert.deepEqual(names('2026-12-15'), ['Sprint', 'Late party']);
  assert.deepEqual(names('2026-12-16'), ['Late party']);
  // colours per calendar
  assert.notEqual(c.calColor(by.get('2026-12-15')[0]), c.calColor(by.get('2026-12-15')[1]));
});

test('#211: grid HTML, tapping a day, ‹ › and Today', () => {
  const c = make('monday');
  c.calMonth = '2026-12';
  const key = c.calMonthCacheKey('2026-12');
  const many = ['A', 'B', 'C', 'D', 'E'].map((s, i) => ({summary:s, start:{dateTime:`2026-12-15T0${i + 1}:00:00+01:00`}, end:{dateTime:`2026-12-15T0${i + 1}:30:00+01:00`}, cal:{entity:'calendar.family'}, ci:0}));
  c.calMonths = new Map([[key, {events:[...many, {summary:'Trip', start:{date:'2026-12-10'}, end:{date:'2026-12-12'}, cal:{entity:'calendar.work'}, ci:1}], failed:0, at:Date.now()}]]);
  c.loadCalendarMonth = async () => {};
  let html = c.calMonthHTML();
  assert.equal((html.match(/data-act="cal-day"/g) || []).length, 35);
  assert.match(html, /December 2026/);
  assert.match(html, /data-val="2026-11-30" aria-pressed="false" aria-label="Monday, 30 November · No events on this day"|class="cal-cell out"/);
  assert.match(html, /data-val="2026-12-15"[^>]*aria-label="[^"]*5 events"[^>]*>.*?<small>\+2<\/small>/s);
  assert.match(html, /data-act="cal-month" data-val="-1"[^>]*aria-label="Previous month"/);
  // tap the 15th: its events under the grid
  c.calSel = '2026-12-15';
  html = c.calMonthHTML();
  assert.match(html, /data-val="2026-12-15" aria-pressed="true"/);
  assert.match(html, /cal-day.*<b>A<\/b>.*<b>E<\/b>/s);
  c.calSel = '2026-12-12';
  assert.match(c.calMonthHTML(), /No events on this day/);
  // ‹ › move one month and clear the tapped day; Today comes back to the current month
  c.calShift(1);
  assert.equal(c.calMonth, '2027-01');
  assert.equal(c.calSel, null);
  c.calShift(-1); c.calShift(-1);
  assert.equal(c.calMonth, '2026-11');
  c.calShift(0);
  assert.equal(c.calMonth, c.dayKey(Date.now()).slice(0, 7));
  assert.doesNotMatch(c.calMonthHTML(), /data-act="cal-month" data-val="0"/);
  c.calShift(1);
  assert.match(c.calMonthHTML(), /data-act="cal-month" data-val="0"[^>]*>Today/);
});

test('#211: Calendar tab List / Month toggle, the list keeps its 14 days', () => {
  const c = make('monday'), html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.renderPageScene = () => {};
  c.loadCalendar = async () => {};
  c.loadCalendarMonth = async () => {};
  const k = c.dayKey(Date.now() + 864e5);
  c.calFor = `${c.calIds().map(x => x.entity).join(',')}|${c.calDays()}`;
  c.calEvents = [{summary:'Dentist', start:{date:k}, end:{date:k}, cal:{entity:'calendar.family'}, ci:0}];
  c.renderCalendar();
  assert.match(html['#calendar-body'], /data-act="cal-view" data-val="list" aria-pressed="true"/);
  assert.match(html['#calendar-body'], /Dentist/);
  assert.doesNotMatch(html['#calendar-body'], /cal-grid/);
  c.calViewMode = 'month';
  c.renderCalendar();
  assert.match(html['#calendar-body'], /data-act="cal-view" data-val="month" aria-pressed="true"/);
  assert.match(html['#calendar-body'], /class="cal-grid"/);
  assert.equal(c.calDays(), 14);
  // without calendars there is no toggle and no month
  const none = cardWith(makeHass({language:'en', entities:[]}), {});
  none.queue = () => {};
  assert.equal(none.calendarMonthCard(), '');
});

test('#211: the Home "Calendar: month" card is off by default and full width', () => {
  const c = make('monday');
  const cards = c.homeCards();
  assert.equal(cards.find(x => x.key === 'calendar_month').on, false);
  c.loadCalendarMonth = async () => {};
  const card = c.calendarMonthCard();
  assert.match(card, /^<article class="tile wide-tile cal-month-card">/);
  assert.match(card, /Calendar: month/);
  assert.match(card, /class="cal-grid"/);
});
