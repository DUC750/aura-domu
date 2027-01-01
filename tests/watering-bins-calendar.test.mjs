// Garden watering tile, every waste calendar, self-sufficiency and the coming days below the month.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const text = html => String(html).replace(/<input[^>]*value="(\d+)"[^>]*>/g,'|$1 ').replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/[|\s]*\|[|\s]*/g,'|').replace(/\|−\|(\d+)\|min\|\+\|/g,'|$1 min|');
// Rain Bird as Home Assistant builds it: a device per zone below the controller
function garden({on = 0,rain = 'off',delay = '0',services = true,calendar = {},noArea = false} = {}) {
  const area = noArea ? null : 'o', P = 'rainbird';
  const hass = makeHass({language:'pl',areas:[{id:'o',name:'Ogród'}],devices:[{id:'ctl',area,name:'Rain Bird Controller'},...[1,2,3].map(n=>({id:`z${n}`,area,name:`Rain Bird Sprinkler ${n}`}))],entities:[
    ...[1,2,3].map(n=>({id:`switch.rain_bird_sprinkler_${n}`,name:`Rain Bird Sprinkler ${n}`,device:`z${n}`,platform:P,state:on === n ? 'on' : 'off',attrs:{zone:n}})),
    ...['a','b'].map(k=>({id:`button.rain_bird_controller_run_pgm_${k}`,name:`Rain Bird Controller Run PGM ${k.toUpperCase()}`,device:'ctl',platform:P,state:'unknown'})),
    {id:'binary_sensor.rain_bird_controller_rainsensor',name:'Rain Bird Controller Rainsensor',device:'ctl',platform:P,state:rain},
    {id:'number.rain_bird_controller_rain_delay',name:'Rain Bird Controller Rain delay',device:'ctl',platform:P,state:delay,attrs:{min:0,max:14,step:1,unit_of_measurement:'d'}},
    {id:'sensor.rain_bird_controller_raindelay',name:'Rain Bird Controller Raindelay',device:'ctl',platform:P,state:delay},
    {id:'calendar.rain_bird_controller',name:'Rain Bird Controller',device:'ctl',platform:P,state:'off',attrs:calendar},
  ]});
  for (const n of [1,2,3]) hass.devices[`z${n}`].via_device_id = 'ctl';
  hass.services = services ? {rainbird:{start_irrigation:{}}} : {};
  hass.sent = [];
  hass.callService = async (...a) => { hass.sent.push(plain(a.slice(0,3))); };
  return hass;
}
const tile = c => { const d = c.getModel().roomsCfg.flatMap(r=>r.devices || []); assert.equal(d.length,1); return c.deviceCard(d[0]); };
const wait = ms => new Promise(done=>setTimeout(done,ms));

test('watering: one tile for the controller, its zones are not lights or switches of the room', () => {
  const c = cardWith(garden()), html = tile(c), t = text(html);
  const room = c.getModel().roomsCfg[0];
  assert.deepEqual(Object.keys(plain(room)).filter(k=>['lights','sockets','sensors'].includes(k)),[]);
  assert.match(t,/\|Podlewanie\|Nie podlewa\|/); assert.match(t,/Czujnik deszczu\|Sucho/);
  assert.match(t,/Sekcja 1\|10 min\|Sekcja 2\|10 min\|Sekcja 3\|10 min/); assert.match(t,/Program A\|Program B/);
  assert.doesNotMatch(html,/watering-stop/);
});

test('watering: a zone runs for the chosen time, the choice is saved on the account', async () => {
  const hass = garden(), store = new Map(), c = cardWith(hass,{},{storage:store}); c.getModel();
  await c.wateringAct('watering-min','switch.rain_bird_sprinkler_2',1);
  await c.wateringAct('watering-zone','switch.rain_bird_sprinkler_2',0);
  assert.deepEqual(hass.sent,[['rainbird','start_irrigation',{entity_id:'switch.rain_bird_sprinkler_2',duration:11}]]);
  assert.match(text(tile(c)),/Sekcja 1\|10 min\|Sekcja 2\|11 min/);
});

test('watering: while a zone runs the tile says which, and a tap or Stop ends it', async () => {
  const hass = garden({on:2}), c = cardWith(hass), html = tile(c);
  assert.match(text(html),/\|Podlewa: Sekcja 2\|Podlewa od /); assert.match(html,/watering active/);
  await c.wateringAct('watering-stop','number.rain_bird_controller_rain_delay',0);
  await c.wateringAct('watering-zone','switch.rain_bird_sprinkler_2',0);
  assert.deepEqual(hass.sent,Array(2).fill(['switch','turn_off',{entity_id:'switch.rain_bird_sprinkler_2'}]));
});

test('watering: programs, confirmation, view only and a controller without timed start', async () => {
  const hass = garden(), c = cardWith(hass,{confirm_toggles:['switch.rain_bird_sprinkler_1']}); c.getModel(); c.toast = () => {};
  await c.wateringAct('watering-program','button.rain_bird_controller_run_pgm_b',0);
  await c.wateringAct('watering-zone','switch.rain_bird_sprinkler_1',0);
  assert.deepEqual(hass.sent,[['button','press',{entity_id:'button.rain_bird_controller_run_pgm_b'}]]);
  await c.wateringAct('watering-zone','switch.rain_bird_sprinkler_1',0);
  assert.equal(hass.sent.length,2);
  const ro = garden(), v = cardWith(ro); v.readOnly = () => true; v.getModel();
  await v.wateringAct('watering-zone','switch.rain_bird_sprinkler_1',0); await v.wateringAct('watering-delay','number.rain_bird_controller_rain_delay',1);
  assert.deepEqual(ro.sent,[]);
  const old = garden({services:false}), o = cardWith(old);
  assert.doesNotMatch(text(tile(o)),/Czas podlewania/);
  await o.wateringAct('watering-zone','switch.rain_bird_sprinkler_1',0);
  assert.deepEqual(old.sent,[['switch','turn_on',{entity_id:'switch.rain_bird_sprinkler_1'}]]);
});

test('watering: the pause in days is sent once after quick taps and stays in its range', async () => {
  const hass = garden({delay:'12'}), c = cardWith(hass); c.getModel();
  const id = 'number.rain_bird_controller_rain_delay';
  for (let i = 0; i < 4; i++) void c.wateringAct('watering-delay',id,1);
  assert.match(text(tile(c)),/Wstrzymaj podlewanie\|−\|14 dni/);
  await wait(760);
  assert.deepEqual(hass.sent,[['number','set_value',{entity_id:id,value:14}]]);
});

test('watering: rain and the next start from the calendar of the controller', () => {
  const day = new Date(Date.now() + 864e5).toLocaleDateString('en-CA');
  const t = text(tile(cardWith(garden({rain:'on',calendar:{message:'PGM A',start_time:`${day} 04:00:00`}}))));
  assert.match(t,/Czujnik deszczu\|Pada/); assert.match(t,/Następne podlewanie\|Jutro 04:00 · Program A/);
});

test('watering: an own name wins, a hidden controller has no tile, one without a room can be added', () => {
  const hass = garden(), c = cardWith(hass), was = c.prefs.bind(c);
  c.prefs = () => { const p = was(); return {...p,entities:{...p.entities,'switch.rain_bird_sprinkler_1':{name:'Trawnik'}}}; };
  assert.match(text(tile(c)),/Trawnik\|10 min\|Sekcja 2/);
  const free = cardWith(garden({noArea:true})); free.getModel();
  assert.match(text(free.customEntityTile('calendar.rain_bird_controller')),/Podlewanie\|Nie podlewa/);
  assert.doesNotMatch(free.customEntityTile('switch.rain_bird_sprinkler_1'),/water-zones/);
});

const ymd = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA');
function bins(calendars,prefs = {}) {
  const hass = makeHass({language:'pl',entities:calendars.map(([id,extra])=>({id,name:id,state:'off',platform:'waste_collection_schedule',...extra}))});
  const c = cardWith(hass); c.getModel(); const was = c.uiPrefs.bind(c); c.uiPrefs = () => ({...was(),...prefs});
  c.loadBinCalendar = () => {};
  c.give = list => { c.binCal = list.map(([binCal,n,summary])=>({binCal,summary,start:{date:ymd(n)},end:{date:ymd(n + 1)}})); c.binCalFor = c.binSource().calendars.join(','); return c.binCollections(); };
  return c;
}

test('bins: every Waste Collection Schedule calendar counts, bio in its own one too', () => {
  const c = bins([['calendar.odpady'],['calendar.odpady_bio'],['calendar.odpady_stare',{hidden:true}]]);
  assert.deepEqual(plain(c.binSource().calendars),['calendar.odpady','calendar.odpady_bio']);
  const list = c.give([['calendar.odpady',3,'Zmieszane'],['calendar.odpady_bio',3,'Bio'],['calendar.odpady_bio',9,'Choinki miejskie']]);
  assert.deepEqual(plain(list[0].bins.map(b=>b.name)).sort(),['Bio','Zmieszane']);
  assert.match(text(c.binParts(list).per),/Bio/);
  const one = bins([['calendar.odpady'],['calendar.odpady_bio']],{bins_calendar:['calendar.odpady']});
  assert.deepEqual(plain(one.binSource().calendars),['calendar.odpady']);
});

test('bins: two types with the same colour word stay two bins, the same type from two sources stays one', () => {
  const c = bins([['calendar.a'],['calendar.b']]), list = c.give([['calendar.a',2,'Szkło zielone'],['calendar.a',2,'Bio zielone'],['calendar.b',2,'Bio - zielone']]);
  assert.equal(list[0].bins.length,2);
  assert.equal((c.binParts(list).per.match(/class="bin-row[ "]/g) || []).length,2);
});

test('bins: a collection months away is still read', async () => {
  const c = bins([['calendar.odpady']]), urls = []; delete c.loadBinCalendar;
  c._hass.callApi = async (m,path) => { urls.push(path); return []; };
  await c.loadBinCalendar();
  const q = new URLSearchParams(urls[0].split('?')[1]);
  assert.ok((Date.parse(q.get('end')) - Date.parse(q.get('start'))) / 864e5 >= 180);
});

test('self-sufficiency: the share of today that did not come from the grid, only with an own source', () => {
  const c = cardWith(makeHass({language:'pl'})); c.getModel();
  const show = (src,day) => { c.energyNow = () => ({src:{grid:[{}],solar:[],battery:[],...src},home:500,grid:100}); c.energyToday = () => day; const x = c.energyFlowItems((g,l,v,rows)=>JSON.stringify([l,v,rows])).find(i=>i.key === 'flow:self'); return x && JSON.parse(x.html); };
  assert.deepEqual(show({solar:[{}]},{home:10,gridIn:2.5}).slice(1),['75%',[['Z własnych źródeł','7,5 kWh'],['Z sieci','2,5 kWh']]]);
  assert.equal(show({solar:[{}]},{home:4,gridIn:9})[1],'0%');
  assert.equal(show({},{home:10,gridIn:10}),undefined);
  assert.equal(show({solar:[{}]},{home:null,gridIn:2}),undefined);
});

test('calendar: the coming days below the month, off until chosen', () => {
  const c = cardWith(makeHass({language:'pl',entities:[{id:'calendar.dom',name:'Dom',state:'off'}]})); c.getModel();
  const was = c.uiPrefs.bind(c); let n; c.uiPrefs = () => ({...was(),cal_ahead:n}); c.loadCalendar = () => {};
  const fill = () => { c.calEvents = [['Urodziny',7],['Dentysta',2],['Wakacje',12]].map(([summary,d])=>({summary,start:{date:ymd(d)},end:{date:ymd(d + 1)},cal:{entity:'calendar.dom'},ci:0})); c.calFor = `calendar.dom|${c.calDays()}`; };
  fill(); assert.equal(c.calAheadHTML(),'');
  n = 7; fill();
  const t = text(c.calAheadHTML());
  assert.match(t,/Dentysta.*za 2 dni.*Urodziny.*za 7 dni/); assert.doesNotMatch(t,/Wakacje/);
  assert.doesNotMatch(c.calAheadHTML(ymd(7)),/Urodziny/);
  n = 14; assert.equal(c.calDays(),15);
});
