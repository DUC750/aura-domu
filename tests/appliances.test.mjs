import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const HC = ['inactive','ready','delayedstart','run','pause','actionrequired','finished','error','aborting'];
// Home Connect w HA po niemiecku: identyfikatory encji z przetłumaczonych nazw, klucze tłumaczeń w rejestrze
const kitchen = (deviceName = 'Geschirrspüler', model = 'SN63EX14CE') => makeHass({
  language:'de',
  areas:[{id:'kuche', name:'Küche'}],
  devices:[{id:'dw', area:'kuche', name:deviceName, manufacturer:'Siemens', model},
    {id:'cm', area:'kuche', name:'Kaffeevollautomat', manufacturer:'Siemens', model:'TI9575X1DE'},
    {id:'ov', area:'kuche', name:'Backofen', manufacturer:'Siemens', model:'HB678GBS6'}],
  entities:[
    {id:'sensor.geschirrspuler_betriebszustand', device:'dw', platform:'home_connect', tkey:'operation_state', state:'run', attrs:{device_class:'enum', options:HC}},
    {id:'sensor.geschirrspuler_programmende', device:'dw', platform:'home_connect', tkey:'program_finish_time', state:'2099-01-01T12:30:00+00:00', attrs:{device_class:'timestamp'}},
    {id:'sensor.geschirrspuler_programmfortschritt', device:'dw', platform:'home_connect', tkey:'program_progress', state:'40', attrs:{unit_of_measurement:'%'}},
    {id:'binary_sensor.geschirrspuler_tur', device:'dw', platform:'home_connect', tkey:'door', state:'off', attrs:{device_class:'door'}},
    {id:'select.geschirrspuler_ausgewahltes_programm', device:'dw', platform:'home_connect', tkey:'selected_program', state:'dishcare_dishwasher_program_eco_50', attrs:{options:['dishcare_dishwasher_program_auto_2','dishcare_dishwasher_program_eco_50','dishcare_dishwasher_program_quick_45']}},
    {id:'select.geschirrspuler_aktives_programm', device:'dw', platform:'home_connect', tkey:'active_program', state:'unknown', attrs:{options:['dishcare_dishwasher_program_auto_2','dishcare_dishwasher_program_eco_50','dishcare_dishwasher_program_quick_45']}},
    {id:'button.geschirrspuler_programm_stoppen', device:'dw', platform:'home_connect', tkey:'stop_program', state:'unknown'},
    {id:'binary_sensor.geschirrspuler_fernstart', device:'dw', platform:'home_connect', tkey:'remote_start', state:'off'},
    {id:'switch.geschirrspuler_einschalter', device:'dw', platform:'home_connect', tkey:'power', state:'on'},
    {id:'sensor.kaffeevollautomat_betriebszustand', device:'cm', platform:'home_connect', tkey:'operation_state', state:'ready', attrs:{device_class:'enum', options:HC}},
    {id:'sensor.backofen_betriebszustand', device:'ov', platform:'home_connect', tkey:'operation_state', state:'run', attrs:{device_class:'enum', options:HC}},
    {id:'sensor.backofen_aktuelle_temperatur', device:'ov', platform:'home_connect', state:'180', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
  ],
});
const devices = card => plain(card.getModel().roomsCfg.find(r=>r.id === 'kuche')?.devices || []);

test('Home Connect po niemiecku: zmywarka, ekspres i piekarnik w kuchni ze stanem, końcem i postępem', () => {
  const list = devices(cardWith(kitchen()));
  const dw = list.find(d=>d.type === 'dishwasher');
  assert.deepEqual(dw, {type:'dishwasher', name:'Geschirrspüler', status:'sensor.geschirrspuler_betriebszustand',
    end_time:'sensor.geschirrspuler_programmende', progress:'sensor.geschirrspuler_programmfortschritt', door:'binary_sensor.geschirrspuler_tur',
    program:'select.geschirrspuler_ausgewahltes_programm', start:'select.geschirrspuler_aktives_programm', remote_start:'binary_sensor.geschirrspuler_fernstart',
    stop:'button.geschirrspuler_programm_stoppen'});
  assert.equal(list.find(d=>d.type === 'coffee')?.status, 'sensor.kaffeevollautomat_betriebszustand');
  assert.equal(list.find(d=>d.type === 'oven')?.temperature, 'sensor.backofen_aktuelle_temperatur');
});

test('Home Connect: bez nazwy rodzaj z kodu modelu Bosch/Siemens', () => {
  const list = devices(cardWith(kitchen('Siemens iQ500', 'SN63EX14CE')));
  assert.ok(list.some(d=>d.type === 'dishwasher' && d.name === 'Siemens iQ500'));
  const none = devices(cardWith(makeHass({areas:[{id:'kuche', name:'Küche'}], devices:[{id:'x', area:'kuche', name:'Siemens iQ500', model:'SN63EX14CE'}],
    entities:[{id:'sensor.x_status', device:'x', platform:'demo', state:'run'}]})));
  assert.equal(none.length, 0);
});

test('karta AGD: stan po niemiecku z HA, aktywna w trakcie programu, wiersze Koniec i Postęp', () => {
  const hass = kitchen();
  hass.formatEntityState = st => ({run:'Läuft', ready:'Bereit'})[st.state] || st.state;
  const c = cardWith(hass);
  const dw = c.getModel().roomsCfg.find(r=>r.id === 'kuche').devices.find(d=>d.type === 'dishwasher');
  const html = c.deviceCard(dw);
  assert.match(html, /class="tile active"/);
  assert.match(html, /big-value">Läuft</);
  assert.match(html, /Endet/);
  assert.match(html, /Fortschritt.*40 %/s);
  const cm = c.getModel().roomsCfg.find(r=>r.id === 'kuche').devices.find(d=>d.type === 'coffee');
  assert.doesNotMatch(c.deviceCard(cm), /class="tile active"/);
});

test('koniec programu AGD daje zdarzenie po niemiecku (Home Connect: „finished”)', () => {
  const hass = kitchen();
  const c = cardWith(hass);
  c.queue = () => {};
  const before = {...hass.states};
  const after = {...hass.states, 'sensor.geschirrspuler_betriebszustand':{...hass.states['sensor.geschirrspuler_betriebszustand'], state:'finished', last_changed:new Date().toISOString()}};
  const shown = [];
  c.showEvent = e => shown.push(e);
  c.observeEvents(before, after);
  const titles = [...(c.events || []), ...shown].map(e=>e.title);
  assert.ok(titles.includes('Spülgang beendet'), JSON.stringify(titles));
});

test('zmywarka w spoczynku: bez niedostępnych wierszy, wybór programu, start dopiero po włączeniu zdalnego startu', () => {
  const hass = kitchen();
  hass.states['sensor.geschirrspuler_betriebszustand'].state = 'ready';
  hass.states['sensor.geschirrspuler_programmende'].state = 'unavailable';
  hass.states['sensor.geschirrspuler_programmfortschritt'].state = 'unavailable';
  hass.formatEntityState = (st, v) => ({dishcare_dishwasher_program_eco_50:'Eco 50°', dishcare_dishwasher_program_auto_2:'Auto 45-65°', dishcare_dishwasher_program_quick_45:'Speed 45°', ready:'Bereit'})[v ?? st.state] || (v ?? st.state);
  let c = cardWith(hass), dw = () => c.getModel().roomsCfg.find(r=>r.id === 'kuche').devices.find(d=>d.type === 'dishwasher');
  let html = c.deviceCard(dw());
  assert.doesNotMatch(html, /Endet|Fortschritt|Nicht verfügbar/);
  assert.match(html, /Tür<\/span><b>Geschlossen/);
  assert.match(html, /data-pick="program" data-id="select\.geschirrspuler_ausgewahltes_programm".*<span>Eco 50°<\/span>/s);
  assert.deepEqual(plain(c.pickOptions('program','select.geschirrspuler_ausgewahltes_programm').options.map(o=>o[1])), ['Auto 45-65°','Eco 50°','Speed 45°']);
  const calls = []; hass.callService = async (...a) => { calls.push(a); };
  c.picking = {kind:'program', id:'select.geschirrspuler_ausgewahltes_programm'}; c.closePicker = () => {}; c.queue = () => {};
  c.choosePicked('dishcare_dishwasher_program_quick_45');
  assert.deepEqual(plain(calls[0]), ['select','select_option',{entity_id:'select.geschirrspuler_ausgewahltes_programm', option:'dishcare_dishwasher_program_quick_45'}]);
  assert.match(html, /data-act="select" data-id="select\.geschirrspuler_aktives_programm" data-option="dishcare_dishwasher_program_eco_50" data-confirm="1" disabled/);
  assert.match(html, /Fernstart am Gerät aktivieren/);
  assert.doesNotMatch(html, /programm_stoppen/);
  hass.states['binary_sensor.geschirrspuler_fernstart'].state = 'on';
  c = cardWith(hass);
  html = c.deviceCard(dw());
  assert.match(html, /data-option="dishcare_dishwasher_program_eco_50" data-confirm="1" ><svg/);
  assert.doesNotMatch(html, /Fernstart am Gerät/);
  // w trakcie: wiersze wracają, stop jest, wyboru programu nie ma
  hass.states['sensor.geschirrspuler_betriebszustand'].state = 'run';
  hass.states['sensor.geschirrspuler_programmfortschritt'].state = '40';
  c = cardWith(hass);
  html = c.deviceCard(dw());
  assert.match(html, /Fortschritt.*40 %/s);
  assert.match(html, /data-act="press" data-id="button\.geschirrspuler_programm_stoppen"/);
  assert.doesNotMatch(html, /device-program/);
});

test('inne integracje (np. SmartThings / LG): stan, koniec, pozostały czas, przycisk startu i stop z nazw', () => {
  const hass = makeHass({language:'en', areas:[{id:'laundry', name:'Laundry'}], devices:[{id:'wm', area:'laundry', name:'Washer', manufacturer:'Samsung', model:'WW90T'}],
    entities:[
      {id:'sensor.washer_machine_state', device:'wm', platform:'smartthings', tkey:'washer_machine_state', state:'stop'},
      {id:'sensor.washer_job_state', device:'wm', platform:'smartthings', tkey:'washer_job_state', state:'none'},
      {id:'sensor.washer_completion_time', device:'wm', platform:'smartthings', tkey:'completion_time', state:'2099-01-01T10:00:00+00:00', attrs:{device_class:'timestamp'}},
      {id:'sensor.washer_remaining_time', device:'wm', platform:'smartthings', state:'45', attrs:{unit_of_measurement:'min', device_class:'duration'}},
      {id:'button.washer_start', device:'wm', platform:'smartthings', state:'unknown'},
      {id:'button.washer_stop', device:'wm', platform:'smartthings', state:'unknown'},
      {id:'binary_sensor.washer_remote_control', device:'wm', platform:'smartthings', state:'on'},
    ]});
  const d = plain(cardWith(hass).getModel().roomsCfg.find(r=>r.id === 'laundry').devices[0]);
  assert.equal(d.type, 'washer');
  assert.equal(d.end_time, 'sensor.washer_completion_time');
  assert.equal(d.remaining, 'sensor.washer_remaining_time');
  assert.equal(d.start, 'button.washer_start');
  assert.equal(d.stop, 'button.washer_stop');
  assert.equal(d.remote_start, 'binary_sensor.washer_remote_control');
});

// realistyczne zestawy encji innych urządzeń i integracji (bez sprzętu do testu: sprawdzamy rozpoznanie i kartę)
const one = (dev, entities, area = 'room', language = 'de') => {
  const hass = makeHass({language, areas:[{id:area, name:'Raum'}], devices:[{area, ...dev}], entities:entities.map(e=>({device:dev.id, ...e}))});
  const c = cardWith(hass);
  return {c, hass, d:plain(c.getModel().roomsCfg.find(r=>r.id === area)?.devices?.[0] || null)};
};
const hcSet = (obj, extra = []) => [
  {id:`sensor.${obj}_betriebszustand`, platform:'home_connect', tkey:'operation_state', state:'run', attrs:{device_class:'enum', options:HC}},
  {id:`sensor.${obj}_programm_endzeit`, platform:'home_connect', tkey:'program_finish_time', state:'2099-01-01T12:00:00+00:00', attrs:{device_class:'timestamp'}},
  {id:`sensor.${obj}_programm_fortschritt`, platform:'home_connect', tkey:'program_progress', state:'10', attrs:{unit_of_measurement:'%'}},
  {id:`select.${obj}_ausgewahltes_programm`, platform:'home_connect', tkey:'selected_program', state:'x_program_a', attrs:{options:['x_program_a','x_program_b']}},
  {id:`select.${obj}_aktives_programm`, platform:'home_connect', tkey:'active_program', state:'x_program_a', attrs:{options:['x_program_a','x_program_b']}},
  {id:`button.${obj}_programm_stoppen`, platform:'home_connect', tkey:'stop_program', state:'unknown'},
  {id:`binary_sensor.${obj}_fernstart`, platform:'home_connect', tkey:'remote_start', state:'on'},
  {id:`binary_sensor.${obj}_tur`, platform:'home_connect', tkey:'door', state:'off', attrs:{device_class:'door'}},
  ...extra];

test('Home Connect: pralka, suszarka, ekspres i piekarnik mają ten sam zestaw (stan, koniec, postęp, program, start, stop, drzwi)', () => {
  for (const [name, model, type, extra] of [
    ['Waschmaschine', 'WM14N2G0', 'washer', []],
    ['Trockner', 'WT45W4A1', 'dryer', []],
    ['Kaffeevollautomat', 'TI9575X1DE', 'coffee', []],
    ['Backofen', 'HB678GBS6', 'oven', [{id:'sensor.x_aktuelle_temperatur', platform:'home_connect', state:'180', attrs:{device_class:'temperature', unit_of_measurement:'°C'}}]],
  ]) {
    const {c, d} = one({id:'x', name, manufacturer:'Siemens', model}, hcSet('x', extra));
    assert.equal(d?.type, type, name);
    for (const k of ['status','end_time','progress','program','start','stop','remote_start','door']) assert.ok(d[k], `${name}: ${k}`);
    if (type === 'oven') assert.equal(d.temperature, 'sensor.x_aktuelle_temperatur');
    const html = c.deviceCard(d);
    assert.match(html, /class="tile active"/, name);
    assert.match(html, /data-act="press" data-id="button\.x_programm_stoppen"/, name);
  }
});

test('Home Connect: typ z kodu modelu, gdy nazwa nic nie mówi (Siemens iQ700)', () => {
  for (const [model, type] of [['WM14N2G0', 'washer'], ['WT45W4A1', 'dryer'], ['TI9575X1DE', 'coffee'], ['HB678GBS6', 'oven'], ['SN63EX14CE', 'dishwasher']])
    assert.equal(one({id:'x', name:'Siemens iQ700', manufacturer:'Siemens', model}, hcSet('x')).d?.type, type, model);
});

test('Miele: pralka w użyciu, potem gotowa („on” to nie praca), start i stop jako przyciski', () => {
  const ents = state => [
    {id:'sensor.waschmaschine_status', platform:'miele', tkey:'status', state, attrs:{device_class:'enum', options:['off','on','programmed','waiting_to_start','in_use','pause','program_ended','failure']}},
    {id:'sensor.waschmaschine_restzeit', platform:'miele', tkey:'remaining_time', state:'42', attrs:{device_class:'duration', unit_of_measurement:'min'}},
    {id:'sensor.waschmaschine_programm', platform:'miele', tkey:'program_id', state:'cottons'},
    {id:'button.waschmaschine_start', platform:'miele', tkey:'start', state:'unknown'},
    {id:'button.waschmaschine_stopp', platform:'miele', tkey:'stop', state:'unknown'},
  ];
  let {c, d} = one({id:'m', name:'Waschmaschine', manufacturer:'Miele', model:'WWD 320'}, ents('in_use'));
  assert.equal(d.type, 'washer');
  assert.equal(d.status, 'sensor.waschmaschine_status');
  assert.equal(d.remaining, 'sensor.waschmaschine_restzeit');
  assert.equal(d.start, 'button.waschmaschine_start');
  assert.equal(d.stop, 'button.waschmaschine_stopp');
  assert.match(c.deviceCard(d), /class="tile active"/);
  ({c, d} = one({id:'m', name:'Waschmaschine', manufacturer:'Miele', model:'WWD 320'}, ents('on')));
  const idle = c.deviceCard(d);
  assert.doesNotMatch(idle, /class="tile active"/);
  assert.match(idle, /data-act="press" data-id="button\.waschmaschine_start"/);
  assert.doesNotMatch(idle, /button\.waschmaschine_stopp/);
});

test('LG ThinQ: suszarka po angielsku (current_status, remaining_time, remote_control_enabled)', () => {
  const {c, d} = one({id:'lg', name:'Dryer', manufacturer:'LG', model:'RH90V9'}, [
    {id:'sensor.dryer_current_status', platform:'lg_thinq', tkey:'current_status', state:'drying', attrs:{device_class:'enum', options:['power_off','initial','running','drying','end','pause']}},
    {id:'sensor.dryer_remaining_time', platform:'lg_thinq', tkey:'remaining_time', state:'35', attrs:{device_class:'duration', unit_of_measurement:'min'}},
    {id:'sensor.dryer_total_time', platform:'lg_thinq', tkey:'total_time', state:'90', attrs:{device_class:'duration', unit_of_measurement:'min'}},
    {id:'binary_sensor.dryer_remote_control_enabled', platform:'lg_thinq', tkey:'remote_control_enabled', state:'off'},
  ], 'room', 'en');
  assert.equal(d.type, 'dryer');
  assert.equal(d.remaining, 'sensor.dryer_remaining_time');
  assert.equal(d.duration, 'sensor.dryer_total_time');
  assert.equal(d.remote_start, 'binary_sensor.dryer_remote_control_enabled');
  assert.match(c.deviceCard(d), /class="tile active"/);
});

test('#370 native details reuse appliance controls, progress, programme and HA fallback',()=>{
  const h = kitchen(), c = cardWith(h);
  const dw = devices(c).find(d=>d.type === 'dishwasher');
  let dialog = '', fallback;
  c.queue = ()=>{};
  c.$ = sel=>sel === '.aura-dialog' ? {showModal(){},close(){}} : null;
  c.setHTML = (_,html)=>{dialog=html;};
  c.details = (...args)=>{fallback=args;};
  const click = ()=>c.click({target:{closest:()=>({dataset:{act:'appliance-details',id:dw.status}})}});
  assert.match(c.deviceCard(dw),/data-act="appliance-details"/);
  click();
  assert.match(dialog,/40 %/);
  assert.match(dialog,/Eco 50/);
  assert.match(dialog,/data-act="ed-ha"/);
  assert.match(dialog,/data-act="press".*data-confirm="1"/);
  assert.doesNotMatch(dialog,/data-act="appliance-details"|<h3>/);
  c.config.popups = false;
  click();
  assert.deepEqual(fallback,[dw.status,true]);
});

test('#370 maintenance uses mapped warnings and never shows unavailable as OK',()=>{
  const h = kitchen(), c = cardWith(h);
  const dw = devices(c).find(d=>d.type === 'dishwasher');
  const id = dw.remote_start;
  dw.problems = [{entity:id,label:'Filter <check>'}];
  c.row(id).state = 'unavailable';
  const unavailable = c.applianceMaintenance(dw);
  assert.match(unavailable,/Filter &lt;check&gt;/);
  assert.doesNotMatch(unavailable,/>OK</);
  c.row(id).state = 'off';
  assert.match(c.applianceMaintenance(dw),/>OK</);
  c.row(id).state = 'on';
  assert.match(c.applianceMaintenance(dw),/class="warn"/);
  c.row(id).hidden = true;
  assert.equal(c.applianceMaintenance(dw),'');
});

test('#370 read-only status, remote start and second-tap checks in the appliance dialog',()=>{
  const h = kitchen();
  h.states['sensor.geschirrspuler_betriebszustand'].state = 'ready';
  const c = cardWith(h), dw = devices(c).find(d=>d.type === 'dishwasher');
  const cmd = {id:dw.start,option:h.states[dw.program].state};
  const detail = ()=>c.deviceCard(dw,{detail:true});
  assert.match(detail(),/data-confirm="1" disabled/);
  assert.equal(c.applianceCommandReady(dw.status,cmd),false);
  h.states[dw.remote_start].state = 'on';
  assert.equal(c.applianceCommandReady(dw.status,cmd),true);
  delete h.states[dw.remote_start];
  assert.equal(c.applianceCommandReady(dw.status,cmd),false);
  c.readOnly = id=>id===dw.status;
  assert.doesNotMatch(detail(),/data-act="select"|data-act="press"|data-pick="program"/);
});

test('appliance state: an English text from HA becomes the word of Aura, a real translation stays', () => {
  const show = (state,text,lang) => {
    const hass = kitchen();
    hass.formatEntityState = st => st.state === 'run' || st.state === 'ready' ? text : st.state;
    hass.language = lang; hass.locale = {...hass.locale,language:lang};
    const c = cardWith(hass), row = {id:'sensor.x',domain:'sensor',state,attrs:{device_class:'enum'}};
    hass.states['sensor.x'] = {entity_id:'sensor.x',state,attributes:row.attrs};
    c._hass = hass;
    return c.applianceState(row);
  };
  assert.equal(show('ready','Ready','pl'),'Gotowe');
  assert.equal(show('run','Run','pl'),'Pracuje');
  assert.equal(show('ready','Oczekuje na start','pl'),'Oczekuje na start');
  assert.equal(show('ready','Ready','en'),'Ready');
  assert.equal(show('ready','Bereit','de'),'Bereit');
});
