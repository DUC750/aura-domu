// alarm (np. Somfy) widoczny w zakładce Ochrona także przy niepełnych danych; kafelek Ochrona na Domu pokazuje stan jak zakładka
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (extra = [], cfg = {}) => {
  const c = cardWith(makeHass({entities:[
    {id:'alarm_control_panel.somfy', name:'Somfy', state:'disarmed'},
    {id:'binary_sensor.hall_motion', name:'Hall motion', state:'off', attrs:{device_class:'motion'}},
    {id:'binary_sensor.ding', name:'Ding', state:'unavailable', attrs:{device_class:'occupancy'}},
    {id:'camera.garden', name:'Garden', state:'idle'},
    ...extra]}), {security_page:{alarm:'alarm_control_panel.somfy', motion:['binary_sensor.hall_motion','binary_sensor.ding'], cameras:[{entity:'camera.garden'}], ...cfg}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  return {c, html};
};
const tile = c => { const h = c.overview(c.getModel().rows, c.getModel().rooms); return h.slice(h.indexOf('data-card="security"')).split('</article>')[0]; };

test('Security tab: alarm state stays visible as a chip when data is incomplete', () => {
  const {c, html} = setup();
  c.renderSecurity();
  assert.match(html['#security-body'], /sec-big">Niepełne dane/);
  assert.match(html['#security-body'], /state-chip">.*Alarm: Rozbrojony/s);
});

test('Security tab: no extra chip when the big text already is the alarm state', () => {
  const {c, html} = setup();
  c._hass.states['binary_sensor.ding'] = {...c._hass.states['binary_sensor.ding'], state:'off'};
  c.renderSecurity();
  assert.match(html['#security-body'], /sec-big">Rozbrojony/);
  assert.doesNotMatch(html['#security-body'], /Alarm: Rozbrojony/);
});

test('Home tile: calm state and cameras · sensors instead of the title twice', () => {
  const {c} = setup([], {alarm:undefined});
  c._hass.states['binary_sensor.ding'] = {...c._hass.states['binary_sensor.ding'], state:'off'};
  const t = tile(c);
  assert.doesNotMatch(t, /class="value">Ochrona/);
  assert.match(t, /class="value">Spokój/);
  assert.match(t, /1 kamera · 2 czujniki/);
});

test('closed door contacts are labelled as doors on Home and Security', () => {
  const id = 'binary_sensor.front';
  const {c,html} = setup([{id,name:'Front door',state:'off',attrs:{device_class:'door'}}],{windows:[id],motion:[]});
  c.renderSecurity();
  assert.match(html['#security-body'], /data-val="windows">.*Czujniki drzwi · Zamknięte/);
  assert.match(tile(c), /Czujniki drzwi · Zamknięte/);
});

test('a closed garage cover cannot hide an open door or represent the alarm as locked', () => {
  const door = 'binary_sensor.front', garage = 'cover.garage';
  const {c,html} = setup([
    {id:door,name:'Front door',state:'on',attrs:{device_class:'door'}},
    {id:garage,name:'Garage',state:'closed',attrs:{device_class:'garage'}}
  ],{windows:[door],locks:[garage],motion:[]});
  c.renderSecurity();
  assert.match(tile(c), /class="value">Otwarte<.*Front door.*Alarm: Rozbrojony/s);
  assert.match(html['#security-body'], /sec-big">Otwarte/);
  assert.match(html['#security-body'], /data-val="locks">.*Zamknięte/);
  c._hass.states[door] = {...c._hass.states[door],state:'off'};
  c.invalidate();
  c.renderSecurity();
  assert.match(tile(c), /class="value">Rozbrojony/);
  assert.match(html['#security-body'], /sec-big">Rozbrojony/);
});

test('mixed contacts retain their label when open and generic contacts are not called windows', () => {
  const door = 'binary_sensor.door', window = 'binary_sensor.window', generic = 'binary_sensor.contact';
  const entities = [
    {id:door,state:'on',attrs:{device_class:'door'}},
    {id:window,state:'off',attrs:{device_class:'window'}},
    {id:generic,state:'off',attrs:{device_class:'opening'}}
  ];
  const {c,html} = setup(entities,{windows:[door,window],motion:[]});
  c.renderSecurity();
  assert.match(tile(c),/Drzwi i okna · Otwarte/);
  assert.match(html['#security-body'],/data-val="windows">.*Drzwi i okna · Otwarte: 1\/2/);

  const other = setup(entities,{windows:[generic],motion:[]});
  other.c.renderSecurity();
  assert.match(tile(other.c),/Czujniki · Zamknięte/);
  assert.match(other.html['#security-body'],/data-val="windows">.*Czujniki · Zamknięte/);
});

test('missing door readings never present the contact group as closed', () => {
  for (const state of ['unknown','unavailable']) {
    const door = 'binary_sensor.front';
    const {c,html} = setup([{id:door,state,attrs:{device_class:'door'}}],{windows:[door],motion:[]});
    c.renderSecurity();
    assert.match(tile(c),/class="value">Niepełne dane<.*Czujniki drzwi · Brak odczytu/s);
    assert.match(html['#security-body'],/data-val="windows">.*Czujniki drzwi · Brak odczytu/);
    assert.doesNotMatch(html['#security-body'],/Czujniki drzwi · Zamknięte/);
  }
});

test('garage cover and garage contact report openings while only real locks confirm locking', () => {
  const garage = 'cover.garage', contact = 'binary_sensor.garage', lock = 'lock.front';
  const entities = [
    {id:garage,state:'closed',attrs:{device_class:'garage'}},
    {id:contact,state:'off',attrs:{device_class:'garage_door'}},
    {id:lock,state:'locked'}
  ];
  const status = (config, expected) => {
    const {c,html} = setup(entities,{motion:[],alarm:undefined,...config});
    c.renderSecurity();
    assert.match(tile(c),new RegExp('class="value">'+expected+'<'));
    assert.match(html['#security-body'],new RegExp('sec-big">'+expected+'<'));
  };
  status({locks:[lock]},'Zaryglowane');
  status({locks:[lock,garage]},'Zamknięte');
  entities[0].state = 'opening';
  status({windows:[garage,contact],locks:[lock]},'Otwarte');
  status({locks:[garage,lock]},'Otwarte');
  entities[2].state = 'unlocked';
  const mixed = setup(entities,{locks:[garage,lock],motion:[],alarm:undefined});
  mixed.c.renderSecurity();
  assert.match(mixed.html['#security-body'],/data-val="locks">.*Otwarte: 1 · Odryglowane: 1/);
  const mixedTile = tile(mixed.c);
  assert.match(mixedTile,/Otwarte: cover\.garage/);
  assert.match(mixedTile,/Odryglowane: lock\.front/);
  entities[2].state = 'open';
  status({locks:[lock]},'Otwarte');
  entities[2].state = 'jammed';
  status({locks:[lock]},'Niepełne dane');
});

test('both views warn if a configured alarm panel is missing and still show the other panel', () => {
  const panel = 'alarm_control_panel.house';
  for (const state of ['armed_away','pending','triggered']) {
    const expected = {armed_away:'Poza domem',pending:'Oczekuje',triggered:'Alarm!'}[state];
    const {c,html} = setup([{id:panel,state}],{alarm:[panel,'alarm_control_panel.absent'],motion:[]});
    c.renderSecurity();
    assert.match(tile(c),new RegExp(expected));
    assert.match(html['#security-body'],new RegExp(expected));
    if (state !== 'triggered') {
      assert.match(tile(c),/class="value">Niepełne dane/);
      assert.match(html['#security-body'],/sec-big">Niepełne dane/);
    }
    c.secHero = () => 'hidden';
    c.renderSecurity();
    assert.match(html['#security-body'],new RegExp(expected));
  }
});
