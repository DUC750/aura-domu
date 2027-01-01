// The hot water tank has its own tile with − and +; the tile of a washer or dishwasher shows what the user wants.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const text = html => String(html).replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/[|\s]*\|[|\s]*/g,'|');
const tank = (state = 'heat_pump',attrs = {}) => makeHass({language:'pl',areas:[{id:'k',name:'Kotłownia'}],entities:[
  {id:'climate.aquarea',name:'Aquarea',area:'k',state:'heat',attrs:{current_temperature:22,temperature:22,hvac_modes:['heat','off'],supported_features:1}},
  {id:'water_heater.tank',name:'Tank',area:'k',state,attrs:{current_temperature:47,temperature:50,min_temp:40,max_temp:65,supported_features:3,operation_list:['off','heat_pump'],...attrs}},
]});
const devices = c => c.getModel().roomsCfg.flatMap(r=>r.devices || []);

test('hot water: the room shows the tank by itself, the thermostats stay as they were', () => {
  const c = cardWith(tank());
  assert.deepEqual(plain(devices(c)),[{type:'water_heater',name:'Tank',entity:'water_heater.tank'}]);
  assert.deepEqual(plain(c.getModel().roomsCfg[0].climate.map(x=>x.entity)),['climate.aquarea']);
  const html = c.deviceCard(devices(c)[0]);
  assert.match(text(html),/Ciepła woda\|−\|47°\|cel 50°\|\+\|/);
  assert.match(text(html),/Pompa ciepła/);
  assert.match(html,/data-act="water-mode" data-val="off"/);
  assert.match(c.customEntityTile('water_heater.tank'),/water-tile/);
  assert.match(c.stateText(c.row('water_heater.tank')),/^47.*Pompa ciepła$/);
});

test('hot water: + sends the temperature to the water heater and stays inside its range', async () => {
  const hass = tank('heat_pump',{temperature:64.5}), sent = [];
  hass.callService = async (...a) => { sent.push(plain(a.slice(0,3))); };
  const c = cardWith(hass);
  c.stepTemp('water_heater.tank',1); c.stepTemp('water_heater.tank',1); c.stepTemp('water_heater.tank',1);
  await new Promise(done=>setTimeout(done,760));
  assert.deepEqual(sent,[['water_heater','set_temperature',{entity_id:'water_heater.tank',temperature:65}]]);
});

test('hot water: no buttons for a tank that cannot be set, view only, unavailable or without a reading', () => {
  const html = (state,attrs,prefs) => { const c = cardWith(tank(state,attrs)); if (prefs) c.readOnly = () => true; return c.waterCard({entity:'water_heater.tank'}); };
  assert.match(html('heat_pump',{supported_features:2}),/data-step="1"[^>]*disabled/);
  assert.match(html('heat_pump',{},true),/data-step="1"[^>]*disabled/);
  assert.doesNotMatch(html('heat_pump',{},true),/water-mode"/);
  assert.match(text(html('unavailable')),/Niedostępne/);
  const empty = html('heat_pump',{current_temperature:null});
  assert.match(text(empty),/\|—\|cel 50°/); assert.doesNotMatch(empty,/NaN/);
  assert.match(html('on',{supported_features:9,operation_list:null}),/data-act="water-power"/);
});

const wash = (run = true) => makeHass({language:'pl',areas:[{id:'k',name:'Kuchnia'}],devices:[{id:'dw',area:'k',name:'Zmywarka',model:'SN23'}],entities:[
  {id:'sensor.zm_state',device:'dw',platform:'home_connect',tkey:'operation_state',state:run ? 'run' : 'ready',attrs:{device_class:'enum',options:['ready','run','finished']}},
  {id:'sensor.zm_progress',device:'dw',platform:'home_connect',tkey:'program_progress',state:'35',attrs:{unit_of_measurement:'%'}},
  {id:'sensor.zm_moc',device:'dw',platform:'demo',state:'120',attrs:{unit_of_measurement:'W',device_class:'power'}},
  {id:'binary_sensor.zm_door',device:'dw',platform:'home_connect',tkey:'door',state:'off',attrs:{device_class:'door'}},
  {id:'select.zm_selected',device:'dw',platform:'home_connect',tkey:'selected_program',state:'dishcare_dishwasher_program_eco_50',attrs:{options:['dishcare_dishwasher_program_eco_50']}},
  {id:'select.zm_active',device:'dw',platform:'home_connect',tkey:'active_program',state:run ? 'dishcare_dishwasher_program_eco_50' : 'unknown',attrs:{options:['dishcare_dishwasher_program_eco_50']}},
]});
const withPrefs = (c,own) => { const was = c.prefs.bind(c); c.prefs = () => { const p = was(); return {...p,entities:{...p.entities,'sensor.zm_state':own}}; }; return c; };

test('appliance tile: shows the program while it runs', () => {
  const c = cardWith(wash());
  assert.match(text(c.deviceCard(devices(c)[0])),/Program\|Eco 50\|/);
  const idle = cardWith(wash(false));
  assert.doesNotMatch(text(idle.deviceCard(devices(idle)[0])),/\|Program\|/);
});

test('appliance tile: hidden parts leave the tile but stay in Details; an extra reading can be added', () => {
  const c = withPrefs(cardWith(wash()),{tile_hide:['door','progress'],chips:[{e:'sensor.zm_moc'}]}), d = devices(c)[0];
  const tile = text(c.deviceCard(d)), detail = text(c.deviceCard(d,{detail:true}));
  assert.doesNotMatch(tile,/Drzwi|Postęp/); assert.match(tile,/Eco 50/); assert.match(tile,/120 W/);
  assert.match(detail,/Drzwi/); assert.match(detail,/Postęp/); assert.match(detail,/Dostosuj kafelek/);
  const quiet = withPrefs(cardWith(wash(false)),{tile_hide:['controls']}), q = devices(quiet)[0];
  assert.doesNotMatch(text(quiet.deviceCard(q)),/Start/); assert.match(text(quiet.deviceCard(q)),/Szczegóły/);
});

test('appliance tile: the editor offers only what this appliance has', () => {
  const c = cardWith(wash());
  assert.deepEqual(plain(c.applianceParts(devices(c)[0])),['program','progress','door','controls']);
});

test('appliance tile: the name and icon from its window are used on the tile', () => {
  const c = cardWith(wash()), d = devices(c)[0], was = c.row.bind(c);
  c.row = id => id === 'sensor.zm_state' ? {...was(id),alias:'Zmywarka na dole'} : was(id);
  assert.match(text(c.deviceCard(d)),/Zmywarka na dole/);
  assert.notEqual(withPrefs(cardWith(wash()),{icon:'star'}).deviceCard(d),cardWith(wash()).deviceCard(d));
});

const pump = (attrs = {},tankDevice = 'hp',platform = 'panasonic_cc') => makeHass({language:'pl',areas:[{id:'k',name:'Kotłownia'}],devices:[{id:'hp',area:'k',name:'Aquarea'},{id:'other',area:'k',name:'Bojler'}],entities:[
  {id:'climate.aquarea',device:'hp',platform,name:'Aquarea',state:'heat',attrs:{current_temperature:22,temperature:22,hvac_modes:['heat','cool','heat_cool','off'],preset_modes:['eco','comfort','none'],preset_mode:'none',supported_features:401,...attrs}},
  {id:'water_heater.tank',device:tankDevice,platform,name:'Tank',state:'heat_pump',attrs:{current_temperature:50,temperature:50,supported_features:3,operation_list:['off','heat_pump']}},
]});
const isAC = hass => { const c = cardWith(hass); return c.isAC(c.row('climate.aquarea')); };

test('a heat pump that can cool is not an air conditioner', () => {
  assert.equal(isAC(pump()),false);
  assert.equal(isAC(pump({},'other','aquarea')),false);
  const c = cardWith(pump()), html = c.climateCard({entity:'climate.aquarea'});
  assert.doesNotMatch(html,/ac-tile|ac-panel/);
  assert.match(html,/hvac-modes/); assert.match(html,/preset-modes/);
  assert.equal(c.climateTitle([{entity:'climate.aquarea'}]),'Ogrzewanie');
});

test('an air conditioner stays one: with a fan or drying, or without a tank on its device', () => {
  assert.equal(isAC(pump({fan_modes:['auto','low']})),true);
  assert.equal(isAC(pump({hvac_modes:['heat','cool','dry','off']})),true);
  assert.equal(isAC(pump({},'other')),true);
});

test('hot water: a name given by the user stays', () => {
  const c = cardWith(pump()), row = c.row('water_heater.tank');
  assert.equal(c.waterName(row),'Ciepła woda');
  assert.equal(c.waterName({...row,alias:'CWU'}),'CWU');
  assert.equal(c.waterName({...row,entityName:'Zbiornik duży',name:'Zbiornik duży'}),'Zbiornik duży');
});

const heating = c => { const out = {}; c.setHTML = (k,v) => { out[k] = v; }; c.heatPumpHeader = () => {}; c.renderHeating(); return text(out['#heating-body']); };

test('a home with only a heat pump: its panel works at once, without rooms and radiators', () => {
  const c = cardWith(pump()); c.getModel(); c.tabVisible = () => false;
  assert.equal(c.heatPumpOn(),true); assert.equal(c.heatSystem(),'boiler'); assert.deepEqual(plain(c.heatRooms()),[]);
  const html = heating(c);
  assert.match(html,/Ogrzewanie\|−\|22°\|cel 22°/); assert.match(html,/Ciepła woda\|−\|50°\|cel 50°/);
  assert.doesNotMatch(html,/Najchłodniej|Pokoje grzeją|Aktywne obiegi|Pompa obiegowa|Tryb ogrzewania|Pozostałe pomieszczenia/);
});

test('a heat pump that cools says so, and the panel can be switched off', () => {
  const c = cardWith(pump({hvac_action:'cooling'}));
  assert.match(heating(c),/Pompa ciepła\|Chłodzi/);
  const off = cardWith(pump()), was = off.uiPrefs.bind(off); off.uiPrefs = () => ({...was(),heat_pump:'off'});
  assert.equal(off.heatPumpOn(),false);
});

test('a heat pump with radiator thermostats in rooms keeps the rooms', () => {
  const hass = pump(), more = makeHass({language:'pl',areas:[{id:'s',name:'Salon'}],entities:[{id:'climate.salon',name:'Salon',area:'s',state:'heat',attrs:{current_temperature:20,temperature:21,hvac_modes:['heat','off']}}]});
  for (const k of ['states','entities','areas','devices']) hass[k] = {...hass[k],...more[k]};
  const c = cardWith(hass);
  assert.equal(c.heatRooms().length,2); assert.equal(c.heatPumpAlone(),false);
});

test('the colours of the dial are defined once, outside the pages that get hidden', () => {
  const c = cardWith(pump()), src = fs.readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8');
  assert.doesNotMatch(c.climateBody(c.row('climate.aquarea')),/linearGradient/);
  assert.match(c.climateBody(c.row('climate.aquarea')),/url\(#dial-heat\)/);
  assert.match(c.waterCard({entity:'water_heater.tank'}),/url\(#dial-warm\)/);
  assert.match(src,/class="dial-colours"[\s\S]{0,420}<section id="rooms"/);
  assert.match(src,/gradientTransform="rotate\(-135 \.5 \.5\)"/);
});

// the 24 entities of a Panasonic Aquarea in the panasonic_cc integration, as a user sent them (names changed)
const aquarea = (direction = 'Pump',action = 'heating') => {
  const kwh = {unit_of_measurement:'kWh',device_class:'energy',state_class:'total_increasing'}, hass = makeHass({language:'pl',areas:[{id:'k',name:'Kotłownia'}],entities:[
    ['climate.aquarea','Aquarea','heat',{current_temperature:22,temperature:22,hvac_action:action,hvac_modes:['off','heat','cool','heat_cool'],preset_modes:['eco','comfort','none'],preset_mode:'none',supported_features:401}],
    ['water_heater.aquarea_tank','Aquarea Tank','heat_pump',{current_temperature:50,temperature:50,min_temp:40,max_temp:65,operation_list:['heat_pump','off'],supported_features:3}],
    ['binary_sensor.aquarea_defrost','Aquarea Defrost','off',{device_class:'running'}],['binary_sensor.aquarea_error_status','Aquarea Error Status','off',{device_class:'problem'}],
    ['button.aquarea_request_defrost','Aquarea Request Defrost','unknown',{}],['select.aquarea_powerful_mode','Aquarea Powerful Mode','off',{options:['on-30m','off']}],['select.aquarea_quiet_mode','Aquarea Quiet Mode','off',{options:['level1','off']}],
    ['sensor.aquarea_accumulated_consumption','Aquarea Accumulated Consumption','10.57',kwh],['sensor.aquarea_cooling_accumulated_consumption','Aquarea Cooling Accumulated Consumption','0',kwh],
    ['sensor.aquarea_heating_accumulated_consumption','Aquarea Heating Accumulated Consumption','7.543',kwh],['sensor.aquarea_tank_accumulated_consumption','Aquarea Tank Accumulated Consumption','3.027',kwh],
    ['sensor.aquarea_defrost_cycles_today','Aquarea Defrost Cycles Today','0',{state_class:'total'}],['sensor.aquarea_dhw_cycles_today','Aquarea DHW Cycles Today','2',{state_class:'total'}],['sensor.aquarea_zone_cycles_today','Aquarea Zone Cycles Today','4',{state_class:'total'}],
    ['sensor.aquarea_direction','Aquarea Direction',direction,{}],['sensor.aquarea_pump_status','Aquarea Pump Status','Off',{}],
    ['sensor.aquarea_connection_status','Aquarea Status połączenia','connected',{device_class:'enum',options:['connected','degraded']}],
    ['sensor.aquarea_outside_temperature','Aquarea Outside Temperature','2',{unit_of_measurement:'°C',device_class:'temperature'}],['sensor.aquarea_tank_temperature','Aquarea Tank Temperature','50',{unit_of_measurement:'°C',device_class:'temperature'}],
    ['sensor.aquarea_water_pressure','Aquarea Water Pressure','0',{unit_of_measurement:'bar',device_class:'pressure'}],
    ...['force_dhw','force_heater','holiday_timer','weekly_timer'].map(k=>[`switch.aquarea_${k}`,`Aquarea ${k}`,'off',{}]),
  ].map(([id,name,state,attrs])=>({id,name,area:'k',state,attrs}))});
  hass.devices = {...hass.devices,hp:{id:'hp',name:'Aquarea',area_id:'k'}};
  for (const e of Object.values(hass.entities)) { e.device_id = 'hp'; e.platform = 'panasonic_cc'; }
  return hass;
};

test('Panasonic Aquarea: Aura finds its sensors by itself and guesses nothing else', () => {
  const c = cardWith(aquarea()); c.getModel();
  const got = Object.fromEntries(['status','power','flow_temp','return_temp','modulation','hot_water','energy_today','heat_today','cop','defrost','aux_heater','fault','compressor','dhw_valve'].map(k=>[k,c.heatPumpEntity(k)]).filter(([,v])=>v));
  assert.deepEqual(plain(got),{hot_water:'water_heater.aquarea_tank',energy_today:'sensor.aquarea_accumulated_consumption',defrost:'binary_sensor.aquarea_defrost',fault:'binary_sensor.aquarea_error_status',dhw_valve:'sensor.aquarea_direction'});
  assert.match(heating(c),/Prąd dziś\|10,[56]/);
});

test('Panasonic Aquarea: says whether it heats the home, the water, or waits', () => {
  assert.match(heating(cardWith(aquarea('Pump','heating'))),/Grzanie CO/);
  const water = cardWith(aquarea('Water','idle'));
  assert.equal(water.heatOn(),true); assert.match(heating(water),/Grzanie CWU/); assert.equal(water.heatFlowOn(),false);
  const idle = heating(cardWith(aquarea('Idle','idle')));
  assert.match(idle,/Czuwa/); assert.doesNotMatch(idle,/Grzanie C/);
  assert.match(heating(cardWith(aquarea('Pump','cooling'))),/Chłodzi/);
});

test('a lifetime counter with the same name in another integration is not taken for today', () => {
  const hass = aquarea(); for (const e of Object.values(hass.entities)) e.platform = 'aquarea';
  assert.equal((c=>(c.getModel(),c.heatPumpOn() && c.heatPumpEntity('energy_today')))(cardWith(hass)),null);
});
