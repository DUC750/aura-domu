import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const heater = (id, area, attrs = {}) => ({id, area, name:id, state:'heat', attrs:{hvac_modes:['off','heat'], hvac_action:'idle', temperature:21, current_temperature:19, ...attrs}});
const main = heater('climate.main', 'home');
const standalone = heater('climate.eurom_heater', 'stable', {hvac_action:'heating', current_temperature:13.2, temperature:15});
const pump = {id:'sensor.compressor', area:'home', state:'450', attrs:{unit_of_measurement:'W'}};

function setup(entities, config = {}) {
  const c = cardWith(makeHass({areas:[{id:'home', name:'Dom'}, {id:'stable', name:'Stajnia'}], entities}), config);
  c.queue = c.toast = c.renderPageScene = () => {};
  c.$ = () => ({dataset:{}, style:{setProperty(){}}, querySelector:()=>null});
  c.html = {};
  c.setHTML = (key, html) => { c.html[key] = html; };
  return c;
}

function assign(c, id, value) {
  c.editing = {type:'entity', id};
  c.editorAction('ed-central-heat', value);
  clearTimeout(c.prefsTimer);
}

test('#159: osobny grzejnik zostaje w pokoju i klimacie, nie zgłasza zapotrzebowania na ciepło', () => {
  const c = setup([main, standalone], {climate_entity:standalone.id});
  assert.equal(c.heatCfg().source, standalone.id);
  assert.equal(c.heatAllIds().length, 2);
  assign(c, standalone.id, 'no');
  assert.equal(c.heatCfg().source, main.id);
  assert.deepEqual([...c.heatAllIds()], [main.id]);
  assert.equal(c.heatOn(), false);
  assert.doesNotMatch(JSON.stringify(c.heatPlan('comfort')), /eurom_heater/);
  const m = c.getModel();
  c.overview(m.rows, m.rooms);
  assert.doesNotMatch(c.snapshot.brief, /Ogrzewanie pracuje|proszą o ciepło/);
  assert.ok(m.roomsCfg.find(r=>r.id === 'stable').climate.some(i=>i.entity === standalone.id));
  c.renderClimate(m.rooms);
  assert.match(c.html['#climate-body'], /eurom_heater/);
  c.renderHeating();
  assert.doesNotMatch(c.html['#heating-body'], /eurom_heater/);
});

test('#159: Tak dodaje drugi obieg w jednym pokoju, automatycznie przywraca wykrywanie', () => {
  const mixed = heater('climate.mixed', 'home', {hvac_modes:['heat','cool']});
  const c = setup([main, mixed]);
  assert.deepEqual([...c.heatAllIds()], [main.id]);
  assign(c, mixed.id, 'yes');
  assert.deepEqual([...c.heatAllIds()].sort(), [main.id, mixed.id]);
  assign(c, mixed.id, '');
  assert.deepEqual([...c.heatAllIds()], [main.id]);
  assert.equal(c.prefs().entities[mixed.id], undefined);
});

test('#159: zapis, automatycznie bez utraty nazwy i reset urządzenia', () => {
  const c = setup([main]);
  c.editEntity(main.id, o=>{ o.name = 'Salon'; });
  assign(c, main.id, 'no');
  assert.equal(c.heatCfg(), null);
  const copy = new c.constructor();
  copy.config = c.config;
  copy._hass = c._hass;
  assert.equal(copy.prefs().entities[main.id].central_heat, false);
  assert.equal(copy.heatCfg(), null);
  assign(c, main.id, '');
  assert.equal(c.prefs().entities[main.id].name, 'Salon');
  assert.equal(c.prefs().entities[main.id].central_heat, undefined);
  assign(c, main.id, 'no');
  c.editorAction('ed-reset');
  clearTimeout(c.prefsTimer);
  assert.equal(c.prefs().entities[main.id], undefined);
  assert.equal(c.heatCfg().source, main.id);
});

test('#159: pompa ciepła działa bez ostatniego grzejnika, brakująca encja nie tworzy obiegu', () => {
  const c = setup([standalone, pump]);
  c.setPrefs(p=>{ p.ui.heat_pump = 'on'; p.ui.heat_pump_power = pump.id; p.entities['climate.missing'] = {central_heat:true}; });
  assign(c, standalone.id, 'no');
  assert.equal(c.heatRooms().length, 0);
  assert.equal(c.heatBoilerId(), pump.id);
  assert.equal(c.heatOn(), true);
  assert.equal(c.heatPlan('comfort')[1].length, 0);
  c.renderHeating();
  assert.doesNotMatch(c.html['#heating-body'], /eurom_heater/);
});

test('#159: obiegi i źródło z YAML, bez zmiany konfiguracji', () => {
  const floor = heater('climate.floor', 'stable');
  const heating_page = {source:main.id, rooms:[{climate:main.id}, {climate:standalone.id, floor_climate:floor.id}]};
  const c = setup([main, standalone, floor], {heating_page});
  assign(c, floor.id, 'no');
  assert.equal(c.heatRooms()[1].floor_climate, undefined);
  assign(c, floor.id, '');
  assign(c, standalone.id, 'no');
  assert.equal(c.heatRooms()[1].climate, floor.id);
  assign(c, main.id, 'no');
  assert.deepEqual([...c.heatAllIds()], [floor.id]);
  assert.equal(c.heatSystem(), 'rooms');
  assert.equal(heating_page.rooms[1].climate, standalone.id);
  assert.equal(heating_page.rooms[1].floor_climate, floor.id);
});

test('#159: spóźniona historia wyłączonego źródła nie zmienia czasu pracy nowego', async () => {
  const c = setup([main, standalone], {climate_entity:standalone.id});
  let finish;
  c._hass.callWS = () => new Promise(resolve=>{ finish = resolve; });
  const pending = c.heatHistory();
  assign(c, standalone.id, 'no');
  c._hass.callWS = async ({entity_ids}) => {
    assert.equal(entity_ids[0], main.id);
    return {[main.id]:[{s:'off', a:{}, lu:Date.now()/1000}]};
  };
  await c.heatHistory();
  assert.equal(c.heatRunMs, 0);
  finish({});
  await pending;
  assert.equal(c.heatRunMs, 0);
});

test('Home: a hidden thermostat does not report that rooms ask for heat', () => {
  const c = setup([main, standalone]);
  const brief = () => { const m = c.getModel(); c.overview(m.rows, m.rooms); return c.snapshot.brief; };
  assert.match(brief(), /proszą o ciepło/);
  c.editEntity(standalone.id, o=>{ o.hidden = true; });
  clearTimeout(c.prefsTimer);
  assert.equal(c.row(standalone.id).hidden, true);
  assert.doesNotMatch(brief(), /Ogrzewanie pracuje|proszą o ciepło/);
});

test('Home: a hidden main thermostat set in YAML still reports heating', () => {
  const c = setup([{...main, attrs:{...main.attrs, hvac_action:'heating'}}], {climate_entity:main.id});
  c.editEntity(main.id, o=>{ o.hidden = true; });
  clearTimeout(c.prefsTimer);
  const m = c.getModel();
  c.overview(m.rows, m.rooms);
  assert.match(c.snapshot.brief, /Ogrzewanie pracuje/);
});
