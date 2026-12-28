import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const sensor = (id, state, unit, deviceClass = 'energy') => ({
  id, name:id, state:String(state), attrs:{unit_of_measurement:unit, device_class:deviceClass},
});
const power = (id, state, unit = 'W') => sensor(id,state,unit,'power');

function render(entities, energyPage, sources = [], day = {}, config = {}) {
  const c = cardWith(makeHass({entities}), {energy_page:energyPage,...config});
  c.energyPrefs = {energy_sources:sources, device_consumption:[]};
  c.energyDayFor = c.dayKey(Date.now());
  c.energyDayAt = Date.now();
  c.energyDay = day;
  c.fillDiagram = () => {};
  const html = {};
  const nodes = {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  c.$ = selector => nodes[selector] ??= {};
  c.renderEnergy(c.getModel().rows);
  const hero = html['#energy-hero-copy'];
  return {hero, plain:hero.replace(/<[^>]*>/g, ''), html, nodes};
}

test('Energia: odczyt mocy ma pierwszeństwo, zużycie dzienne i gaz są w podsumowaniu', () => {
  const {hero,plain} = render([
    power('sensor.house',428), sensor('sensor.electric',6.8,'kWh'), sensor('sensor.gas',12.4,'kWh'),
  ], {power:'sensor.house',el_today:'sensor.electric',gas_today_kwh:'sensor.gas'});
  assert.match(plain, /Moc teraz\s+428 W/);
  assert.match(plain, /Prąd dziś · 6,8 kWh/);
  assert.match(plain, /Gaz dziś · 12,4 kWh/);
  assert.match(hero, /data-flow="true"/);
});

test('Energia: rzeczywiste 0 W pozostaje odczytem, bez animacji', () => {
  const {hero,plain} = render([power('sensor.house',0),sensor('sensor.electric',9,'kWh')], {power:'sensor.house',el_today:'sensor.electric'});
  assert.match(plain, /Moc teraz\s+0 W/);
  assert.match(hero, /data-electric="true"/);
  assert.match(hero, /data-flow="false"/);
});

test('Energia: niedostępna moc daje pierwszeństwo dziennemu licznikowi prądu', () => {
  const {hero,plain} = render([power('sensor.house','unavailable'),sensor('sensor.electric',0,'kWh')], {power:'sensor.house',el_today:'sensor.electric'});
  assert.match(plain, /Prąd dziś\s+0 kWh/);
  assert.match(hero, /data-flow="false"/);
});

test('Energia: ręczny licznik objętości gazu działa samodzielnie', () => {
  const {hero,plain} = render([sensor('sensor.gas_volume',2.5,'m³','gas')], {gas_today_m3:'sensor.gas_volume'});
  assert.match(plain, /Gaz dziś\s+2,5 m³/);
  assert.match(hero, /data-electric="false" data-gas="true" data-flow="false"/);
});

test('Energia: odczyty dzienne z HA oraz niedostępne odczyty', () => {
  const grid = {type:'grid',stat_energy_from:'sensor.grid_kwh'};
  const gas = {type:'gas',stat_energy_from:'sensor.gas_daily'};
  const entity = sensor('sensor.gas_daily',18,'kWh');
  const daily = render([entity], {}, [grid,gas], {'sensor.grid_kwh':7,'sensor.gas_daily':2});
  assert.match(daily.plain, /Prąd dziś\s+7 kWh/);
  assert.match(daily.plain, /Gaz dziś · 2 kWh/);
  const empty = render([entity,power('sensor.bad',300,'A')], {power:'sensor.bad'}, [grid,gas], {'sensor.grid_kwh':null,'sensor.gas_daily':null});
  assert.match(empty.plain, /Brak danych/);
  assert.match(empty.hero, /data-electric="false" data-gas="false" data-flow="false"/);
});

test('Energia: odczyt domu ze źródeł HA działa z dotychczasowym diagramem fotowoltaiki', () => {
  const {plain,html,nodes} = render([power('sensor.grid',500),power('sensor.pv',2.5,'kW')], {}, [
    {type:'grid',stat_energy_from:'sensor.grid_kwh',stat_rate:'sensor.grid'},
    {type:'solar',stat_energy_from:'sensor.pv_kwh',stat_rate:'sensor.pv'},
  ], {'sensor.grid_kwh':4,'sensor.pv_kwh':11}, {language:'en'});
  assert.match(plain, /Power now\s+3 kW/);
  assert.match(plain, /Electricity today · 15 kWh/);
  assert.match(html['#energy-hero-scene'], /<svg/,'the header draws the sources');
  assert.equal(nodes['#energy-flow'].hidden,true,'the diagram with the same numbers stays hidden');
  assert.match(html['#energy-body'], /Solar/);
});
