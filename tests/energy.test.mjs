// Etap 7: Energia z panelu Energia HA (sieć, fotowoltaika, magazyny, dom) + ręczne przypisania
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pw = (id, state, unit = 'W') => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:unit}});
const pct = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}});
function card(entities, sources, config = {}) {
  const c = cardWith(makeHass({entities}), config);
  c.energyPrefs = sources ? {energy_sources:sources, device_consumption:[]} : null;
  c._hass.callWS = async () => ({change:null});
  c.invalidate();
  return c;
}

test('#150: live grid power is shared across tariffs without merging their energy statistics', () => {
  const first = {type:'grid',stat_energy_from:'sensor.t1',stat_energy_to:'sensor.out1'};
  const second = {type:'grid',stat_energy_from:'sensor.t2',stat_energy_to:'sensor.out2'};
  const power_config = {stat_rate_from:'sensor.in',stat_rate_to:'sensor.out'};
  for (const [buy,sell,expected] of [[930,0,930],[0,420,-420],[0,0,0]]) {
    const entities = [pw('sensor.in',buy),pw('sensor.out',sell),pw('sensor.battery',0),...[first,second].flatMap(t=>
      [t.stat_energy_from,t.stat_energy_to].map(id=>({id,state:'12',device:'meter'})))];
    for (const sources of [[{...first,power_config}], [{...first,power_config},second],
      [first,{...second,power_config}], [{...first,power_config},{...second,power_config}]]) {
      const c = card(entities,[...sources,{type:'battery',stat_rate:'sensor.battery'}]);
      const n = c.energyNow();
      assert.equal(n.grid,expected);
      assert.equal(n.home,expected);
      assert.equal(c.energyDiagram(n).labels.grid,Math.abs(expected)+' W');
      assert.deepEqual(Array.from(n.src.grid,g=>g.import[0]),sources.map(s=>s.stat_energy_from));
      assert.deepEqual(Array.from(n.src.grid,g=>g.export[0]),sources.map(s=>s.stat_energy_to));
    }
  }
});

test('#150: count each power sensor once and keep independent grid readings signed', () => {
  const a = {type:'grid',stat_rate:'sensor.a'}, b = {type:'grid',power_config:{stat_rate_inverted:'sensor.b'}};
  const entities = [pw('sensor.a',1,'kW'),pw('sensor.b',300)];
  assert.equal(card(entities,[a,a,b]).energyNow().grid,700);
  assert.equal(card(entities,[a,a],{energy_page:{grid_power:'sensor.b'}}).energyNow().grid,1300);
  const split = {type:'grid',power_config:{stat_rate_from:'sensor.a',stat_rate_to:'sensor.b'}};
  assert.equal(card(entities,[split,a]).energyNow().grid,700);
  assert.equal(card(entities,[a,{type:'grid',power_config:{stat_rate_inverted:'sensor.a'}}]).energyNow().grid,null);
  assert.equal(card(entities,[a,{type:'grid',stat_energy_from:'sensor.tariff'}]).energyNow().grid,1000);
  assert.equal(card([pw('sensor.a',500)],[split]).energyNow().grid,null);
  assert.equal(card(entities,[{type:'grid'},{type:'grid'}]).energyNow().grid,undefined);
  for (const state of ['unavailable','unknown']) {
    const n = card([pw('sensor.a',500),pw('sensor.b',state)],[a,b]).energyNow();
    assert.equal(n.grid,null);
    assert.equal(n.home,null);
  }
});

test('fotowoltaika bez magazynu (np. Enphase): dom = sieć + PV, kW na W, kierunek z konwencji HA', () => {
  const c = card([pw('sensor.grid_power', 500), pw('sensor.envoy_production', 3.2, 'kW')], [
    {type:'grid', stat_energy_from:'sensor.grid_in', stat_energy_to:'sensor.grid_out', stat_rate:'sensor.grid_power', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'sensor.envoy_today', stat_rate:'sensor.envoy_production'},
  ]);
  const n = c.energyNow();
  assert.equal(n.grid, 500);
  assert.equal(n.solar, 3200);
  assert.equal(n.home, 3700);
  assert.equal(n.battery, undefined);
});

test('PV + dwa magazyny (odwrócony znak i para od/do): SOC ważony pojemnością, eksport, dom bez zgadywania', () => {
  const c = card([pw('sensor.grid', -2000), pw('sensor.pv', 5000), pw('sensor.b1_inv', 1000), pw('sensor.b2_out', 0), pw('sensor.b2_in', 500), pct('sensor.b1_soc', 80), pct('sensor.b2_soc', 40)], [
    {type:'grid', stat_energy_from:'s.gi', stat_energy_to:'s.go', power_config:{stat_rate:'sensor.grid'}, cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'},
    {type:'battery', stat_energy_from:'s.b1d', stat_energy_to:'s.b1c', power_config:{stat_rate_inverted:'sensor.b1_inv'}, stat_soc:'sensor.b1_soc', capacity:13.5},
    {type:'battery', stat_energy_from:'s.b2d', stat_energy_to:'s.b2c', power_config:{stat_rate_from:'sensor.b2_out', stat_rate_to:'sensor.b2_in'}, stat_soc:'sensor.b2_soc', capacity:10},
  ]);
  const n = c.energyNow();
  assert.equal(n.battery, -1500);
  assert.equal(n.home, 1500);
  assert.equal(Math.round(n.soc * 100) / 100, 62.98);
});

test('brak odczytu fotowoltaiki: dom „—” (null), nie fałszywe zero', () => {
  const c = card([pw('sensor.grid', 300), {id:'sensor.pv', state:'unavailable', attrs:{device_class:'power', unit_of_measurement:'W'}}], [
    {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'},
  ]);
  const n = c.energyNow();
  assert.equal(n.solar, null);
  assert.equal(n.home, null);
});

const nighttimeFlow = (pvState, {sun = 'below_horizon', grid = 410, extra = [], energy = {}} = {}) => card([
  pw('sensor.grid', grid),
  ...(pvState === null ? [] : [pw('sensor.pv', pvState)]),
  ...(sun === null ? [] : [{id:'sun.sun', state:sun}]),
  ...extra,
], null, {energy_page:{grid_power:'sensor.grid', solar_power:'sensor.pv', solar_zero_at_night:['sensor.pv'], ...energy}});

test('#328: nocny postój falownika nie usuwa pomiaru domu; odczyt PV nadal nieznany', () => {
  const c = nighttimeFlow(950, {sun:'above_horizon'});
  const set = (id,state) => { c._hass.states[id].state = state; c.invalidate(); };
  assert.equal(c.energyNow().home, 1360);
  set('sun.sun','below_horizon');
  set('sensor.pv','unavailable');
  assert.deepEqual([c.energyNow().home,c.energyNow().solar],[410,null]);
  assert.equal(c.energyDiagram(c.energyNow()).labels.solar, '—');
  const tiles = c.energyFlowItems((_glyph,label,value)=>`${label}: ${value}`);
  assert.equal(tiles.find(it=>it.key === 'flow:home')?.html, 'Dom: 410 W');
  assert.equal(c.energyToday().home, null);
  set('sensor.grid','530');
  assert.equal(c.energyNow().home, 530);
  set('sensor.pv','25');
  assert.deepEqual([c.energyNow().home,c.energyNow().solar],[555,25]);
});

test('#328: nie zgaduj zera bez potwierdzonej nocy, wybranego źródła i pełnego bilansu', () => {
  for (const sun of ['above_horizon','unknown','unavailable',null]) {
    assert.equal(nighttimeFlow('unavailable',{sun}).energyNow().home, null);
  }
  for (const state of ['unknown','invalid',null]) {
    assert.equal(nighttimeFlow(state).energyNow().home, null);
  }
  for (const grid of ['unavailable',-200]) {
    assert.equal(nighttimeFlow('unavailable',{grid}).energyNow().home, null);
  }
  assert.equal(nighttimeFlow('unavailable', {energy:{solar_zero_at_night:['sensor.other']}}).energyNow().home, null);
  const disconnected = nighttimeFlow('unavailable');
  disconnected._hass.connected = false;
  assert.equal(disconnected.energyNow().home, null);
});

test('#328: nocny wyjątek w bilansie zostawia pomiary innych źródeł i bezpośredni odczyt domu', () => {
  const energy = {solar_power:['sensor.pv','sensor.other'],battery_power:'sensor.battery'};
  const extra = [pw('sensor.other',70),pw('sensor.battery',-80),pw('sensor.home',380)];
  assert.equal(nighttimeFlow('unavailable',{energy,extra}).energyNow().home, 400);
  for (const id of ['sensor.other','sensor.battery']) {
    const readings = extra.map(r=>r.id === id ? {...r,state:'unavailable'} : r);
    assert.equal(nighttimeFlow('unavailable',{energy,extra:readings}).energyNow().home, null);
  }
  assert.equal(nighttimeFlow('unavailable',{energy:{...energy,home_power:'sensor.home'},extra}).energyNow().home, 380);
});

test('#328: przełącznik w Ustawieniach (bez YAML) działa w nocy dla unavailable, unknown, null, offline i sumy PV', () => {
  for (const state of ['unavailable','unknown','null','offline']) {
    const c = nighttimeFlow(state, {energy:{solar_zero_at_night:undefined}});
    assert.equal(c.energyNow().home, null);
    c.setPrefs(p=>{ p.energy.solar_zero_at_night = true; });
    assert.equal(c.energyNow().home, 410);
  }
  const sumCard = card([
    pw('sensor.grid', 410),
    pw('sensor.pv1', 'unavailable'),
    pw('sensor.pv2', 50),
    {id:'sun.sun', name:'Słońce', state:'below_horizon', attrs:{}},
  ], [
    {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv1', power_config:{stat_rate:'sensor.pv1'}},
    {type:'solar', stat_energy_from:'s.pv2', power_config:{stat_rate:'sensor.pv2'}},
  ]);
  sumCard.energySources = () => ({
    grid:[{power:{rate:'sensor.grid'}}],
    solar:[{power:{sum:['sensor.pv1','sensor.pv2']}}],
    battery:[],
  });
  assert.equal(sumCard.energyNow().home, null);
  sumCard.setPrefs(p=>{ p.energy.solar_zero_at_night = true; });
  assert.equal(sumCard.energyNow().home, 460);

  const day = nighttimeFlow('unavailable', {sun:'above_horizon', energy:{solar_zero_at_night:undefined}});
  day.setPrefs(p=>{ p.energy.solar_zero_at_night = true; });
  assert.equal(day.energyNow().home, null);
});

test('fotowoltaika bez czujnika mocy: domu nie liczymy (nie wiadomo, ile daje PV)', () => {
  const c = card([pw('sensor.grid', 300)], [
    {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv'},
  ]);
  assert.equal(c.energyNow().home, null);
  assert.equal(c.energyNow().solar, undefined);
});

test('jednostki: kW i MW na W, nieznana jednostka = brak odczytu', () => {
  const c = card([pw('sensor.a', 1.5, 'kW'), pw('sensor.b', 0.002, 'MW'), pw('sensor.c', 7, 'A')], null);
  assert.equal(c.watts('sensor.a'), 1500);
  assert.equal(c.watts('sensor.b'), 2000);
  assert.equal(c.watts('sensor.c'), null);
});

test('bez panelu Energia i bez konfiguracji: brak zakładki; z panelem: zakładka sama się pojawia', () => {
  assert.equal(card([], null).tabAvailable('energy'), false);
  assert.equal(card([], [{type:'grid', stat_energy_from:'s.gi', cost_adjustment_day:0}]).tabAvailable('energy'), true);
});

test('ręczne przypisania w energy_page nadpisują czujniki mocy z panelu', () => {
  const c = card([pw('sensor.grid', 100), pw('sensor.my_grid', 250), pw('sensor.batt', -300), pct('sensor.soc', 55)], [
    {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
  ], {energy_page:{grid_power:'sensor.my_grid', battery_power:'sensor.batt', battery_soc:'sensor.soc'}});
  const n = c.energyNow();
  assert.equal(n.grid, 250);
  assert.equal(n.battery, -300);
  assert.equal(n.soc, 55);
  assert.equal(n.home, 0); // 250 − 300 W: a small minus is a difference between the meters
});

test('energia dziś: dom = pobór − oddanie + PV + rozładowanie − ładowanie; brak jednej statystyki = „—”', () => {
  const sources = [
    {type:'grid', stat_energy_from:'s.gi', stat_energy_to:'s.go', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv'},
    {type:'battery', stat_energy_from:'s.bd', stat_energy_to:'s.bc'},
  ];
  const c = card([], sources);
  c.energyDayFor = c.dayKey(Date.now()); c.energyDayAt = Date.now();
  c.energyDay = {'s.gi':10, 's.go':4, 's.pv':12, 's.bd':2, 's.bc':3};
  assert.equal(c.energyToday().home, 17);
  c.energyDay = {...c.energyDay, 's.go':null};
  assert.equal(c.energyToday().home, null);
});

test('kafle przepływu tylko dla posiadanych źródeł', () => {
  const c = card([pw('sensor.grid', 500)], [{type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0}]);
  const html = c.energyFlowTiles((g, label)=>`[${label}]`);
  assert.match(html, /\[Sieć\]/);
  assert.match(html, /\[Dom\]/);
  assert.doesNotMatch(html, /Fotowoltaika|Magazyn/);
});

// Etap 8: diagram przepływu
const pvBattery = (grid, pv, batt) => card([pw('sensor.grid', grid), pw('sensor.pv', pv), pw('sensor.batt', batt), pct('sensor.soc', 72)], [
  {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
  {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'},
  {type:'battery', stat_energy_from:'s.bd', stat_energy_to:'s.bc', stat_rate:'sensor.batt', stat_soc:'sensor.soc'},
]);

test('diagram: tylko z fotowoltaiką albo magazynem; sama sieć = bez diagramu', () => {
  const gridOnly = card([pw('sensor.grid', 500)], [{type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0}]);
  assert.equal(gridOnly.energyDiagram(gridOnly.energyNow()), null);
  const c = pvBattery(-510, 2400, -650);
  assert.ok(c.energyDiagram(c.energyNow()));
  assert.equal(cardWith(makeHass({}), {energy_flow:false}).energyDiagram(c.energyNow()), null);
});

test('diagram: kierunek kropek z danych (oddawanie do sieci i ładowanie magazynu pod prąd ścieżki)', () => {
  const c = pvBattery(-510, 2400, -650);
  const {html, labels} = c.energyDiagram(c.energyNow());
  const motion = path => html.match(new RegExp(`keyPoints="([^"]+)"[^>]*path="${path}"`))?.[1];
  assert.equal(motion('M494 112C455 120 420 140 366 162'), '1;0');
  assert.equal(motion('M142 118C190 150 230 160 276 170'), '0;1');
  assert.equal(motion('M156 246C200 240 240 228 282 206'), '1;0');
  assert.match(html, /class="home-glow lit"/);
  assert.equal(labels.grid, '510 W');
  assert.equal(labels['battery-s'], '72% · ładowanie');
  assert.match(labels.aria, /Fotowoltaika 2,4 kW/);
});

test('diagram: podpis magazynu pod węzłem tylko przy widocznym aucie (#140)', () => {
  const c = pvBattery(300, 0, 0);
  const now = c.energyNow();
  const {html} = c.energyDiagram({...now, ev:0});
  // Orbita: magazyn i auto mają osobne miejsca, podpis magazynu stoi tak samo z autem i bez
  assert.match(html, /x="152" y="264" text-anchor="start" data-k="battery"/);
  assert.match(html, /x="152" y="281" text-anchor="start" data-k="battery-s"/);
  assert.match(html, /data-k="ev"/);

  const withoutEv = c.energyDiagram(now).html;
  assert.match(withoutEv, /x="152" y="264" text-anchor="start" data-k="battery"/);
  assert.doesNotMatch(withoutEv, /data-k="ev"/);
});

test('diagram: brak odczytu = linia przerywana bez kropek, nie zero', () => {
  const c = card([pw('sensor.grid', 300), {id:'sensor.pv', state:'unavailable', attrs:{device_class:'power', unit_of_measurement:'W'}}], [
    {type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.grid', cost_adjustment_day:0},
    {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'},
  ]);
  const {html, labels} = c.energyDiagram(c.energyNow());
  assert.match(html, /class="ln off" d="M142 118C190 150 230 160 276 170"/);
  assert.doesNotMatch(html, /path="M142 118C190 150 230 160 276 170"/);
  assert.equal(labels.solar, '—');
});

test('diagram: drobna zmiana mocy nie zmienia struktury SVG (animacja nie startuje od nowa)', () => {
  const a = pvBattery(-510, 2400, -650), b = pvBattery(-520, 2410, -655);
  assert.equal(a.energyDiagram(a.energyNow()).html, b.energyDiagram(b.energyNow()).html);
  const c = pvBattery(600, 2400, -650);
  assert.notEqual(a.energyDiagram(a.energyNow()).html, c.energyDiagram(c.energyNow()).html);
});

const inverterSensors = [
  pw('sensor.inverter_pv_power', 2500),
  pw('sensor.inverter_battery_power', -700),
  pct('sensor.inverter_battery', 65),
  pw('sensor.inverter_grid_power', -300),
  pw('sensor.inverter_load_power', 1500),
];

test('minimal card detects inverter power and SOC, using signed grid and battery power', () => {
  const c = card(inverterSensors, null, {type:'custom:aura-domu'});
  assert.equal(c.tabAvailable('energy'), true);
  const n = c.energyNow();
  assert.deepEqual([n.grid,n.solar,n.battery,n.home,n.soc],[-300,2500,-700,1500,65]);
  c._hass.states['sensor.inverter_grid_power'].state = '300';
  c._hass.states['sensor.inverter_battery_power'].state = '700';
  c.invalidate();
  assert.deepEqual([c.energyNow().grid,c.energyNow().battery],[300,700]);
});

test('detection uses registry metadata, units and device grouping with unrelated entity IDs', () => {
  const c = card([
    {...pw('sensor.source_a', 1.2, 'kW'),device:'plant',tkey:'solar_power'},
    {...pw('sensor.source_b', 200),device:'plant',tkey:'mains_power'},
    {...pw('sensor.source_c', 'unavailable'),device:'plant',tkey:'battery_power'},
    {...pct('sensor.source_d', 49),device:'plant',tkey:'state_of_charge'},
    {...pw('sensor.source_e', 900),device:'plant',tkey:'grid_power',category:'diagnostic'},
    pw('sensor.other_load_power', 900),
    pct('sensor.phone_battery', 90),
  ], null);
  const n = c.energyNow();
  assert.deepEqual([n.grid,n.solar,n.battery,n.home,n.soc],[200,1200,null,null,49]);
});

test('detection skips ambiguous sites and unrelated domestic load or battery sensors', () => {
  assert.equal(card([pw('sensor.kettle_load_power', 800),pct('sensor.kettle_battery', 80)], null).tabAvailable('energy'), false);
  const other = inverterSensors.map(e=>({...e,id:e.id.replace('inverter','second')}));
  assert.equal(card([...inverterSensors,...other], null).energySources(),null);
});

test('automatic sensing keeps HA and YAML priorities and honours direction overrides', () => {
  const c = card([...inverterSensors,pw('sensor.custom_pv', 998),pw('sensor.ha_grid', 600)], [
    {type:'grid', stat_energy_from:'sensor.grid_import',power_config:{stat_rate_inverted:'sensor.ha_grid'}},
  ], {energy_page:{solar_power:'sensor.custom_pv',invert:['sensor.inverter_battery_power']}});
  const n = c.energyNow();
  assert.deepEqual([n.grid,n.solar,n.battery,n.home,n.soc],[-600,998,700,1500,65]);
  assert.equal(n.src.grid[0].import[0],'sensor.grid_import');
});
