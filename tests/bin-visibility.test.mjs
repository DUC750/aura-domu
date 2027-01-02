import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const types = ['Restmüll','Restmüll-50%','Gelb','Papier','Bio','Sperrmüll','Weihnachtsbaum'];
const event = (summary, date = '2099-06-06', binCal = 'calendar.waste') => ({summary,start:{date},binCal});
function setup(events = types.map(t=>event(t)), bins = {}, more = []) {
  const hass = makeHass({entities:[
    {id:'calendar.waste', state:'off', platform:'waste_collection_schedule'},
    {id:'calendar.family', name:'Family', state:'off'}, ...more
  ]});
  const c = cardWith(hass, {bins, overview:['bins']});
  c.queue = c.toast = c.renderPageScene = () => {};
  c.dayKey = () => '2099-06-05';
  c.dayDiff = k => (Date.parse(k) - Date.parse('2099-06-05')) / 864e5;
  c.binCal = events;
  c.binCalFor = c.binSource().calendars.join(',');
  c.binCalAt = Date.now();
  c.html = {};
  c.setHTML = (key, html) => { c.html[key] = html; };
  return c;
}
function toggle(c, src, reset = false) {
  const button = {dataset:{act:reset ? 'bin-kind-reset' : 'bin-kind-visible', src, val:src.toLowerCase()}};
  c.click({target:{closest:sel=>sel === 'button' ? button : null}});
  clearTimeout(c.prefsTimer);
}
const visible = c => Array.from(c.binCollections(),d=>Array.from(d.bins,b=>b.src)).flat();
const editor = c => c.binKindsPref((title,note,html)=>html);

test('exact source names remain independent with a shared keyword, custom name, colour and icon', () => {
  const c = setup();
  assert.deepEqual(visible(c),types);
  const rule = {word:true,name:'Hausmüll',color:'brown',icon:'tree'};
  c.setPrefs(p=>{ p.ui.bin_kinds = {rest:rule}; });
  toggle(c,'Restmüll');
  assert.deepEqual(visible(c),types.slice(1));
  assert.equal(c.binCollections()[0].bins[0].name,'Hausmüll');
  assert.equal(c.binKindsList().length,types.length);
  assert.match(editor(c),/data-act="bin-kind-visible" data-src="Restmüll" aria-pressed="false"/);
  assert.match(editor(c),/Hausmüll · Restmüll-50%/);
  toggle(c,'Restmüll-50%');
  toggle(c,'Restmüll');
  assert.deepEqual(visible(c),[types[0],...types.slice(2)]);
  assert.deepEqual({...c.uiPrefs().bin_kinds.rest},rule);
});

test('two calendars and a sensor filter before date and colour grouping', () => {
  const c = setup([event('Restmüll'),event('Restmüll-50%','2099-06-07','calendar.other'),event('Black small, Black large','2099-06-08')],
    {calendar:['calendar.waste','calendar.other'],sensor:'sensor.bin'},
    [{id:'calendar.other',state:'off'},{id:'sensor.bin',state:'ok',attrs:{'2099-06-06':'Restmüll','2099-06-07':'Papier'}}]);
  assert.ok(c.binKindsList().some(b=>b.src === 'Black small'));
  toggle(c,'Black large');
  toggle(c,'Restmüll');
  assert.equal(c.binCollections()[0].k,'2099-06-07');
  assert.deepEqual(visible(c),['Papier','Restmüll-50%','Black small']);
});

test('home card, reminder, Bins and Calendar filter waste only', () => {
  const c = setup([event('Restmüll'),event('Bio')]);
  c.calEvents = [{...event('Restmüll meeting'),cal:{entity:'calendar.family'},ci:0}];
  c.calFor = 'calendar.family|14';
  c.renderCalendar();
  const before = c.html['#calendar-body'];
  assert.match(before,/Restmüll meeting/);
  assert.match(c.overview([],[]),/Restmüll/);
  assert.match(JSON.stringify(c.snapshot.chips),/Restmüll/);
  toggle(c,'Restmüll');
  c.renderBins();
  c.renderCalendarBins();
  c.renderCalendar();
  assert.equal(c.html['#calendar-body'],before);
  for (const html of [c.html['#bins-body'],c.html['#calendar-bins'],c.overview([],[]),JSON.stringify(c.snapshot.chips)]) {
    assert.doesNotMatch(html,/Restmüll/);
    assert.match(html,/Bio/);
  }
});

test('all types hidden, new types visible, hidden types editable without a future date', () => {
  const c = setup();
  for (const t of types) toggle(c,t);
  assert.equal(c.binCollections().length,0);
  c.renderBins();
  c.renderCalendarBins();
  for (const html of [c.overview([],[]),c.html['#bins-body'],c.html['#calendar-bins']]) assert.doesNotMatch(html,/Restmüll|bins-next/);
  assert.ok(!c.snapshot.chips.some(([icon])=>icon === 'bin'));
  c.binCal = [event('Glas')];
  c.invalidate();
  assert.deepEqual(visible(c),['Glas']);
  assert.match(editor(c),/Restmüll-50%/);
  toggle(c,'Restmüll');
  c.binCal.push(event('Restmüll'));
  assert.deepEqual(visible(c),['Glas','Restmüll']);
});

test('account save, local reload, backup import and reset', async () => {
  const c = setup();
  let stored;
  c._hass.callWS = async msg=>{
    if (msg.type === 'frontend/set_user_data') stored = msg.value;
    return {value:stored};
  };
  toggle(c,'Restmüll');
  await c.savePrefs();
  assert.deepEqual([...stored.ui.bin_hidden],['Restmüll']);
  const copy = new c.constructor();
  copy.config = c.config;
  copy._hass = c._hass;
  assert.deepEqual([...copy.uiPrefs().bin_hidden],['Restmüll']);
  const restored = setup();
  restored.importPrefs(JSON.stringify(c.ensureStore().user));
  assert.deepEqual(visible(restored),types.slice(1));
  toggle(restored,'Restmüll',true);
  assert.equal(restored.uiPrefs().bin_hidden,undefined);
  assert.deepEqual(visible(restored),types);
});

test('manual schedules respect visibility without modifying YAML', () => {
  const item = {name:'Glas', color:'#123456', dates:['2099-06-06']};
  const c = setup([], {schedule:[item]});
  assert.match(editor(c),/data-src="Glas"/);
  toggle(c,'Glas');
  assert.equal(c.binCollections().length,0);
  toggle(c,'Glas');
  assert.equal(c.binCollections()[0].bins[0].col,item.color);
});

test('changing a label does not change visibility or a matching YAML rule', () => {
  const kinds = {rest:{name:'Grey',color:'#abcdef',icon:'tree'}};
  const c = setup([event('Restmüll, Restmüll-50%')], {kinds});
  toggle(c,'Restmüll');
  c.setBinKind('restmüll','name','Renamed');
  clearTimeout(c.prefsTimer);
  assert.deepEqual(visible(c),['Restmüll-50%']);
  assert.equal(c.binCollections()[0].bins[0].name,'Grey');
  toggle(c,'Restmüll');
  assert.equal(c.binCollections()[0].bins[0].name,'Renamed');
  assert.equal(c.binCollections()[0].bins[0].col,'#abcdef');
  assert.equal(c.binCollections()[0].bins[0].icon,'tree');
});

test('every waste type has its own switch, so no type has to be opened first', () => {
  const c = setup();
  toggle(c,'Papier');
  const html = editor(c), shown = [...html.matchAll(/data-act="bin-kind-visible" data-src="([^"]+)" aria-pressed="(\w+)" aria-label="([^"]+)"/g)];
  assert.deepEqual(shown.map(m=>[m[1],m[2]]),types.map(t=>[t,String(t !== 'Papier')]));
  assert.ok(shown.every(m=>m[3].length > m[1].length),'each switch says which type it belongs to');
  assert.equal(html.match(/class="bin-line" data-off/g).length,1);
  // a type added by hand is only a name and a colour, there is nothing to hide
  c.setPrefs(p=>{ p.ui.bin_kinds = {szklo:{word:true}}; });
  assert.equal([...editor(c).matchAll(/bin-kind-visible/g)].length,types.length);
});

test('Add type without a word says what to type and moves to the field', () => {
  const c = setup(), toasts = [], field = {value:' ',focus(){ this.focused = true; }};
  c.toast = text => toasts.push(text);
  c.$ = sel => sel === '.bin-kind-new' ? field : null;
  const add = () => c.click({target:{closest:sel=>sel === 'button' ? {dataset:{act:'bin-kind-add'}} : null}});
  add();
  assert.equal(field.focused,true);
  assert.equal(toasts.length,1);
  assert.equal(c.uiPrefs().bin_kinds,undefined);
  field.value = 'Gabaryty';
  add();
  clearTimeout(c.prefsTimer);
  assert.equal(c.uiPrefs().bin_kinds.gabaryty.word,true);
  assert.equal(toasts.length,1);
});
