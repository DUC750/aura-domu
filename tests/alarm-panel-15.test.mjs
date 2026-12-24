// #15 pkt 3: centrala alarmowa na Ochronie: tryby z supported_features, kod w okienku (nigdy nie zapisywany), kilka central, potwierdzenie rozbrojenia
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tick = () => new Promise(r => setTimeout(r, 0));

const setup = (panels, sec = {}) => {
  const hass = makeHass({entities:panels.map(p => ({domain:'alarm_control_panel', ...p}))});
  const calls = [];
  hass.callService = async (domain, service, data) => {
    calls.push({domain, service, data:{...data}});
    if (data.code !== undefined && data.code !== '1234') throw new Error('Invalid code');
  };
  const c = cardWith(hass, {security_page:{alarm:panels.map(p => p.id), ...sec}});
  c.queue = () => {};
  c.toasts = [];
  c.toast = t => c.toasts.push(t);
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  // okienko kodu: prosta atrapa <dialog>
  const dlg = {open:false, showModal(){ this.open = true; }, close(){ this.open = false; c.padCode = ''; c.editing = null; }};
  const $ = c.$?.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dlg : sel === '.pin-text' ? c.pinField || null : $ ? $(sel) : null;
  const render = () => { c.ui.page = 'security'; c.renderSecurity(); return (html['#security-body'] || '') + (html['#security-rest'] || ''); };
  return {c, hass, calls, html, dlg, render};
};
const panelOf = (all, id) => all.match(new RegExp(`<article class="alarm-panel" data-entity="${id.replace('.', '\\.')}"[\\s\\S]*?</article>`))?.[0] || '';
const buttons = tile => [...tile.matchAll(/data-mode="([a-z_]+)"/g)].map(m => m[1]);

const home = {id:'alarm_control_panel.dom', name:'Alarm dom', state:'disarmed', attrs:{code_format:'number', code_arm_required:false, supported_features:1 | 2 | 4}};

test('#15: sekcja „Centrala alarmowa” pokazuje tryby z supported_features i stan', () => {
  const {render} = setup([home]);
  const all = render();
  assert.match(all, /data-sec="alarm"/);
  const tile = panelOf(all, 'alarm_control_panel.dom');
  assert.ok(tile, 'brak kafelka centrali');
  assert.deepEqual(buttons(tile), ['alarm_disarm', 'alarm_arm_home', 'alarm_arm_away', 'alarm_arm_night']);
  // obecny stan: przycisk wciśnięty i nieaktywny
  assert.match(tile, /data-mode="alarm_disarm" aria-pressed="true" disabled/);
  assert.match(tile, /Rozbrojony/);
  // centrala z kodem: informacja, że kod nie jest zapisywany
  assert.match(tile, /Aura go nie zapisuje/);
});

test('#15: uzbrajanie bez wymaganego kodu idzie od razu, rozbrojenie otwiera klawiaturę i wysyła kod tylko raz', async () => {
  const {c, hass, calls, dlg} = setup([home]);
  await c.alarmMode('alarm_control_panel.dom', 'alarm_arm_away');
  assert.deepEqual(calls.at(-1), {domain:'alarm_control_panel', service:'alarm_arm_away', data:{entity_id:'alarm_control_panel.dom'}});
  hass.states['alarm_control_panel.dom'].state = 'armed_away';
  await c.alarmMode('alarm_control_panel.dom', 'alarm_disarm');
  assert.equal(calls.length, 1, 'rozbrojenie z kodem nie może iść bez kodu');
  assert.equal(c.editing?.type, 'alarmpad');
  assert.ok(dlg.open);
  for (const d of '1234') c.alarmPadAction('ed-pin', d);
  const dialog = c.alarmPadDialog();
  // na ekranie tylko kropki, nigdy cyfry kodu
  assert.match(dialog, /●●●●/);
  assert.doesNotMatch(dialog, /1234/);
  c.alarmPadAction('ed-pin-ok');
  await tick(); await tick();
  assert.deepEqual(calls.at(-1), {domain:'alarm_control_panel', service:'alarm_disarm', data:{entity_id:'alarm_control_panel.dom', code:'1234'}});
  assert.equal(c.padCode, '');
  assert.equal(dlg.open, false, 'po przyjęciu kodu okienko się zamyka');
});

test('#15: zły kod: komunikat, okienko zostaje, kod wyczyszczony; kod nie trafia do localStorage ani ustawień', async () => {
  const {c, calls, dlg} = setup([{...home, state:'armed_home'}]);
  await c.alarmMode('alarm_control_panel.dom', 'alarm_disarm');
  for (const d of '9999') c.alarmPadAction('ed-pin', d);
  c.alarmPadAction('ed-pin-del');
  c.alarmPadAction('ed-pin', '8');
  c.alarmPadAction('ed-pin-ok');
  await tick(); await tick();
  assert.equal(calls.at(-1).data.code, '9998');
  assert.ok(dlg.open);
  assert.equal(c.padCode, '');
  assert.ok(c.toasts.some(t => /Sprawdź kod/.test(t)));
  const stored = Object.keys(globalThis.localStorage || {}).map(k => String(globalThis.localStorage.getItem?.(k) ?? '')).join('|');
  assert.doesNotMatch(stored + JSON.stringify(c.prefs()), /9998|9999/);
  // pusty kod nic nie wysyła
  const n = calls.length;
  c.alarmPadAction('ed-pin-ok');
  await tick();
  assert.equal(calls.length, n);
  // zamknięcie okienka czyści kod
  c.alarmPadAction('ed-pin', '5');
  dlg.close();
  assert.equal(c.padCode, '');
});

test('#15: bez kodu rozbrojenie wymaga drugiego stuknięcia', async () => {
  const {c, calls, render} = setup([{id:'alarm_control_panel.garaz', name:'Garaż', state:'armed_away', attrs:{supported_features:2}}]);
  await c.alarmMode('alarm_control_panel.garaz', 'alarm_disarm');
  assert.equal(calls.length, 0);
  assert.match(panelOf(render(), 'alarm_control_panel.garaz'), /preset arm[^>]*data-mode="alarm_disarm"[\s\S]*?Stuknij ponownie/);
  await c.alarmMode('alarm_control_panel.garaz', 'alarm_disarm');
  assert.deepEqual(calls.at(-1), {domain:'alarm_control_panel', service:'alarm_disarm', data:{entity_id:'alarm_control_panel.garaz'}});
  clearTimeout(c.lockArmTimer);
});

test('#15: uzbrajanie z code_arm_required też pyta o kod; tryb tekstowy ma pole hasła', async () => {
  const {c, calls} = setup([{id:'alarm_control_panel.biuro', name:'Biuro', state:'disarmed', attrs:{code_format:'text', supported_features:2 | 32}}]);
  await c.alarmMode('alarm_control_panel.biuro', 'alarm_arm_vacation');
  assert.equal(calls.length, 0);
  const dialog = c.alarmPadDialog();
  assert.match(dialog, /type="password"/);
  assert.match(dialog, /Uzbrój: Urlop/);
  c.pinField = {value:'abc1234'};
  await c.alarmSend();
  assert.deepEqual(calls.at(-1).data, {entity_id:'alarm_control_panel.biuro', code:'abc1234'});
  assert.equal(c.pinField.value, '', 'pole hasła wyczyszczone');
});

test('#15: kilka central to kilka kafelków; tryb „Dostosuj” nie wysyła poleceń; nieznany tryb odrzucony', async () => {
  const {c, calls, render} = setup([home, {id:'alarm_control_panel.garaz', name:'Garaż', state:'triggered', attrs:{supported_features:2}}]);
  const all = render();
  assert.ok(panelOf(all, 'alarm_control_panel.dom'));
  const garage = panelOf(all, 'alarm_control_panel.garaz');
  assert.match(garage, /data-bad="true"/);
  assert.deepEqual(buttons(garage), ['alarm_disarm', 'alarm_arm_away']);
  await c.alarmMode('alarm_control_panel.garaz', 'alarm_arm_night');
  assert.equal(calls.length, 0);
  c.secEdit = true;
  await c.alarmMode('alarm_control_panel.dom', 'alarm_arm_home');
  assert.equal(calls.length, 0);
});

test('#15: brak centrali = brak sekcji; sekcja jest w „Dostosuj” (ukryj, strzałki) i domyślnie na górze', () => {
  const none = setup([], {windows:['binary_sensor.x']});
  assert.doesNotMatch(none.render(), /data-sec="alarm"/);
  const {c, render} = setup([home]);
  assert.equal(c.secSections()[0].key, 'alarm');
  c.secEdit = true;
  const all = render();
  assert.match(all, /data-act="sec-toggle" data-val="alarm"/);
  // the only section has nothing to swap places with
  assert.doesNotMatch(all, /data-act="section-down"/);
  c.editSec('sec-toggle', 'alarm');
  c.secEdit = false;
  assert.doesNotMatch(render(), /data-sec="alarm"/);
});
