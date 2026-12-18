// 0.19.76: #316 podpowiedź na kafelku „Gaz dziś” + gas_today_m3, #319 interwał odświeżania migawek kamer w pokojach,
// #323 kompaktowy rozmiar kart „Teraz” na Domu, oraz kolumny 3/4/5 na pozostałych zakładkach
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const fakeRoot = () => ({
  dataset: {},
  style: {setProperty(){}, removeProperty(){}},
  removeAttribute(attr) {
    const key = attr.replace(/^data-/, '').replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    delete this.dataset[key];
  },
});

test('#316: "Gas today" stays hidden without gas, supports gas_today_m3, and shows a hint when reading is missing', () => {
  const baseEntities = [
    {id:'climate.dom', name:'Dom', state:'heat', attrs:{current_temperature:20.5, temperature:21, hvac_action:'heating'}},
  ];
  // Bez źródła gazu kafelek nadal nie pojawia się (#39)
  const noGas = cardWith(makeHass({entities:baseEntities}), {heating_page:{source:'climate.dom'}});
  assert.equal(noGas.heatGasTile(noGas.heatCfg()), null);
  assert.match(noGas.heatTilesTile(), /gas_today_kwh \/ gas_today_m3/);

  // Samo gas_today_m3 działa na Ogrzewaniu
  const m3Entities = [
    ...baseEntities,
    {id:'sensor.gaz_m3', name:'Gaz m3', state:'4.2', attrs:{unit_of_measurement:'m³'}},
  ];
  const withM3 = cardWith(makeHass({entities:m3Entities}), {
    heating_page:{source:'climate.dom'},
    energy_page:{gas_today_m3:'sensor.gaz_m3'},
  });
  const m3Tile = withM3.heatGasTile(withM3.heatCfg());
  assert.ok(m3Tile, 'gas_today_m3 creates the Gas today tile on Heating');
  assert.match(m3Tile.html, /4[,.]2\s*m³/);
  assert.doesNotMatch(m3Tile.html, /Brak odczytu ze źródła gazu/);

  // Gdy licznik gazu jest niedostępny, pod wartością widać podpowiedź
  const missingGas = cardWith(makeHass({entities:[
    ...baseEntities,
    {id:'sensor.gaz_kwh', name:'Gaz', state:'unavailable', attrs:{unit_of_measurement:'kWh'}},
  ]}), {
    heating_page:{source:'climate.dom'},
    energy_page:{gas_today_kwh:'sensor.gaz_kwh'},
  });
  const missingTile = missingGas.heatGasTile(missingGas.heatCfg());
  assert.ok(missingTile);
  assert.match(missingTile.html, />Niedostępne</);
  assert.match(missingTile.html, /Brak odczytu ze źródła gazu/);

  // Gdy gaz w panelu Energia HA nie ma jeszcze dzisiejszego odczytu (kreska „—”), też widać podpowiedź
  const statsMissing = cardWith(makeHass({entities:baseEntities}), {heating_page:{source:'climate.dom'}});
  statsMissing.energyPrefs = {energy_sources:[{type:'gas', stat_energy_from:'sensor.gas_total'}]};
  statsMissing.energyDayFor = statsMissing.dayKey(Date.now());
  statsMissing.energyDay = {};
  const statsTile = statsMissing.heatGasTile(statsMissing.heatCfg());
  assert.ok(statsTile);
  assert.match(statsTile.html, />—</);
  assert.match(statsTile.html, /Brak odczytu ze źródła gazu/);
});

test('#319: configurable camera snapshot refresh interval (per camera, HA account preference, YAML default)', () => {
  const hass = makeHass({entities:[
    {id:'camera.front', name:'Wejście', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.front?token=abc'}},
  ]});
  const c = cardWith(hass, {
    camera_refresh:60,
    rooms:[{id:'hall', name:'Hol', cameras:[{entity:'camera.front', name:'Wejście'}]}],
  });
  assert.equal(c.cameraRefreshSec(), 60);
  assert.equal(c.cameraRefreshSec({entity:'camera.front', refresh:10}), 10);
  assert.equal(c.cameraRefreshSec({entity:'camera.front', refresh:2}), 5, 'clamped to 5 s minimum');
  assert.equal(c.cameraRefreshSec({entity:'camera.front', refresh:999}), 300, 'clamped to 300 s maximum');

  // Ustawienia konta HA nadpisują domyślne YAML, a nieprawidłowe wartości są odrzucane przez PREF_CLEAN
  c.setPrefs(q=>{ q.ui.camera_refresh = 10; });
  assert.equal(c.cameraRefreshSec(), 10);
  c.setPrefs(q=>{ q.ui.camera_refresh = 17; });
  assert.equal(c.uiPrefs().camera_refresh, undefined);

  const html = c.cameraTile({entity:'camera.front', refresh:10});
  assert.match(html, /data-cam-ms="10000"/);
  assert.match(html, /data-cam-src="\/api\/camera_proxy\/camera\.front\?token=abc"/);
  clearTimeout(c.camSnapTimer);
});

test('#323: optional compact size for "Now" tiles on Home', () => {
  const storage = new Map();
  const hass = makeHass({entities:[
    {id:'light.salon', name:'Salon', state:'on', area:'salon'},
    {id:'climate.dom', name:'Termostat', state:'heat', attrs:{current_temperature:21.5, temperature:22, hvac_action:'heating'}},
  ], areas:[{id:'salon', name:'Salon'}]});
  const c = cardWith(hass, {}, {storage});
  c.root = fakeRoot();
  c.observeTop = () => {};
  c.applyScreen();
  const m = c.getModel();
  assert.equal(c.nowCompact(), false);
  assert.equal(c.root.dataset.nowCompact, undefined);
  assert.match(c.overview(m.rows, m.rooms), /class="dial"/, 'standard mode shows the thermostat dial');

  storage.set('aura-domu:now-compact', 'on');
  c.applyScreen();
  assert.equal(c.nowCompact(), true);
  assert.equal(c.root.dataset.nowCompact, '');
  const compactHtml = c.overview(m.rows, m.rooms);
  assert.doesNotMatch(compactHtml, /class="dial"/, 'compact mode replaces the tall dial with the main value');
  assert.match(compactHtml, /21[,.]5°/);

  // YAML now_compact: true działa jako domyślne i daje się wyłączyć na ekranie
  const yStorage = new Map();
  const y = cardWith(hass, {now_compact:true}, {storage:yStorage});
  y.queue = () => {};
  y.toast = () => {};
  y.wake = () => {};
  y.applyKiosk = () => {};
  y.applyPageHeroSize = () => {};
  assert.equal(y.nowCompact(), true);
  yStorage.set('aura-domu:now-compact', 'off');
  assert.equal(y.nowCompact(), false);
  y.resetScreen();
  assert.equal(yStorage.has('aura-domu:now-compact'), false);
});

test('page-cols: 3/4/5 columns setting for other tabs stays independent from Home columns and excludes Settings', () => {
  const storage = new Map();
  const c = cardWith(makeHass({entities:[]}), {page_columns:4}, {storage});
  c.root = fakeRoot();
  c.observeTop = () => {};
  c.queue = () => {};
  c.toast = () => {};
  c.wake = () => {};
  c.applyKiosk = () => {};
  c.applyPageHeroSize = () => {};
  assert.equal(c.homeCols(), 'auto');
  assert.equal(c.pageCols(), '4');
  c.applyScreen();
  assert.equal(c.root.dataset.pageCols, '4');
  assert.equal(c.root.dataset.homeCols, undefined);

  storage.set('aura-domu:page-cols', '5');
  c.applyScreen();
  assert.equal(c.pageCols(), '5');
  assert.equal(c.root.dataset.pageCols, '5');

  c.resetScreen();
  assert.equal(storage.has('aura-domu:page-cols'), false);

  const src = fs.readFileSync('src/aura-domu.js', 'utf8');
  for (const n of ['3', '4', '5']) {
    assert.ok(
      src.includes(`.aura[data-page-cols='${n}'] .inner:not(#settings) :is(.rooms,.entity-grid,.cards,.media-grid)`),
      `CSS rule for data-page-cols='${n}' targets non-Settings inner tabs`,
    );
  }
});
