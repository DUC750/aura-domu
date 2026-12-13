import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #193: HA gives all-day events with an exclusive end date. An event from yesterday has end = today.
test('#193: an all-day event that ended yesterday is not shown under Today', () => {
  const c = cardWith(makeHass({entities:[{id:'calendar.familia', name:'Familia', state:'off'}]}), {});
  c.queue = () => {};
  c.loadCalendar = async () => {};
  const day = n => c.dayKey(Date.now() + n * 864e5);
  c.calFor = `${c.calIds().map(x => x.entity).join(',')}|${c.calDays()}`;
  c.calEvents = [
    {summary:'Gestern', start:{date:day(-1)}, end:{date:day(0)}},
    {summary:'Heute', start:{date:day(0)}, end:{date:day(1)}},
    {summary:'Ohne Ende heute', start:{date:day(0)}},
    {summary:'Ohne Ende gestern', start:{date:day(-1)}},
    {summary:'Mehrtägig', start:{date:day(-2)}, end:{date:day(2)}},
    {summary:'Morgen', start:{date:day(1)}, end:{date:day(2)}},
  ].map(ev => ({...ev, cal:{entity:'calendar.familia'}, ci:0}));
  const list = c.calEventsSorted();
  const names = list.map(ev => ev.summary);
  assert.ok(!names.includes('Gestern'));
  assert.ok(!names.includes('Ohne Ende gestern'));
  assert.ok(names.includes('Heute'));
  assert.ok(names.includes('Ohne Ende heute'));
  // a multi-day event in progress is still listed under today
  assert.equal(list.find(ev => ev.summary === 'Mehrtägig').k, day(0));
  assert.equal(list.find(ev => ev.summary === 'Morgen').k, day(1));
});
