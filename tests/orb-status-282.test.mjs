import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function clickAct(c, dataset) {
  const btn = {dataset, closest: sel => sel === 'button' ? btn : null};
  return c.click({target:btn, preventDefault(){}, stopPropagation(){}});
}

test('#282: stuknięcie kuli buduje listę wierszy stanu domu z priorytetem uwagi, obciętym Battery level i akcjami', () => {
  const c = cardWith(makeHass({
    entities:[
      {id:'light.kitchen', state:'off', name:'Kuchnia', area:'kuchnia'},
      {id:'sensor.pir_bat', state:'12', name:'PIR Motion Sensor 3 Battery level', attrs:{device_class:'battery', unit_of_measurement:'%'}},
      {id:'binary_sensor.front_door', state:'unavailable', name:'Drzwi wejściowe', attrs:{device_class:'door'}},
      {id:'climate.salon', state:'heat', name:'Salon', attrs:{hvac_action:'heating', current_temperature:21.5}},
    ],
    areas:[{area_id:'kuchnia', name:'Kuchnia'}],
  }));
  c.queue = () => {};
  c.overview(c.getModel().rows, c.getModel().rooms);

  let shown = null;
  c.showEvent = e => { shown = e; c.ui.event = e; };
  clickAct(c, {act:'orb'});

  assert.equal(shown?.kind, 'status');
  const rows = shown?.statusRows || [];
  assert.equal(rows.length, 4);
  assert.equal(rows[0].tone, 'warn');
  assert.equal(rows[0].title, 'Baterie');
  assert.match(rows[0].sub, /PIR Motion Sensor 3 \(12%\)/);
  assert.doesNotMatch(rows[0].sub, /Battery level/);
  assert.equal(rows[1].title, 'Brak odczytu');
  assert.equal(rows[2].title, 'Światła');
  assert.equal(rows[2].val, 'wszystkie wył.');
  assert.equal(rows[3].title, 'Ogrzewanie');

  // sprawdzenie renderStage na lekkich węzłach DOM
  const summaryEl = {innerHTML:''};
  const stageEl = {dataset:{}, style:{setProperty:()=>{}}, toggleAttribute:()=>{}};
  const emptyEl = {setAttribute:()=>{}, classList:{toggle:()=>{}, remove:()=>{}, add:()=>{}}, hidden:false, dataset:{}};
  c.$ = sel => sel === '#summary' ? summaryEl : sel === '.stage' ? stageEl : emptyEl;
  c.renderStage();
  assert.match(summaryEl.innerHTML, /class="orb-status-list"/);
  assert.match(summaryEl.innerHTML, /PIR Motion Sensor 3 \(12%\)/);

  // kliknięcie w wiersz baterii zamyka podgląd i otwiera listę baterii
  let opened = null;
  c.openEditor = cfg => { opened = cfg; };
  clickAct(c, {act:rows[0].act});
  assert.equal(c.ui.event, null);
  assert.equal(opened?.type, 'batteries');

  // kliknięcie w wiersz świateł zamyka podgląd i przechodzi do zakładki rooms (Pokoje)
  let navTo = null;
  const origNav = c.navigate.bind(c);
  c.navigate = p => { navTo = p; };
  clickAct(c, {act:'orb'});
  clickAct(c, {act:rows[2].act, to:rows[2].to});
  assert.equal(c.ui.event, null);
  assert.equal(navTo, 'rooms');
  c.navigate = origNav;
  c.render = () => {};
  c.scrollToCard = () => {};
  c.navigate('lights');
  assert.equal(c.ui.page, 'home');
});

test('#282: gdy brak tematów do pokazania, pojawia się spokojny wiersz Wszystko w porządku', () => {
  const c = cardWith(makeHass({entities:[{id:'sensor.temp', state:'21', attrs:{device_class:'temperature', unit_of_measurement:'°C'}}]}));
  c.queue = () => {};
  c.overview(c.getModel().rows, c.getModel().rooms);
  let shown = null;
  c.showEvent = e => { shown = e; };
  clickAct(c, {act:'orb'});
  assert.equal(shown?.statusRows?.length, 1);
  assert.equal(shown.statusRows[0].title, 'Wszystko w porządku');
});

test('#282: własny czujnik statusu kuli (#190) zachowuje pierwszeństwo po stuknięciu kuli', () => {
  const c = cardWith(makeHass({
    entities:[
      {id:'sensor.orb_custom', state:'WARNING', name:'Status domu', attrs:{details:'Brama garażowa otwarta dłużej niż 15 min'}},
      {id:'light.kitchen', state:'off', name:'Kuchnia'},
    ],
  }));
  c.queue = () => {};
  c.setPrefs(p=>{ p.ui.orb_status_entity = 'sensor.orb_custom'; });
  c.overview(c.getModel().rows, c.getModel().rooms);
  let shown = null;
  c.showEvent = e => { shown = e; };
  clickAct(c, {act:'orb'});
  assert.equal(shown?.statusRows, undefined);
  assert.match(shown?.text || '', /Brama garażowa otwarta/);
});
