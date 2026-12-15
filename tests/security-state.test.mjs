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
