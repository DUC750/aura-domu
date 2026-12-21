// #388: Hive — termostat główny, nie głowica z pierwszego pokoju; OpenWeatherMap w obszarze pokoju to nie temperatura pokoju
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const heat = {hvac_modes:['off','heat','auto'], preset_modes:['boost'], supported_features:17};
const hive = ({water = true, owmPlatform = 'openweathermap'} = {}) => makeHass({
  language:'en',
  areas:[{id:'back', name:'Back Bedroom'}, {id:'dining', name:'Dining Room'}, {id:'kitchen', name:'Kitchen'}],
  devices:[{id:'stat', area:'kitchen', name:'Boiler', manufacturer:'Hive', model:'SLR2'},
    {id:'trv1', area:'back', name:'Back Bedroom Radiator TRV', manufacturer:'Hive', model:'TRV'},
    {id:'trv2', area:'dining', name:'Dining Room Radiator TRV', manufacturer:'Hive', model:'TRV'},
    {id:'owm', area:'dining', name:'OpenWeatherMap', manufacturer:'OpenWeather'}],
  entities:[
    {id:'climate.boiler_hive_thermostat', device:'stat', platform:'hive', state:'heat', name:'Boiler Hive Thermostat', attrs:{...heat, current_temperature:20.5, temperature:21}},
    ...(water ? [{id:'water_heater.boiler_hive_thermostat', device:'stat', platform:'hive', state:'off', name:'Boiler Hive Hot Water'}] : []),
    {id:'switch.boiler_hive_thermostat_heat_on_demand', device:'stat', platform:'hive', state:'off', category:'config'},
    {id:'climate.back_bedroom_radiator_trv', device:'trv1', platform:'hive', state:'heat', name:'Back Bedroom Radiator TRV', attrs:{...heat, current_temperature:18.2, temperature:19}},
    {id:'climate.dining_room_radiator_trv', device:'trv2', platform:'hive', state:'heat', name:'Dining Room Radiator TRV', attrs:{...heat, current_temperature:21.1, temperature:21}},
    {id:'sensor.openweathermap_apparent_temperature', device:'owm', platform:owmPlatform, state:'3.1', name:'Apparent temperature', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}},
    {id:'sensor.openweathermap_temperature', device:'owm', platform:owmPlatform, state:'5.0', name:'OpenWeatherMap Temperature', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}},
  ],
});
const withUi = (card, ui) => {
  const base = card.prefs.bind(card);
  card.prefs = () => { const p = base(); return {...p, ui:{...p.ui, ...ui}}; };
  card.prefsCache = null;
  return card;
};

test('Hive: the thermostat with hot water is the boiler, not the first room TRV', () => {
  const c = cardWith(hive());
  assert.equal(c.heatCfg().source, 'climate.boiler_hive_thermostat');
});

test('Hive without a hot water entity: the thermostat still beats radiator TRVs by its name', () => {
  const c = cardWith(hive({water:false}));
  assert.equal(c.heatCfg().source, 'climate.boiler_hive_thermostat');
});

test('OpenWeatherMap in the Dining Room area is not the room temperature', () => {
  const c = cardWith(hive());
  const dining = c.getModel().roomsCfg.find(r=>r.id === 'dining');
  assert.ok(!String(dining.temperature || '').includes('openweathermap'), dining.temperature);
  assert.equal(dining.temperature, 'climate.dining_room_radiator_trv');
});

test('feels-like values are skipped by name too (unknown weather platform)', () => {
  const c = cardWith(hive({owmPlatform:'some_weather'}));
  const dining = c.getModel().roomsCfg.find(r=>r.id === 'dining');
  assert.notEqual(dining.temperature, 'sensor.openweathermap_apparent_temperature');
});

test('Settings → Heating → Main thermostat wins over the automatic pick and YAML', () => {
  const c = withUi(cardWith(hive()), {heat_source:'climate.back_bedroom_radiator_trv'});
  assert.equal(c.heatCfg().source, 'climate.back_bedroom_radiator_trv');
  assert.equal(c.heatCfgBase().source, 'climate.boiler_hive_thermostat');
  const yaml = withUi(cardWith(hive(), {heating_page:{source:'climate.dining_room_radiator_trv', rooms:[]}}), {heat_source:'climate.boiler_hive_thermostat'});
  assert.equal(yaml.heatCfg().source, 'climate.boiler_hive_thermostat');
  // nieznana encja w ustawieniach: zostaje wybór automatyczny
  const gone = withUi(cardWith(hive()), {heat_source:'climate.gone'});
  assert.equal(gone.heatCfg().source, 'climate.boiler_hive_thermostat');
});

test('Main thermostat picker: Automatic shows the current pick, all thermostats listed', () => {
  const c = cardWith(hive());
  const o = c.heatSourceOptions();
  assert.equal(o.title, 'Main thermostat');
  assert.equal(o.value, '');
  assert.match(o.options[0][1], /^Automatic \(.*Boiler Hive Thermostat/);
  const ids = o.options.map(([v])=>v);
  for (const id of ['climate.boiler_hive_thermostat','climate.back_bedroom_radiator_trv','climate.dining_room_radiator_trv']) assert.ok(ids.includes(id), id);
  const tile = c.heatSourceTile();
  assert.match(tile, /id="heat-source"/);
  assert.match(tile, /data-pick="ui" data-id="heat_source"/);
});
