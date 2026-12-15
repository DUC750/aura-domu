// Bins inside the Calendar tab (no own tab) unless there is no Calendar tab or the own tab is chosen
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = ({config = {}, family = true, tabs = null} = {}) => {
  const {AuraDomu, storage} = loadCard();
  if (tabs) storage.set('aura-domu:tabs', JSON.stringify(tabs));
  const ents = [{id:'calendar.abfall', name:'Abfall', state:'off', platform:'waste_collection_schedule'}];
  if (family) ents.push({id:'calendar.family', name:'Family', state:'off'});
  const hass = makeHass({entities:ents});
  hass.callApi = async path => [];
  const c = new AuraDomu();
  c.config = config; c._hass = hass; c.applyLang();
  c.queue = () => {}; c.toast = () => {};
  c.dayKey = () => '2099-06-05';
  c.dayDiff = k => (Date.parse(k) - Date.parse('2099-06-05')) / 864e5;
  c.binCal = [{summary:'Restmüll', start:{date:'2099-06-06'}, binCal:'calendar.abfall'},{summary:'Papier', start:{date:'2099-06-10'}, binCal:'calendar.abfall'}];
  c.binCalFor = 'calendar.abfall'; c.binCalAt = Date.now(); c.binCalSession = c.agendaSession();
  const out = {};
  c.setHTML = (sel, html) => { out[sel] = html; };
  return {c, out};
};

test('with a Calendar tab the bins move into it, the Bins tab is not in the menu', () => {
  const {c, out} = setup();
  assert.equal(c.tabVisible('bins'), true, 'Home card and chips still use the bins');
  assert.equal(c.binsInCalendar(), true);
  c.renderCalendarBins();
  assert.match(out['#calendar-bins'], /bins-next/);
  assert.match(out['#calendar-bins'], /Restmüll/);
  assert.match(out['#calendar-bins'], /Papier/);
});

test('without other calendars the Bins tab stays as before', () => {
  const {c, out} = setup({family:false});
  assert.equal(c.tabVisible('calendar'), false);
  assert.equal(c.binsInCalendar(), false);
  c.renderCalendarBins();
  assert.equal(out['#calendar-bins'], '');
});

test('a hidden Bins tab still hides the bins, a hidden Calendar tab keeps the Bins tab', () => {
  assert.equal(setup({tabs:{bins:true}}).c.binsInCalendar(), false);
  assert.equal(setup({config:{hidden_tabs:['bins']}}).c.binsInCalendar(), false);
  assert.equal(setup({config:{hidden_tabs:['calendar']}}).c.binsInCalendar(), false);
  assert.equal(setup({tabs:{calendar:true}}).c.binsInCalendar(), false);
});

test('own tab by YAML or Settings; Settings win', () => {
  assert.equal(setup({config:{bins:{own_tab:true}}}).c.binsInCalendar(), false);
  const {c} = setup({config:{bins:{own_tab:true}}});
  c.setPrefs(q=>{ q.ui.bins_tab = false; });
  assert.equal(c.binsInCalendar(), true);
  c.setPrefs(q=>{ q.ui.bins_tab = true; });
  assert.equal(c.binsInCalendar(), false);
});

test('bin calendars never appear twice in the Calendar tab or on Home, also when picked by hand', () => {
  for (const ownTab of [false, true]) {
    const {c} = setup({config:{bins:{calendar:['calendar.abfall'], own_tab:ownTab}}});
    c.setPrefs(q=>{ q.ui.calendars = ['calendar.abfall','calendar.family']; });
    assert.deepEqual(JSON.parse(JSON.stringify(c.calIds().map(x=>x.entity))), ['calendar.family'], `own tab: ${ownTab}`);
    assert.equal(c.binsInCalendar(), !ownTab);
  }
  // several bin calendars, YAML calendar list
  const {c} = setup({config:{calendar:{entities:['calendar.abfall','calendar.family']}}});
  assert.deepEqual(JSON.parse(JSON.stringify(c.calIds().map(x=>x.entity))), ['calendar.family']);
});

test('only bin calendars picked under Calendars: the other calendars are used, the Calendar tab stays', () => {
  const {c} = setup({config:{bins:{calendar:['calendar.abfall']}}});
  c.setPrefs(q=>{ q.ui.calendars = ['calendar.abfall']; });
  assert.deepEqual(JSON.parse(JSON.stringify(c.calIds().map(x=>x.entity))), ['calendar.family']);
  assert.equal(c.tabVisible('calendar'), true);
  assert.equal(c.binsInCalendar(), true);
  // nothing but the bin calendar in Home Assistant: no Calendar tab, the Bins tab as before
  const only = setup({family:false, config:{bins:{calendar:['calendar.abfall']}}}).c;
  only.setPrefs(q=>{ q.ui.calendars = ['calendar.abfall']; });
  assert.equal(only.tabVisible('calendar'), false);
  assert.equal(only.tabVisible('bins'), true);
});

test('opted-in bin calendars appear once in the list and month without changing the Bins section', async () => {
  const {c,out} = setup({config:{bins:{calendar:'calendar.abfall'}}});
  const calls = [];
  c._hass.callApi = async (method,path) => { calls.push(path.split('?')[0]); return []; };
  c.binCal.push({binCal:'calendar.abfall',summary:'Recycling',start:{date:'2099-06-06'},end:{date:'2099-06-07'}});
  c.binCal.push({...c.binCal.at(-1)});
  c.setPrefs(q=>{ q.ui.calendars = ['calendar.abfall','calendar.family','calendar.abfall']; q.ui.bins_in_events = true; });
  await c.loadCalendar();
  assert.deepEqual(calls,['calendars/calendar.family']);
  assert.equal(c.calEventsSorted().filter(event=>event.summary === 'Recycling').length,1);
  calls.length = 0;
  await c.loadCalendarMonth('2099-06');
  assert.deepEqual(calls,['calendars/calendar.family']);
  assert.equal(c.calMonthDays('2099-06').by.get('2099-06-06').filter(event=>event.summary === 'Recycling').length,1);
  assert.equal(c.calMonthDays('2099-06').by.get('2099-06-07').length,0);
  c.renderCalendarBins();
  assert.match(out['#calendar-bins'],/Restmüll/);
  c.setPrefs(q=>{ q.ui.bins_in_events = false; });
  assert.deepEqual(Array.from(c.calIds(),item=>item.entity),['calendar.family']);
});

test('a configured waste calendar can supply a calendar on its own and unavailable sources stay excluded', () => {
  const {c} = setup({family:false});
  c.setPrefs(q=>{ q.ui.bins_in_events = true; });
  assert.equal(c.tabVisible('calendar'),true);
  assert.deepEqual(Array.from(c.calIds(),item=>item.entity),['calendar.abfall']);
  c._hass.states['calendar.abfall'].state = 'unavailable';
  c.invalidate();
  assert.equal(c.calIds().length,0);
});


test('calendar collections preserve visible types, filters, and account backups', async () => {
  const {c} = setup({config:{bins:{calendar:'calendar.abfall'}}});
  c.binCal = [
    {binCal:'calendar.abfall',summary:'Paper, Green',start:{date:'2099-06-06'},end:{date:'2099-06-07'}},
    {binCal:'calendar.abfall',summary:'Green',start:{date:'2099-06-06'},end:{date:'2099-06-07'}},
    {binCal:'calendar.abfall',summary:'Private Green',start:{date:'2099-06-08'},end:{date:'2099-06-09'}},
  ];
  c.setPrefs(q=>{ q.ui.bins_in_events = true; q.ui.bin_hidden = ['Paper']; q.ui.cal_hide = 'private'; });
  await c.loadCalendar();
  await c.loadCalendarMonth('2099-06');
  assert.deepEqual(Array.from(c.calEventsSorted(),e=>e.summary),['Green']);
  assert.deepEqual(Array.from(c.calMonthDays('2099-06').by.get('2099-06-06'),e=>e.summary),['Green']);
  assert.equal(c.calMonthDays('2099-06').by.get('2099-06-08').length,0);
  assert.match(c.calendarHomeCard(),/Green/);
  assert.doesNotMatch(c.calendarHomeCard(),/Paper|Private/);
  const target = setup().c;
  assert.equal(target.importPrefs(c.backupText()),true);
  assert.equal(target.uiPrefs().bins_in_events,true);
});

test('a cold collection cache is shared across Calendar list, month and Bins', async () => {
  const {c} = setup();
  c.binCal = null;
  c.setPrefs(q=>{ q.ui.bins_in_events = true; });
  let release;
  const pending = new Promise(resolve=>{ release = resolve; }), requests = [];
  c._hass.callApi = async (method,path) => {
    requests.push(path.split('?')[0]);
    return path.startsWith('calendars/calendar.abfall?') ? pending : [];
  };
  await Promise.all([c.loadCalendar(),c.loadCalendarMonth('2099-06')]);
  c.binCollections();
  assert.equal(requests.filter(path=>path === 'calendars/calendar.abfall').length,1);
  release([{summary:'Recycling',binCal:'calendar.abfall',start:{date:'2099-06-06'},end:{date:'2099-06-07'}}]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(c.calEventsSorted().length,1);
  assert.equal(c.calMonthDays('2099-06').by.get('2099-06-06').length,1);
});

test('calendar collections ignore a prior account cache after reconnect',()=>{
  const {c}=setup();
  c.setPrefs(p=>{p.ui.bins_in_events=true;});
  assert.ok(c.calCollectionEvents().length);
  c._hass={...c._hass,user:{id:'another-account'}};
  assert.deepEqual(Array.from(c.calCollectionEvents()),[]);
  clearTimeout(c.prefsTimer);
});
