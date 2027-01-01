// Garden watering of every system: what starts a zone, what stops it, and the choice in Settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith,loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const text = html => String(html).replace(/<input[^>]*value="(\d+)"[^>]*>/g,'|$1 ').replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/[|\s]*\|[|\s]*/g,'|').replace(/\|−\|(\d+)\|min\|\+\|/g,'|$1 min|');
const svc = (domain,...names) => ({[domain]:Object.fromEntries(names.map(n=>[n,{}]))});
function make({devices = [{id:'ctl',name:'Garden'}],entities,services = {},ui = {},config = {},via = {},area = 'o'}) {
  const hass = makeHass({language:'pl',areas:[{id:'o',name:'Ogród'},{id:'t',name:'Taras'}],devices:devices.map(d=>({area,...d})),entities});
  for (const [id,to] of Object.entries(via)) hass.devices[id].via_device_id = to;
  hass.services = services; hass.sent = [];
  hass.callService = async (...a) => { hass.sent.push(plain(a.slice(0,3))); };
  const c = cardWith(hass,config), prefs = {entities:{},rooms:{},cameras:{},energy:{},ui};
  c.prefs = () => prefs; c.setPrefs = f => { f(prefs); c.model = null; }; c.queue = () => {}; c.toast = () => {};
  const tiles = () => c.getModel().roomsCfg.flatMap(r=>(r.devices || []).filter(d=>d.type === 'irrigation').map(d=>({room:r.name,html:c.deviceCard(d),d})));
  return {c,hass,prefs,tiles,act:(name,val,more = {})=>c.gardenAction(name,{dataset:{val,...more}})};
}
const P = (platform,list) => list.map(e=>({device:'ctl',platform,state:'off',...e}));

// [system, entities, services, zone, start call(s) for 10 minutes, entity that runs, stop call(s), names on the tile]
const SYSTEMS = {
  hydrawise:{devices:[{id:'ctl',name:'Controller'},{id:'z1',name:'Lawn'},{id:'z2',name:'Hedge'}],via:{z1:'ctl',z2:'ctl'},services:svc('hydrawise','start_watering'),
    entities:['lawn','hedge'].flatMap((n,i)=>P('hydrawise',[{id:`valve.${n}`,name:n === 'lawn' ? 'Lawn' : 'Hedge',state:'closed',attrs:{device_class:'water'}},{id:`switch.${n}_manual_watering`,tkey:'manual_watering'},{id:`switch.${n}_automatic_watering`,tkey:'auto_watering',state:'on'},
      {id:`binary_sensor.${n}_watering`,tkey:'watering',attrs:{device_class:'running'}}]).map(e=>({...e,device:`z${i + 1}`}))),
    zone:'valve.lawn',on:{'valve.lawn':'open'},start:[['hydrawise','start_watering',{entity_id:'binary_sensor.lawn_watering',duration:10}]],stop:[['valve','close_valve',{entity_id:'valve.lawn'}]],zones:2,names:/Lawn\|10 min/},
  rachio:{services:svc('rachio','start_watering'),entities:P('rachio',[{id:'switch.front',name:'Front',attrs:{'Zone number':2}},{id:'switch.back',name:'Back',attrs:{'Zone number':1}},{id:'switch.garden_standby',tkey:'standby'},{id:'switch.garden_rain_delay',tkey:'rain_delay'},
    {id:'switch.morning_schedule',name:'Morning Schedule',attrs:{Summary:'',Enabled:true,Duration:'20 minutes'}}]),
    zone:'switch.front',on:{'switch.front':'on'},start:[['rachio','start_watering',{entity_id:'switch.front',duration:10}]],stop:[['switch','turn_off',{entity_id:'switch.front'}]],zones:2,names:/Back\|10 min\|Front\|10 min\|Zaznacz sekcje\|Morning\|/},
  rainmachine:{services:svc('rainmachine','start_zone'),entities:P('rainmachine',[{id:'switch.garden_front',name:'Garden Front',attrs:{activity_type:'zones'}},{id:'switch.garden_front_enabled',category:'config',state:'on'},{id:'switch.garden_daily',name:'Garden Daily',attrs:{activity_type:'programs'}},{id:'switch.garden_freeze',tkey:'freeze_protect_enabled',category:'config'}]),
    zone:'switch.garden_front',on:{'switch.garden_front':'on'},start:[['rainmachine','start_zone',{entity_id:'switch.garden_front',zone_run_time:600}]],stop:[['switch','turn_off',{entity_id:'switch.garden_front'}]],zones:1,names:/Front\|10 min\|Zaznacz sekcje\|Daily\|/},
  opensprinkler:{services:svc('opensprinkler','run_station','run_program','stop'),entities:P('opensprinkler',[{id:'switch.os_enabled',state:'on',attrs:{opensprinkler_type:'controller'}},
    ...['front','back'].flatMap(n=>[{id:`binary_sensor.${n}_station_running`,name:`${n} Station Running`,attrs:{device_class:'running',opensprinkler_type:'station',is_master:false}},{id:`switch.${n}_station_enabled`,state:n === 'front' ? 'on' : 'off',attrs:{opensprinkler_type:'station'}}]),
    {id:'binary_sensor.pump_station_running',attrs:{device_class:'running',opensprinkler_type:'station',is_master:true}},{id:'binary_sensor.daily_program_running',name:'Daily Program Running',attrs:{device_class:'running',opensprinkler_type:'program'}}]),
    zone:'binary_sensor.front_station_running',on:{'binary_sensor.front_station_running':'on'},start:[['opensprinkler','run_station',{entity_id:'binary_sensor.front_station_running',run_seconds:600}]],tap:[['opensprinkler','stop',{entity_id:'binary_sensor.front_station_running'}]],stop:[['opensprinkler','stop',{entity_id:'switch.os_enabled'}]],zones:1,names:/front\|10 min\|Zaznacz sekcje\|Daily\|/},
  bhyve:{services:svc('bhyve','start_watering'),entities:P('bhyve',[{id:'valve.garden_front_zone',name:'Garden Front zone',state:'closed'},{id:'switch.garden_rain_delay',name:'Rain delay'},{id:'switch.garden_daily_program',name:'Daily program'}]),
    zone:'valve.garden_front_zone',on:{'valve.garden_front_zone':'open'},start:[['bhyve','start_watering',{entity_id:'valve.garden_front_zone',minutes:10}]],stop:[['valve','close_valve',{entity_id:'valve.garden_front_zone'}]],zones:1,names:/Front zone\|10 min/},
  gardena_smart_system:{services:svc('gardena_smart_system','valve_open'),entities:P('gardena_smart_system',[{id:'valve.garden_1',name:'Garden 1',state:'closed'}]),
    zone:'valve.garden_1',on:{'valve.garden_1':'open'},start:[['gardena_smart_system','valve_open',{entity_id:'valve.garden_1',duration:600}]],stop:[['valve','close_valve',{entity_id:'valve.garden_1'}]],zones:1,names:/10 min/},
  gardena_bluetooth:{entities:P('gardena_bluetooth',[{id:'valve.garden',name:'Garden',state:'closed'},{id:'number.garden_manual_watering_time',tkey:'manual_watering_time',state:'900'},{id:'number.garden_rain_pause',tkey:'rain_pause',state:'0',attrs:{unit_of_measurement:'min'}}]),
    zone:'valve.garden',on:{'valve.garden':'open'},start:[['number','set_value',{entity_id:'number.garden_manual_watering_time',value:600}],['valve','open_valve',{entity_id:'valve.garden'}]],stop:[['valve','close_valve',{entity_id:'valve.garden'}]],zones:1,names:/10 min/},
  irrigation_unlimited:{services:svc('irrigation_unlimited','manual_run','cancel'),entities:P('irrigation_unlimited',[{id:'binary_sensor.irrigation_unlimited_c1_m',attrs:{zone_count:1}},{id:'binary_sensor.irrigation_unlimited_c1_z1',name:'Front',attrs:{zone_id:'1'}}]),
    zone:'binary_sensor.irrigation_unlimited_c1_z1',on:{'binary_sensor.irrigation_unlimited_c1_z1':'on'},start:[['irrigation_unlimited','manual_run',{entity_id:'binary_sensor.irrigation_unlimited_c1_z1',time:'00:10:00'}]],stop:[['irrigation_unlimited','cancel',{entity_id:'binary_sensor.irrigation_unlimited_c1_z1'}]],zones:1,names:/Front\|10 min/},
};
for (const [name,s] of Object.entries(SYSTEMS)) test(`watering ${name}: one tile, a zone runs for the chosen time and stops`, async () => {
  const idle = make(s), list = idle.tiles();
  assert.equal(list.length,1);
  assert.equal(list[0].html.split(/data-act="watering-(?:tick|zone)"/).length - 1,s.zones);
  assert.match(text(list[0].html),s.names);
  assert.doesNotMatch(list[0].html,/dopóki jej nie zatrzymasz/);
  await idle.c.wateringAct('watering-zone',s.zone,0);
  assert.deepEqual(idle.hass.sent,s.start);
  const on = make({...s,entities:s.entities.map(e=>s.on[e.id] ? {...e,state:s.on[e.id]} : e)}), tile = on.tiles()[0];
  assert.match(tile.html,/watering active/);
  await on.c.wateringAct('watering-zone',s.zone,0);
  assert.deepEqual(on.hass.sent,s.tap || s.stop);
  on.hass.sent.length = 0;
  await on.c.wateringAct('watering-stop',tile.d.entity,0);
  assert.deepEqual(on.hass.sent,s.stop);
});

test('watering: settings of a controller are never a zone and cannot be chosen as one', () => {
  for (const [name,bad] of [['hydrawise','switch.lawn_automatic_watering'],['rachio','switch.garden_standby'],['rainmachine','switch.garden_front_enabled'],['opensprinkler','switch.front_station_enabled'],['bhyve','switch.garden_daily_program']]) {
    const {c,act} = make(SYSTEMS[name]); act('garden-add');
    const ids = c.gardenPickOptions('garden|own1|zones').options.map(o=>o[0]);
    assert.ok(ids.includes(SYSTEMS[name].zone),name); assert.ok(!ids.includes(bad),`${name}: ${bad}`);
  }
});

test('watering: a running program is stopped before its zone, and OpenSprinkler stops everything at once', async () => {
  const set = (s,ids) => s.entities.map(e=>ids.includes(e.id) ? {...e,state:'on'} : e);
  const r = make({...SYSTEMS.rainmachine,entities:set(SYSTEMS.rainmachine,['switch.garden_front','switch.garden_daily'])}); const t = r.tiles()[0];
  await r.c.wateringAct('watering-stop',t.d.entity,0);
  assert.deepEqual(r.hass.sent.map(x=>x[2].entity_id),['switch.garden_daily','switch.garden_front']);
  const o = make({...SYSTEMS.opensprinkler,entities:set(SYSTEMS.opensprinkler,['binary_sensor.front_station_running','binary_sensor.daily_program_running'])});
  await o.c.wateringAct('watering-stop',o.tiles()[0].d.entity,0);
  assert.deepEqual(o.hass.sent,[['opensprinkler','stop',{entity_id:'switch.os_enabled'}]]);
  const p = make(SYSTEMS.opensprinkler); p.c.getModel();
  await p.c.wateringAct('watering-program','binary_sensor.daily_program_running',0);
  assert.deepEqual(p.hass.sent,[['opensprinkler','run_program',{entity_id:'binary_sensor.daily_program_running'}]]);
});

const PLAIN = {devices:[{id:'v1',name:'Valve A'},{id:'v2',name:'Valve B'}],entities:[{id:'valve.a',name:'Zawór A',device:'v1',platform:'mqtt',state:'closed'},{id:'switch.b',name:'Zawór B',device:'v2',platform:'zha',state:'off'},
  {id:'valve.gas',name:'Gaz',platform:'mqtt',state:'open',attrs:{device_class:'gas'}},{id:'script.trawnik',name:'Trawnik 10 min',platform:'script',state:'off'},{id:'binary_sensor.deszcz',name:'Deszcz',state:'on',platform:'mqtt',attrs:{device_class:'moisture'}}]};
test('watering added in Settings: plain valves say they have no time and Stop closes every one', async () => {
  const {c,hass,prefs,tiles,act} = make(PLAIN);
  assert.equal(tiles().length,0); assert.match(text(c.gardenTile()),/Dodaj podlewanie/);
  act('garden-add');
  assert.match(text(c.gardenTile()),/Wybierz sekcje/);
  const zones = c.gardenPickOptions('garden|own1|zones');
  assert.ok(!zones.options.some(([id])=>id === 'valve.gas'));
  zones.save(['valve.a','switch.b']); c.gardenPickOptions('garden|own1|programs').save(['script.trawnik']); c.gardenPickOptions('garden|own1|rain').apply('binary_sensor.deszcz');
  c.gardenRename('own1',' Trawniki ');
  assert.deepEqual(plain(prefs.ui.watering),{own1:{zones:['valve.a','switch.b'],programs:['script.trawnik'],rain:'binary_sensor.deszcz',name:'Trawniki'}});
  const [t] = tiles(), shown = text(t.html);
  assert.equal(tiles().length,1); assert.equal(t.room,'Ogród');
  assert.match(shown,/\|Trawniki\|Nie podlewa\|/); assert.match(shown,/Pada/); assert.match(shown,/dopóki jej nie zatrzymasz/); assert.doesNotMatch(shown,/Czas podlewania|10 min\|Zawór/);
  await c.wateringAct('watering-zone','valve.a',0); await c.wateringAct('watering-zone','switch.b',0); await c.wateringAct('watering-program','script.trawnik',0);
  assert.deepEqual(hass.sent,[['valve','open_valve',{entity_id:'valve.a'}],['switch','turn_on',{entity_id:'switch.b'}],['script','turn_on',{entity_id:'script.trawnik'}]]);
  const run = make({...PLAIN,ui:plain(prefs.ui),entities:PLAIN.entities.map(e=>({...e,state:{'valve.a':'open','switch.b':'on','script.trawnik':'on'}[e.id] || e.state}))});
  await run.c.wateringAct('watering-stop',run.tiles()[0].d.entity,0);
  assert.deepEqual(run.hass.sent,[['script','turn_off',{entity_id:'script.trawnik'}],['valve','close_valve',{entity_id:'valve.a'}],['switch','turn_off',{entity_id:'switch.b'}]]);
});

test('watering added in Settings: order, room, hide, reset and remove', () => {
  const s = SYSTEMS.rachio, {c,prefs,tiles,act} = make(s);
  act('garden-move','d:ctl',{id:'switch.front',dir:'-1'});
  assert.match(text(tiles()[0].html),/Front\|10 min\|Back/);
  c.gardenPickOptions('garden|d:ctl|room').apply('t');
  assert.deepEqual(plain(tiles().map(t=>t.room)),['Taras']);
  assert.match(text(c.gardenTile()),/Znalezione samo, z Twoimi zmianami/);
  act('garden-reset','d:ctl'); assert.equal(prefs.ui.watering,undefined); assert.deepEqual(plain(tiles().map(t=>t.room)),['Ogród']);
  act('garden-hide','d:ctl'); assert.equal(tiles().length,0);
  assert.ok(!c.row('switch.front').watering,'the zones are ordinary switches again');
  act('garden-hide','d:ctl'); assert.equal(tiles().length,1);
  act('garden-add'); c.gardenPickOptions('garden|own1|zones').save(['switch.front','switch.back']); c.gardenPickOptions('garden|own1|programs').save(['switch.morning_schedule']);
  assert.equal(tiles().length,1,'the same zones are not on two tiles');
  act('garden-del','own1'); assert.equal(tiles().length,1); assert.equal(prefs.ui.watering,undefined);
});

test('watering added in Settings also appears in rooms written in YAML', () => {
  const {c,tiles} = make({...PLAIN,config:{rooms:[{id:'dzialka',name:'Działka'}]},ui:{watering:{own1:{zones:['valve.a']}}}});
  assert.equal(tiles().length,0); assert.match(text(c.gardenTile()),/Wybierz pokój, w którym/);
  c.gardenPickOptions('garden|own1|room').apply('dzialka');
  assert.deepEqual(plain(tiles().map(t=>t.room)),['Działka']); assert.doesNotMatch(text(c.gardenTile()),/Wybierz pokój, w którym/);
});

test('watering: the next start is taken from a zone or its sensor', () => {
  const at = new Date(Date.now() + 2 * 36e5).toISOString(), h = SYSTEMS.hydrawise;
  const sensor = make({...h,entities:[...h.entities,...P('hydrawise',[{id:'sensor.hedge_next_cycle',tkey:'next_cycle',state:at,attrs:{device_class:'timestamp'}}]).map(e=>({...e,device:'z2'}))]});
  assert.match(text(sensor.tiles()[0].html),/Następne podlewanie\|[^|]+ · Hedge/);
  const b = SYSTEMS.bhyve, own = make({...b,entities:b.entities.map(e=>e.id.startsWith('valve') ? {...e,attrs:{next_start_time:at}} : e)});
  assert.match(text(own.tiles()[0].html),/Następne podlewanie\|[^|]+ · Front zone/);
});

// the controller hangs in the garage, its zones are in the garden
const split = (zoneAreas,ctl = 't') => {
  const hass = makeHass({language:'pl',areas:[{id:'o',name:'Ogród'},{id:'t',name:'Garaż'}],
    devices:[{id:'ctl',name:'Rain Bird',area:ctl},...zoneAreas.map((area,i)=>({id:`z${i + 1}`,name:`Zone ${i + 1}`,area}))],
    entities:[{device:'ctl',platform:'rainbird',id:'number.rain_delay',state:'0'},{device:'ctl',platform:'rainbird',id:'binary_sensor.rain',state:'off'},
      ...zoneAreas.map((_,i)=>({device:`z${i + 1}`,platform:'rainbird',id:`switch.zone_${i + 1}`,name:`Zone ${i + 1}`,state:'off',attrs:{zone:i + 1}}))]});
  zoneAreas.forEach((_,i)=>{ hass.devices[`z${i + 1}`].via_device_id = 'ctl'; });
  return cardWith(hass).getModel().roomsCfg.flatMap(r=>(r.devices || []).filter(d=>d.type === 'irrigation').map(()=>r.name));
};
test('watering is in the room of its zones, not where the controller hangs', () => {
  assert.deepEqual(plain(split(['o','o'])),['Ogród']);
  assert.deepEqual(plain(split(['t','o','o'])),['Ogród']);
  assert.deepEqual(plain(split([null,null])),['Garaż']);
  assert.deepEqual(plain(split(['o',null],null)),['Ogród']);
});

test('watering: a zone or a program added to a controller found by Aura works, and a removed one is a switch again', async () => {
  const s = SYSTEMS.rachio, entities = [...s.entities,{id:'valve.patio',name:'Patio',platform:'mqtt',device:'v',state:'closed'},{id:'script.evening',name:'Wieczór',platform:'script',state:'off'}];
  const {c,hass,tiles} = make({...s,devices:[{id:'ctl',name:'Garden'},{id:'v',name:'Patio'}],entities});
  tiles();
  c.gardenPickOptions('garden|d:ctl|zones').save(['switch.front','valve.patio']);
  c.gardenPickOptions('garden|d:ctl|programs').save(['switch.morning_schedule','script.evening']);
  assert.equal(tiles().length,1); assert.match(text(tiles()[0].html),/Patio/);
  await c.wateringAct('watering-zone','valve.patio',0); await c.wateringAct('watering-program','script.evening',0);
  assert.deepEqual(hass.sent,[['valve','open_valve',{entity_id:'valve.patio'}],['script','turn_on',{entity_id:'script.evening'}]]);
  assert.ok(c.row('valve.patio').watering,'not a second tile in the room');
  assert.ok(!c.row('switch.back').watering,'the removed zone is an ordinary switch');
  // only own zones: still the watering tile, in the room of the zone
  c.gardenPickOptions('garden|d:ctl|zones').save(['valve.patio']);
  assert.equal(tiles().length,1); assert.match(tiles()[0].html,/class="tile[^"]*watering/);
  assert.doesNotMatch(text(c.gardenTile()),/Wybierz pokój, w którym/);
});

test('watering: a zone moved to another controller is only on that tile', () => {
  const list = d => [1,2].map(n=>({id:`switch.${d}_${n}`,name:`${d} ${n}`,device:d,platform:'rachio',state:'off',attrs:{'Zone number':n}}));
  const {c,tiles} = make({devices:[{id:'a',name:'A'},{id:'b',name:'B'}],entities:[...list('a'),...list('b')],services:svc('rachio','start_watering'),ui:{watering:{'d:b':{zones:['switch.b_1','switch.b_2','switch.a_2']}}}});
  assert.deepEqual(plain(tiles().map(t=>t.html.split(/data-act="watering-(?:tick|zone)"/).length - 1)).sort(),[1,3]);
  assert.equal(c.row('switch.a_2').watering,'d:b');
});

test('watering Irrigation Unlimited: one tile for each controller, although every zone is its own device', () => {
  const ent = (c,z) => ({id:`binary_sensor.irrigation_unlimited_c${c}_${z ? `z${z}` : 'm'}`,name:z ? `Zone ${c}.${z}` : `Controller ${c}`,device:`c${c}${z || ''}`,platform:'irrigation_unlimited',state:'off',attrs:z ? {zone_id:String(z),index:z - 1} : {zone_count:3,index:c - 1}});
  const all = [ent(1),ent(1,1),ent(1,2),ent(1,3),ent(2),ent(2,1)], devices = all.map(e=>({id:e.device,name:e.name}));
  const count = entities => plain(make({devices,entities,services:svc('irrigation_unlimited','manual_run','cancel')}).tiles().map(t=>t.html.split(/data-act="watering-(?:tick|zone)"/).length - 1)).sort();
  assert.deepEqual(count(all),[1,3]);
  // names changed in Home Assistant
  assert.deepEqual(count(all.slice(0,4).map(e=>e.device === 'c11' ? {...e,id:'binary_sensor.lawn'} : e)),[3]);
});

test('watering Gardena Bluetooth: the time is sent in the unit chosen in Home Assistant', async () => {
  const s = SYSTEMS.gardena_bluetooth;
  const send = async unit => { const x = make({...s,entities:s.entities.map(e=>e.tkey === 'manual_watering_time' ? {...e,attrs:{unit_of_measurement:unit}} : e)}), html = x.tiles()[0].html; await x.c.wateringAct('watering-zone','valve.garden',0); return [x.hass.sent[0],html]; };
  assert.equal((await send('s'))[0][2].value,600);
  assert.equal((await send('min'))[0][2].value,10);
  assert.ok(Math.abs((await send('h'))[0][2].value - 1 / 6) < 1e-9);
  // an unknown unit: no time is promised
  assert.match(text((await send('d'))[1]),/dopóki jej nie zatrzymasz/);
});

// Rain Bird: two zones, one may be running
const bird = (on = {}) => ({services:svc('rainbird','start_irrigation'),entities:P('rainbird',[1,2].map(n=>({id:`switch.z_${n}`,name:`Rain Bird Sprinkler ${n}`,attrs:{zone:n},...(on[n] ? {state:'on'} : {})})))});
test('watering: every zone has its own minutes on the tile, typed or changed by one', async () => {
  const {c,hass,prefs,tiles} = make(bird()), html = () => text(tiles()[0].html), said = []; c.toast = t => said.push(t);
  const type = (id,value) => { const input = {dataset:{gardenTime:'d:ctl',id},value}; c.saveGardenTime(input); return input.value; };
  tiles(); type('switch.z_1','23');
  assert.deepEqual(plain(prefs.ui.watering),{'d:ctl':{times:{'switch.z_1':23}}});
  assert.match(html(),/Sekcja 1\|23 min\|Sekcja 2\|10 min/);
  await c.wateringAct('watering-min','switch.z_2',1);
  assert.match(html(),/Sekcja 1\|23 min\|Sekcja 2\|11 min/);
  for (const bad of ['0','181','abc','2.5','-3','']) assert.equal(type('switch.z_1',bad),23,bad);
  assert.equal(said.length,6);
  type('switch.z_2','1'); await c.wateringAct('watering-min','switch.z_2',-1); assert.match(html(),/Sekcja 2\|1 min/);
  type('switch.z_2','180'); await c.wateringAct('watering-min','switch.z_2',1); assert.match(html(),/Sekcja 2\|180 min/);
  assert.deepEqual(hass.sent,[]);
});

// two ticked zones: Home Assistant gets one script, and Aura gives it the zones in the order of the tile
const QUEUE = 'script.aura_domu_watering_d_ctl';
function queue(more = {}) {
  const m = make({...bird(),...more}), {c,hass} = m; hass.api = []; hass.user = {...hass.user,is_admin:true};
  hass.callApi = async (...a) => { hass.api.push(plain(a)); hass.states[QUEUE] = {entity_id:QUEUE,state:'off',attributes:{},last_changed:new Date().toISOString()}; };
  m.entity = m.tiles()[0].d.entity; m.go = act => c.wateringAct(`watering-${act}`,m.entity,0);
  return m;
}
test('watering: nothing ticked starts nothing, one ticked zone needs no script', async () => {
  const {c,hass,tiles,go} = queue();
  assert.match(tiles()[0].html,/data-act="watering-start"[^>]*disabled/); assert.match(text(tiles()[0].html),/Zaznacz sekcje/);
  await go('start'); assert.deepEqual(hass.sent,[]);
  await c.wateringAct('watering-tick','switch.z_2',0);
  assert.match(text(tiles()[0].html),/Start · 1 sekcja · 10 min/);
  await go('start');
  assert.deepEqual(hass.sent,[['rainbird','start_irrigation',{entity_id:'switch.z_2',duration:10}]]); assert.deepEqual(hass.api,[]);
});

test('watering: ticked zones run one after another in a script of Home Assistant', async () => {
  const {c,hass,prefs,tiles,go} = queue();
  prefs.ui.watering = {'d:ctl':{times:{'switch.z_1':20}}}; c.model = null; tiles();
  for (const z of ['switch.z_2','switch.z_1']) await c.wateringAct('watering-tick',z,0);
  assert.match(text(tiles()[0].html),/Start · 2 sekcje · 30 min/);
  await go('start');
  assert.equal(hass.api.length,1); const [method,path,cfg] = hass.api[0];
  assert.deepEqual([method,path],['POST','config/script/config/aura_domu_watering_d_ctl']);
  assert.equal(cfg.mode,'single'); assert.match(JSON.stringify(cfg),/step\.minutes \* 60/);
  const step = (zone,minutes) => ({zone,minutes,sure:true,calls:[{action:'rainbird.start_irrigation',data:{entity_id:zone,duration:minutes}}]});
  assert.deepEqual(hass.sent,[['script','turn_on',{entity_id:QUEUE,variables:{steps:[step('switch.z_1',20),step('switch.z_2',10)]}}]]);
  // the first zone runs, the second waits
  hass.states[QUEUE].state = 'on'; hass.states['switch.z_1'] = {...hass.states['switch.z_1'],state:'on',last_changed:new Date().toISOString()}; c.model = null;
  const html = tiles()[0].html, t = text(html);
  assert.match(t,/Sekcja 1\|Podlewa\|/); assert.match(t,/Sekcja 2\|Czeka · 10 min/); assert.match(html,/watering active/); assert.match(html,/data-water-end/);
  assert.doesNotMatch(html,/watering-start|data-garden-time/);
  hass.sent.length = 0; await go('start'); assert.deepEqual(hass.sent,[],'not twice');
  await go('stop');
  assert.deepEqual(hass.sent,[['script','turn_off',{entity_id:QUEUE}],['switch','turn_off',{entity_id:'switch.z_1'}]]);
  assert.deepEqual(plain(c.wateringRuns()),{});
  // between two zones nothing is on, and Stop still works
  hass.states['switch.z_1'].state = 'off'; c.model = null; assert.match(text(tiles()[0].html),/Następna sekcja za chwilę/); assert.match(tiles()[0].html,/watering-stop/);
  // the script is there already: it is not saved again, so a user without admin rights can start it
  hass.states[QUEUE].state = 'off'; hass.user = {...hass.user,is_admin:false}; hass.sent.length = 0; c.model = null; tiles();
  await go('start'); assert.equal(hass.api.length,1); assert.equal(hass.sent[0][1],'turn_on');
});

test('watering: several zones without the script need an administrator, and a refused save starts nothing', async () => {
  for (const admin of [false,true]) {
    const {c,hass,go} = queue(), said = []; c.toast = t => said.push(t); hass.user.is_admin = admin;
    hass.callApi = async () => { throw new Error('no'); };
    for (const z of ['switch.z_1','switch.z_2']) await c.wateringAct('watering-tick',z,0);
    await go('start');
    assert.deepEqual(hass.sent,[]); assert.equal(said.length,1); assert.match(said[0],admin ? /kolejki/ : /administrator/); assert.equal(c.pending.size,0);
  }
});

test('watering: a Home Assistant that saves the script but does not load scripts says what to add', async () => {
  const {c,hass,go} = queue(), said = []; c.toast = t => said.push(t); hass.callApi = async () => ({result:'ok'});
  c.constructor.constructor('globalThis.setTimeout = f => { f(); return 0; }')();
  for (const z of ['switch.z_1','switch.z_2']) await c.wateringAct('watering-tick',z,0);
  await go('start');
  assert.deepEqual(hass.sent,[]); assert.equal(said.length,1); assert.match(said[0],/script: !include scripts\.yaml/); assert.equal(c.pending.size,0);
});

test('watering: the panel in Settings hides the tile with words and keeps the sensors folded', () => {
  const {c,act} = make(bird()); c.getModel(); act('garden-fold','d:ctl');
  const t = text(c.gardenTile());
  assert.match(t,/Ukryj kafelek/); assert.match(t,/Pokój, czujniki i wybór sekcji/); assert.doesNotMatch(t,/Czujnik deszczu\|/); assert.doesNotMatch(c.gardenTile(),/data-garden-time/);
  act('garden-more','d:ctl'); assert.match(text(c.gardenTile()),/Czujnik deszczu\|/);
  act('garden-hide','d:ctl'); assert.match(text(c.gardenTile()),/Kafelek jest ukryty w pokoju\|Pokaż kafelek/);
});

test('watering: only real times of zones are saved', () => {
  const {c} = make(bird()), {run} = loadCard();
  assert.ok(c);
  const out = JSON.parse(run(`JSON.stringify(cleanWatering({'d:ctl':{times:{'switch.z_1':20,'switch.z_2':181,'<x>':10,'switch.z_3':'10'}},'d:b':{times:{}}}))`));
  assert.deepEqual(out,{'d:ctl':{times:{'switch.z_1':20}}});
});

test('watering: a zone started in Aura counts down, one started elsewhere does not guess', async () => {
  const end = (c,id) => { const spec = c.wateringOf(id); return c.wateringEnd(spec,c.row(id)); };
  const {c,hass,tiles} = make(bird()), ago = ms => new Date(Date.now() - ms).toISOString();
  await c.wateringAct('watering-zone','switch.z_1',0);
  const on = since => { hass.states['switch.z_1'] = {...hass.states['switch.z_1'],state:'on',last_changed:since,last_updated:since}; c.model = null; c.getModel(); };
  on(ago(0));
  const left = end(c,'switch.z_1');
  assert.ok(Math.abs(left.end - Date.now() - 600000) < 5000); assert.equal(left.total,600000);
  assert.match(tiles()[0].html,/data-water-end="\d+"/);
  c.waterRuns['switch.z_1'].at -= 3600000;
  assert.equal(end(c,'switch.z_1'),null,'an old start does not count');
  c.waterRuns['switch.z_1'].at = Date.now();
  on(ago(1800000));
  assert.equal(end(c,'switch.z_1'),null,'this run began before the tap in Aura');
  assert.doesNotMatch(tiles()[0].html,/data-water-end/); assert.match(text(tiles()[0].html),/Podlewa od /);
  on(ago(0)); await c.wateringAct('watering-stop',tiles()[0].d.entity,0);
  assert.equal(c.waterRuns['switch.z_1'],undefined,'stopped: nothing to count');
});

test('watering: a refused start leaves no countdown', async () => {
  const {c,hass} = make(bird());
  hass.callService = async () => { throw new Error('busy'); };
  await c.wateringAct('watering-zone','switch.z_1',0);
  assert.equal(c.wateringRuns()['switch.z_1'],undefined);
});

test('watering: the end comes from the integration when it gives one', () => {
  const now = Date.now(), iso = ms => new Date(now + ms).toISOString();
  const left = (s,attrs,more = []) => {
    const {c,hass} = make({...s,entities:[...s.entities.map(e=>e.id === s.zone ? {...e,state:s.on[e.id],attrs:{...e.attrs,...attrs}} : e),...more]});
    hass.states[s.zone].last_changed = iso(-120000); hass.states[s.zone].last_updated = iso(-10000);
    const spec = c.getModel() && c.wateringOf(s.zone), e = c.wateringEnd(spec,c.row(s.zone));
    return e && Math.round((e.end - now) / 1000);
  };
  assert.equal(left(SYSTEMS.irrigation_unlimited,{time_remaining:'0:05:10'}),300);
  assert.equal(left(SYSTEMS.rainmachine,{status:'Running',remaining:310}),300);
  assert.equal(left(SYSTEMS.rainmachine,{status:'Queued',remaining:310}),null,'a zone that waits is not counted');
  assert.equal(left(SYSTEMS.bhyve,{current_runtime:7,started_watering_station_at:iso(-120000)}),300);
  assert.equal(left(SYSTEMS.gardena_bluetooth,{},P('gardena_bluetooth',[{id:'sensor.garden_left',tkey:'remaining_open_timestamp',state:iso(300000),attrs:{device_class:'timestamp'}}])),300);
  assert.equal(left(SYSTEMS.rachio,{}),null);
});

test('watering: the clock on the tile', () => {
  const {c} = make(bird()), now = Date.now();
  const node = data => ({dataset:data,textContent:'',nextElementSibling:{matches:()=>true,hidden:false,firstElementChild:{style:{}}}});
  const a = node({waterSince:String(now - 60000),waterEnd:String(now + 299500),waterTotal:'600000'}), b = node({waterSince:String(now - 60000),waterEnd:String(now + 3725000),waterTotal:'7200000',waterShort:''}), d = node({waterSince:String(now - 7 * 60000 - 500)}), e = node({waterSince:String(now - 60000),waterEnd:String(now - 1),waterTotal:'600000'});
  Object.defineProperty(c,'shadowRoot',{value:{querySelectorAll:()=>[a,b,d,e]},configurable:true});
  c.syncWaterTime();
  assert.equal(a.textContent,'Zostało 5:00'); assert.match(a.nextElementSibling.firstElementChild.style.width,/^50/);
  assert.match(b.textContent,/^Zatrzymaj · 1:02:0[45]$/);
  assert.match(d.textContent,/^Podlewa od .+ · 7 min$/); assert.equal(d.nextElementSibling.hidden,true);
  assert.match(e.textContent,/^Podlewa od /);
});

test('watering: a name given to the controller in 0.42 is shown in Settings and can be changed there', () => {
  const s = bird(), {c,prefs,tiles} = make({...s,entities:[...s.entities,...P('rainbird',[{id:'number.ctl_rain_delay',name:'Rain delay',state:'0'}])]});
  prefs.entities['number.ctl_rain_delay'] = {name:'Trawnik 3'}; c.model = null;
  assert.match(text(tiles()[0].html),/\|Trawnik 3\|/); assert.equal(c.gardenList()[0].name,'Trawnik 3');
  c.gardenRename('d:ctl','Podlewanie');
  assert.deepEqual(plain(prefs.entities),{}); assert.match(text(tiles()[0].html),/\|Podlewanie\|/);
  prefs.entities['number.ctl_rain_delay'] = {name:'Trawnik 3',hidden:false}; c.model = null; c.getModel();
  c.gardenRename('d:ctl','Ogród');
  assert.match(text(tiles()[0].html),/\|Ogród\|/); assert.deepEqual(plain(prefs.entities['number.ctl_rain_delay']),{hidden:false});
});

test('watering: a tap on the minutes only puts the cursor there', () => {
  const {c,hass,tiles} = make(bird()); tiles(); c.editMode = false; c.ui.page = 'room';
  let opened = 0; c.openEditor = c.openDetails = c.moreInfo = () => { opened++; };
  const input = {dataset:{id:'switch.z_1',gardenTime:'d:ctl'},matches:()=>false,closest:s=>s.includes('[data-id]') ? input : null};
  c.click({target:input,preventDefault() {},stopPropagation() {},detail:1,composedPath:()=>[input]});
  assert.equal(opened,0); assert.deepEqual(hass.sent,[]);
});

test('watering added in Settings: the choices stay open until they are folded', () => {
  const {c,act} = make({entities:[{id:'valve.lawn',name:'Lawn',state:'closed',device:'ctl',attrs:{device_class:'water'}}]}); c.getModel();
  act('garden-add'); c.gardenPickOptions('garden|own1|zones').save(['valve.lawn']);
  assert.match(c.gardenTile(),/garden\|own1\|room/);
  act('garden-more','own1'); assert.doesNotMatch(c.gardenTile(),/garden\|own1\|room/);
});

test('watering added in Settings: a switch of the controller can be a program (#509)', async () => {
  const id = x => `switch.irrigation_controller_program_${x}`, zone = n => `valve.irrigation_controller_zone_${n}`;
  const {c,hass,act,tiles} = make({entities:[...[1,2].map(n=>({id:zone(n),name:`Zone ${n}`,state:'closed',device:'ctl',attrs:{device_class:'water'}})),...['a','b'].map(x=>({id:id(x),name:`Program ${x.toUpperCase()}`,state:'off',device:'ctl'}))]}); c.getModel();
  const pick = role => c.gardenPickOptions(`garden|own1|${role}`), ids = role => pick(role).options.map(o=>o[0]);
  act('garden-add'); pick('zones').save([zone(1),zone(2)]);
  assert.ok(ids('programs').includes(id('a')));
  pick('programs').save([id('a')]);
  assert.ok(!ids('zones').includes(id('a')),'a program is not offered as a zone'); assert.ok(!ids('programs').includes(zone(1)));
  c.model = null;
  const tile = () => tiles().find(t=>t.html.includes('watering-program'));
  assert.match(text(tile().html),/Program A/);
  await c.wateringAct('watering-program',id('a'),0);
  assert.deepEqual(hass.sent.at(-1),['switch','turn_on',{entity_id:id('a')}]);
  hass.states[id('a')].state = 'on'; c.model = null;
  assert.match(text(tile().html),/Podlewa: Program A/);
  await c.wateringAct('watering-stop',tile().d.entity,0);
  assert.deepEqual(hass.sent.at(-1),['switch','turn_off',{entity_id:id('a')}]);
});
