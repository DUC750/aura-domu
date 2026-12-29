// #466 a notice on Home that the bins have to go out, and the order of bins and events in Calendar
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const TODAY = '2099-06-05';
const make = ({ui = {}, minute = 19 * 60, first = '2099-06-06', family = true} = {}) => {
  const c = cardWith(makeHass({entities:[{id:'calendar.abfall', name:'Abfall', state:'off', platform:'waste_collection_schedule'}, ...(family ? [{id:'calendar.family', name:'Family', state:'off'}] : [])]}), {});
  c.queue = () => {}; c.toast = () => {};
  c.dayKey = () => TODAY; c.dayDiff = k => (Date.parse(k) - Date.parse(TODAY)) / 864e5; c.minuteOfDay = () => minute;
  c._hass.callApi = async () => [];
  c.binCal = [{summary:'Restmüll', start:{date:first}, binCal:'calendar.abfall'}, {summary:'Papier', start:{date:'2099-06-10'}, binCal:'calendar.abfall'}];
  c.binCalFor = 'calendar.abfall'; c.binCalAt = Date.now(); c.binCalSession = c.agendaSession();
  c.setPrefs(p => { Object.assign(p.ui, ui); });
  return c;
};
const bins = c => c.noticeList(c.getModel().rows).filter(n => n.kind === 'bins');
const tap = (c, act, data) => { const btn = {dataset:{act, ...data}, closest:() => null}; c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}}); };

test('off by default; Settings show it only when there are bins', () => {
  const c = make();
  assert.equal(bins(c).length, 0);
  tap(c, 'notice-src', {val:'bins'});
  assert.equal(c.prefs().ui.notice_bins, true);
  assert.equal(bins(c).length, 1);
});

test('the day before: from the chosen time until the collection is over or the notice is closed', () => {
  const ui = {notice_bins:true};
  assert.equal(bins(make({ui, minute:18 * 60 + 59})).length, 0);
  const c = make({ui}), [n] = bins(c);
  assert.match(n.title, /^Wystaw kosze: \S/);
  assert.equal(n.text, 'Odbiór: jutro');
  assert.equal(n.go, 'calendar');
  assert.equal(bins(make({ui, minute:5, first:TODAY}))[0].text, 'Odbiór: dziś');
  assert.equal(bins(make({ui, first:'2099-06-07'})).length, 0);
  assert.equal(bins(make({ui:{...ui, notice_bins_at:'20:30'}})).length, 0);
  c.dismissNotice(n.key);
  assert.equal(bins(c).length, 0);
});

test('on the collection day: only then, from the chosen time', () => {
  const ui = {notice_bins:true, notice_bins_day:'same'};
  assert.equal(bins(make({ui})).length, 0);
  assert.equal(bins(make({ui, first:TODAY, minute:6 * 60})).length, 0);
  assert.equal(bins(make({ui, first:TODAY, minute:7 * 60})).length, 1);
});

test('hidden waste types and a hidden Bins tab give no notice; without Calendar the notice opens Bins', () => {
  assert.equal(bins(make({ui:{notice_bins:true, bin_hidden:['Restmüll']}})).length, 0);
  assert.equal(bins(make({ui:{notice_bins:true, bins_tab:true}}))[0].go, 'bins');
  const c = make({ui:{notice_bins:true}}); c.tabVisible = k => k !== 'bins';
  assert.equal(bins(c).length, 0);
});

test('Calendar: bins move above the events only when chosen', () => {
  const order = ui => {
    const list = [], el = id => ({id, get previousElementSibling() { return list[list.indexOf(this) - 1] || null; }, before(x) { list.splice(list.indexOf(x), 1); list.splice(list.indexOf(this), 0, x); }, after(x) { list.splice(list.indexOf(x), 1); list.splice(list.indexOf(this) + 1, 0, x); }});
    const a = el('#calendar-body'), b = el('#calendar-bins'); list.push(a, b);
    const c = make({ui}); c.setHTML = () => {}; c.$ = s => list.find(x => x.id === s);
    c.renderCalendarBins(); const first = list.map(x => x.id).join();
    c.setPrefs(p => { delete p.ui.bins_on_top; }); c.renderCalendarBins();
    return [first, list.map(x => x.id).join()];
  };
  assert.deepEqual(order({}), ['#calendar-body,#calendar-bins', '#calendar-body,#calendar-bins']);
  assert.deepEqual(order({bins_on_top:true}), ['#calendar-bins,#calendar-body', '#calendar-body,#calendar-bins']);
});
