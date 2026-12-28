// 0.18.9 paczka B: wybory z menu zamiast YAML – domownicy, kalendarze, kosze, czujnik na zewnątrz,
// pokoje na Domu, szybkie akcje, tylko podgląd, wykluczenie z oceny Ochrony
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const home = () => makeHass({
  areas:[{id:'salon', name:'Salon'}, {id:'kuchnia', name:'Kuchnia'}, {id:'sypialnia', name:'Sypialnia'}],
  entities:[
    {id:'person.ania', name:'Ania', state:'home'}, {id:'person.jan', name:'Jan', state:'not_home'}, {id:'person.tech', name:'Konto techniczne', state:'home'},
    {id:'calendar.rodzina', name:'Rodzina', state:'off'}, {id:'calendar.praca', name:'Praca', state:'off'}, {id:'calendar.smieci', name:'Śmieci', state:'off'},
    {id:'weather.home', name:'Dom', state:'cloudy', attrs:{temperature:7.4, temperature_unit:'°C'}},
    {id:'sensor.pompa_zewnatrz', name:'Pompa – na zewnątrz', state:'3.1', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
    {id:'light.salon', name:'Salon sufit', area:'salon', state:'off'}, {id:'light.kuchnia', name:'Kuchnia', area:'kuchnia', state:'on'}, {id:'light.sypialnia', name:'Sypialnia', area:'sypialnia', state:'off'},
    {id:'scene.wieczor', name:'Wieczór', state:'2026-12-07T10:00:00Z'}, {id:'script.film', name:'Film', state:'off'}, {id:'switch.choinka', name:'Choinka', state:'off'},
    {id:'binary_sensor.okno_salon', name:'Okno salon', area:'salon', state:'on', attrs:{device_class:'window'}},
    {id:'binary_sensor.okno_garaz', name:'Okno garaż (błędne)', area:'kuchnia', state:'unavailable', attrs:{device_class:'window'}},
  ],
});
const card = () => { const c = cardWith(home(), {}); c.queue = () => {}; c.toast = () => {}; return c; };
const multiPick = (c, id, vals) => { c.closePicker = () => {}; c.picking = {kind:'ui', id, selected:new Set()}; for (const v of vals) c.choosePicked(v); };

test('domownicy: wybór osób bez konta technicznego', () => {
  const c = card();
  assert.equal(c.peopleRows().length, 3);
  multiPick(c, 'people', ['person.ania', 'person.jan']);
  assert.deepEqual(plain(c.peopleRows().map(r => r.id)), ['person.ania', 'person.jan']);
});

test('kalendarze i kosze: wybrane kalendarze, kalendarz koszy z dowolnego kalendarza', () => {
  const c = card();
  multiPick(c, 'calendars', ['calendar.rodzina']);
  assert.deepEqual(plain(c.calIds().map(x => x.entity)), ['calendar.rodzina']);
  multiPick(c, 'bins_calendar', ['calendar.smieci']);
  assert.equal(c.binSource().calendar, 'calendar.smieci');
  c.setPrefs(p => { delete p.ui.calendars; });
  assert.ok(!c.calIds().some(x => x.entity === 'calendar.smieci'), 'kalendarz koszy nie dubluje się w Kalendarzu');
});

test('temperatura na zewnątrz z własnego czujnika zamiast prognozy', () => {
  const c = card();
  assert.equal(c.row('weather.home').attrs.temperature, 7.4);
  c.picking = {kind:'ui', id:'outdoor_temp'}; c.closePicker = () => {}; c.choosePicked('sensor.pompa_zewnatrz');
  assert.equal(c.row('weather.home').attrs.temperature, 3.1);
});

test('szybkie akcje: scena, skrypt i przełącznik w wybranej kolejności; zmiana kolejności i usuwanie', () => {
  const c = card();
  multiPick(c, 'quick', ['switch.choinka', 'scene.wieczor', 'script.film']);
  const ids = () => [...c.presets(c.getModel().rows).matchAll(/data-id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids(), ['switch.choinka', 'scene.wieczor', 'script.film']);
  const btn = (act, val, dir) => ({dataset:{act, key:'quick', val, dir}, closest:() => null});
  const press = b => c.click({target:{closest:sel => sel === 'button' ? b : null}, composedPath:() => [b], preventDefault(){}, stopPropagation(){}});
  { const b = btn('ui-move', 'script.film', '-1'); b.closest = () => b; press(b); }
  assert.deepEqual(ids(), ['switch.choinka', 'script.film', 'scene.wieczor']);
  { const b = btn('ui-del', 'switch.choinka'); b.closest = () => b; press(b); }
  assert.deepEqual(ids(), ['script.film', 'scene.wieczor']);
});

test('szybka akcja przełącznika: homeassistant.toggle; skrypt: script.turn_on', async () => {
  const c = card(); const calls = [];
  c._hass.callService = async (d, s, data) => { calls.push([d, s, data.entity_id]); };
  await c.activateScene('switch.choinka'); await c.activateScene('script.film'); await c.activateScene('scene.wieczor');
  assert.deepEqual(calls, [['homeassistant', 'toggle', 'switch.choinka'], ['script', 'turn_on', 'script.film'], ['scene', 'turn_on', 'scene.wieczor']]);
});

test('pokoje na Domu: wybór i kolejność, zakładka Pokoje bez zmian', () => {
  const c = card();
  multiPick(c, 'home_rooms', ['sypialnia', 'salon']);
  assert.deepEqual(plain(c.prefs().ui.home_rooms), ['sypialnia', 'salon']);
  assert.equal(c.allRooms.length, 3);
});

test('tylko podgląd: bez przycisku zasilania i bez poleceń do HA', async () => {
  const c = card(); const calls = [];
  c._hass.callService = async (...a) => { calls.push(a); };
  c.setPrefs(p => { p.entities['light.kuchnia'] = {readonly:true}; });
  assert.doesNotMatch(c.entityTile(c.row('light.kuchnia')), /data-act="toggle"/);
  assert.match(c.entityTile(c.row('light.salon')), /data-act="toggle"/);
  assert.equal(await c.call('light.kuchnia', 'light', 'toggle', {entity_id:'light.kuchnia'}, 'x'), false);
  assert.equal(calls.length, 0);
});

test('Ochrona: czujnik wykluczony z oceny nie psuje stanu, ale zostaje w pokoju', () => {
  const c = card();
  assert.ok(c.securityRows(c.getModel().rows).some(r => r.id === 'binary_sensor.okno_garaz'));
  c.setPrefs(p => { p.entities['binary_sensor.okno_garaz'] = {nosec:true}; });
  c.invalidate();
  assert.ok(!c.securityRows(c.getModel().rows).some(r => r.id === 'binary_sensor.okno_garaz'));
  assert.ok(c.row('binary_sensor.okno_garaz'), 'nadal widoczny w Aurze');
  assert.equal(c.prefs().entities['binary_sensor.okno_garaz'].nosec, true);
});

test('ikona szybkiej akcji do wyboru; „Automatycznie” wraca do ikony z nazwy', () => {
  const c = card();
  multiPick(c, 'quick', ['switch.choinka']);
  c.picking = {kind:'ui', id:'icon:switch.choinka'}; c.choosePicked('tree');
  assert.equal(c.prefs().ui.quick_icons['switch.choinka'], 'tree');
  assert.match(c.presets(c.getModel().rows), /M[^"]*"/);
  c.picking = {kind:'ui', id:'icon:switch.choinka'}; c.choosePicked('');
  assert.equal(c.prefs().ui.quick_icons, undefined);
});

test('kalendarz: wydarzenia ze słowami z Ustawień są ukryte (bez polskich znaków i wielkości liter)', () => {
  const c = card();
  const k = c.dayKey(Date.now() + 864e5);
  c.calIds = () => [{entity:'calendar.rodzina'}];
  c.loadCalendar = async () => {};
  c.calFor = `calendar.rodzina|${c.calDays()}`;
  c.calEvents = [{summary:'Urodziny Ani', start:{date:k}, end:{date:k}}, {summary:'Dentysta', start:{date:k}, end:{date:k}}];
  assert.equal(c.calEventsSorted().length, 2);
  c.setPrefs(p => { p.ui.cal_hide = 'URODZINY, spotkanie'; });
  assert.deepEqual(c.calEventsSorted().map(e => e.summary), ['Dentysta']);
});

test('#448: Settings hide and show the Rooms section on Home, the same choice as Hide in Customise', () => {
  const c = card(), html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  const settings = () => { const m = c.getModel(); c.renderSettingsBlocks(m.rooms, m.rows); return Object.values(html).join(''); };
  const pressed = v => settings().match(new RegExp(`data-act="home-rooms" data-val="${v}" aria-pressed="(true|false)"`))?.[1];
  const press = val => {
    const b = {dataset:{act:'home-rooms', val}, closest:() => null}; b.closest = () => b;
    c.click({target:{closest:sel => sel === 'button' ? b : null}, composedPath:() => [b], preventDefault(){}, stopPropagation(){}});
  };
  const shown = () => { const m = c.getModel(); return c.homeRoomsBlock(m.rooms, m.rooms).html !== ''; };
  multiPick(c, 'home_rooms', ['sypialnia', 'salon']);
  assert.deepEqual([pressed(true), pressed(false), shown()], ['true', 'false', true]);
  press('false');
  assert.deepEqual([pressed(true), pressed(false), shown()], ['false', 'true', false]);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.hide), ['home:rooms']);
  assert.doesNotMatch(settings(), /data-pick="ui" data-id="home_rooms"/, 'no room picker while the section is hidden');
  press('false');
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.hide), ['home:rooms'], 'a second tap changes nothing');
  press('true');
  assert.equal(shown(), true);
  assert.deepEqual(plain(c.prefs().ui.home_rooms), ['sypialnia', 'salon'], 'the chosen rooms stay');
  c.editTabTile('home', 'hide', 'home:rooms');
  assert.equal(pressed(false), 'true', 'Hide in Customise shows in Settings');
});
