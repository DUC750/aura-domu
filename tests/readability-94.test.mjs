// #94 pkt 5, 7, 8, 9, 10: ukrywanie nazwy obszaru pod dodanymi kafelkami, czas ostatniego ruchu i kontaktu w Ochronie,
// godzina startu alarmu i przycisk „Wycisz syrenę” przy dymie/zalaniu oraz komunikat „milczący czujnik” na Domu
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const agoHours = h => new Date(Date.now() - h * 36e5).toISOString();
const tap = (c, act, data = {}) => {
  const btn = {dataset:{act, ...data}, closest:() => null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
};

test('#94 pkt 5: przełącznik ukrywania nazw obszarów pod dodanymi kafelkami w Dostosuj', () => {
  const hass = makeHass({
    areas:[{id:'tech', name:'Technika'}],
    entities:[{id:'sensor.cop', name:'COP pompy', state:'4.2', area:'tech'}],
  });
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.editTabTile('energy', 'add', 'sensor.cop');
  let block = c.tabExtraBlock('energy', true);
  assert.match(block, /<small>Technika<\/small>/);
  assert.match(c.tabEditTools('energy', []), /data-act="tab-area"[^>]*>.*Ukryj nazwy obszarów/);

  tap(c, 'tab-area', {val:'energy'});
  assert.equal(c.tabCustom('energy').noarea, true);
  block = c.tabExtraBlock('energy', false);
  assert.doesNotMatch(block, /<small>Technika<\/small>/);
  assert.match(c.tabEditTools('energy', []), /data-act="tab-area"[^>]*>.*Pokaż nazwy obszarów/);

  tap(c, 'tab-area', {val:'energy'});
  assert.equal(c.tabCustom('energy').noarea, false);
  assert.match(c.tabExtraBlock('energy', false), /<small>Technika<\/small>/);
});

test('#94 pkt 7 i 9: Ochrona pokazuje czas ostatniego ruchu i czas ostatniego kontaktu czujników bateryjnych', async () => {
  const hass = makeHass({
    areas:[{id:'hall', name:'Hol'}, {id:'bath', name:'Łazienka'}],
    devices:[{id:'d_smoke', area:'bath', name:'Shelly Smoke'}],
    entities:[
      {id:'binary_sensor.hall_motion', name:'Ruch hol', state:'off', attrs:{device_class:'motion'}, area:'hall'},
      {id:'binary_sensor.bath_smoke', name:'Dym łazienka', state:'off', attrs:{device_class:'smoke'}, device:'d_smoke', area:'bath'},
      {id:'sensor.bath_smoke_battery', name:'Bateria dymu', state:'12', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'d_smoke', area:'bath'},
    ],
  });
  const motionAt = agoHours(2), contactAt = agoHours(1);
  hass.states['binary_sensor.hall_motion'].last_changed = motionAt;
  hass.states['binary_sensor.bath_smoke'].last_changed = agoHours(72);
  hass.states['binary_sensor.bath_smoke'].last_reported = contactAt;
  hass.states['sensor.bath_smoke_battery'].last_reported = contactAt;

  const c = cardWith(hass, {security_page:{motion:['binary_sensor.hall_motion'], co:['binary_sensor.bath_smoke'], batteries:['sensor.bath_smoke_battery']}});
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.queue = () => {};
  c.renderSecurity();
  // historia bez tego czujnika: zostaje last_changed
  await new Promise(r => setTimeout(r, 0));
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.match(all, /Ostatni ruch /);
  assert.match(all, /Brak wykrycia · Kontakt /);
  assert.match(all, /12% · Kontakt /);
});

test('#94 pkt 8: aktywny alarm dymu/zalania pokazuje godzinę startu i przycisk Wycisz syrenę', () => {
  const calls = [];
  const hass = makeHass({
    areas:[{id:'kitchen', name:'Kuchnia'}],
    devices:[{id:'d_smoke', area:'kitchen', name:'Shelly Plus Smoke'}],
    entities:[
      {id:'binary_sensor.kitchen_smoke', name:'Dym kuchnia', state:'on', attrs:{device_class:'smoke'}, device:'d_smoke', area:'kitchen'},
      {id:'button.kitchen_smoke_mute_alarm', name:'Mute alarm', state:'unknown', device:'d_smoke', area:'kitchen'},
    ],
  });
  hass.states['binary_sensor.kitchen_smoke'].last_changed = agoHours(0.1);
  hass.states['button.kitchen_smoke_mute_alarm'].state = '2026-12-01T10:00:00Z';
  hass.callService = async (domain, service, data) => { calls.push({domain, service, data}); };

  const c = cardWith(hass, {security_page:{co:['binary_sensor.kitchen_smoke']}});
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.queue = () => {};
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.match(all, /Wykryto · od /);
  assert.match(all, /data-act="mute-alarm" data-id="button\.kitchen_smoke_mute_alarm"[^>]*>.*Wycisz syrenę/);

  tap(c, 'mute-alarm', {id:'button.kitchen_smoke_mute_alarm'});
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{domain:'button', service:'press', data:{entity_id:'button.kitchen_smoke_mute_alarm'}}]);

  // w spoczynku (state: off) przycisk wyciszania nie pojawia się
  hass.states['binary_sensor.kitchen_smoke'] = {...hass.states['binary_sensor.kitchen_smoke'], state:'off'};
  c.invalidate();
  c.renderSecurity();
  assert.doesNotMatch(Object.values(html).join(''), /data-act="mute-alarm"/);
});

test('#94 pkt 10: komunikat „milczący czujnik” na Domu, próg 12/24/48 h i świeży raport rodzeństwa urządzenia', () => {
  const hass = makeHass({
    areas:[{id:'bath', name:'Łazienka'}, {id:'kitchen', name:'Kuchnia'}],
    devices:[{id:'d_flood', area:'bath', name:'Zalanie łazienka'}, {id:'d_alive', area:'kitchen', name:'Zalanie kuchnia'}],
    entities:[
      {id:'sensor.flood_battery', name:'Zalanie łazienka bateria', state:'85', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'d_flood', area:'bath'},
      {id:'binary_sensor.flood_leak', name:'Zalanie łazienka', state:'off', attrs:{device_class:'moisture'}, device:'d_flood', area:'bath'},
      {id:'sensor.alive_battery', name:'Zalanie kuchnia bateria', state:'90', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'d_alive', area:'kitchen'},
      {id:'sensor.alive_temp', name:'Zalanie kuchnia temp', state:'21', attrs:{device_class:'temperature', unit_of_measurement:'°C'}, device:'d_alive', area:'kitchen'},
    ],
  });
  // d_flood milczy od 30 godz., a d_alive miał raport baterii 30 godz. temu, ale temperaturę 1 godz. temu -> nie milczy
  hass.states['sensor.flood_battery'].last_reported = agoHours(30);
  hass.states['binary_sensor.flood_leak'].last_reported = agoHours(30);
  hass.states['sensor.alive_battery'].last_reported = agoHours(30);
  hass.states['sensor.alive_temp'].last_reported = agoHours(1);

  const c = cardWith(hass, {});
  c.queue = () => {};
  // domyślnie wyłączone
  assert.equal(c.noticeOn('silent'), false);
  assert.equal(c.noticeList(c.getModel().rows).some(n => n.kind === 'silent'), false);

  // włączenie w Ustawieniach (domyślny próg 24 h)
  tap(c, 'notice-src', {val:'silent'});
  assert.equal(c.noticeOn('silent'), true);
  let notes = c.noticeList(c.getModel().rows).filter(n => n.kind === 'silent');
  assert.equal(notes.length, 1);
  assert.match(notes[0].title, /1 milczący czujnik · ponad 24 godz\./);
  assert.match(notes[0].text, /Zalanie łazienka/);
  assert.doesNotMatch(notes[0].text, /kuchnia/i);

  // zmiana progu na 48 h ukrywa czujnik milczący 30 h
  tap(c, 'silent-hrs', {val:'48'});
  assert.equal(c.silentHours(), 48);
  assert.equal(c.noticeList(c.getModel().rows).filter(n => n.kind === 'silent').length, 0);

  // zmiana progu na 12 h z powrotem go pokazuje
  tap(c, 'silent-hrs', {val:'12'});
  assert.equal(c.silentHours(), 12);
  notes = c.noticeList(c.getModel().rows).filter(n => n.kind === 'silent');
  assert.equal(notes.length, 1);
  assert.match(notes[0].title, /ponad 12 godz\./);
});

test('#489: a robot in its dock is not a silent sensor, and any silent battery can be muted from the notice', () => {
  const hass = makeHass({
    areas:[{id:'kitchen', name:'Kuchnia'}],
    devices:[{id:'d_robot', area:'kitchen', name:'Roy'}, {id:'d_leak', area:'kitchen', name:'Zalanie'}],
    entities:[
      {id:'vacuum.roy', name:'Roy', state:'docked', attrs:{}, device:'d_robot', area:'kitchen'},
      {id:'sensor.roy_battery', name:'Roy bateria', state:'100', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'d_robot', area:'kitchen'},
      {id:'sensor.leak_battery', name:'Zalanie bateria', state:'90', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'d_leak', area:'kitchen'},
    ],
  });
  for (const id of ['vacuum.roy','sensor.roy_battery','sensor.leak_battery']) hass.states[id].last_reported = agoHours(30);
  const c = cardWith(hass, {});
  c.queue = () => {};
  tap(c, 'notice-src', {val:'silent'});
  const ids = () => c.silentSensors(c.getModel().rows).map(x => x.row.id);
  assert.deepEqual([...ids()], ['sensor.leak_battery']);

  // the notice opens the battery list, where the silent sensor has its Mute button although it is not low
  const note = c.noticeList(c.getModel().rows).find(n => n.kind === 'silent');
  assert.equal(note.act, 'battery-list');
  const dialog = () => { let html = ''; const set = c.setHTML; c.setHTML = (_, h) => { html = h; }; c.editing = {type:'batteries'}; c.$ = () => ({open:true,querySelector:() => null}); c.renderEditor(); c.setHTML = set; return html; };
  assert.match(dialog(), /data-act="ed-batmute" data-val="sensor\.leak_battery" aria-pressed="false"/);
  assert.doesNotMatch(dialog(), /data-val="sensor\.roy_battery"/);
  c.editEntity('sensor.leak_battery', o => { o.batmute = true; });
  assert.deepEqual([...ids()], []);
  assert.match(dialog(), /data-val="sensor\.leak_battery" aria-pressed="true"/);

  // a robot that got stuck away from its dock is still reported
  hass.states['vacuum.roy'].state = 'error'; c.model = null;
  c.editEntity('sensor.leak_battery', o => { delete o.batmute; });
  const stuck = cardWith(hass, {}); stuck.queue = () => {}; tap(stuck, 'notice-src', {val:'silent'});
  assert.ok(stuck.silentSensors(stuck.getModel().rows).some(x => x.row.id === 'sensor.roy_battery'));
});
