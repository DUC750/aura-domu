// #89: zawory (valve.*) w pokoju: obszar z samymi zaworami nie jest pusty, otwórz/zamknij na dwa stuknięcia
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (entities) => {
  const hass = makeHass({areas:[{id:'garden',name:'Garden'}],entities});
  const calls = [];
  hass.callService = async (...a) => { calls.push(a); };
  const c = cardWith(hass,{});
  const html = {};
  c.setHTML = (k,v) => { html[k] = v; };
  c.ui.area = 'garden'; c.navigate = () => {};
  const render = () => { c.renderRoom(c.getModel().rooms); return html['#room-body'] || ''; };
  return {c, render, calls};
};
const zones = [
  {id:'valve.zone_1',name:'Zone 1',state:'closed',area:'garden',attrs:{device_class:'water',supported_features:3}},
  {id:'valve.zone_2',name:'Zone 2',state:'open',area:'garden',attrs:{device_class:'water',supported_features:3}},
];

test('area with only valves becomes a room with valve tiles', () => {
  const {c, render} = setup(zones);
  const room = c.getModel().roomsCfg.find(r=>r.id === 'garden');
  assert.ok(room, 'garden room exists');
  assert.equal(JSON.stringify(room.devices.map(d=>[d.type,d.entity])), JSON.stringify([['valve','valve.zone_1'],['valve','valve.zone_2']]));
  const body = render();
  assert.match(body, /data-act="valve" data-cmd="open_valve" data-id="valve\.zone_1" data-confirm="1"/);
  assert.match(body, /data-act="valve" data-cmd="close_valve" data-id="valve\.zone_2" data-confirm="1"/);
});

test('open valve tile is highlighted, closed one is not', () => {
  const {render} = setup(zones);
  const tiles = render().split('<article').slice(1);
  const z1 = tiles.find(t=>t.includes('valve.zone_1')), z2 = tiles.find(t=>t.includes('valve.zone_2'));
  assert.doesNotMatch(z1, /^ class="tile active"/);
  assert.match(z2, /^ class="tile active"/);
});

test('valve command is sent as valve.open_valve', async () => {
  const {c, calls} = setup(zones);
  await c.call('valve.zone_1','valve','open_valve',{entity_id:'valve.zone_1'},'x');
  assert.equal(JSON.stringify(calls[0]), JSON.stringify(['valve','open_valve',{entity_id:'valve.zone_1'}]));
});

test('valve that can only be opened has no Close button, unavailable valve is disabled', () => {
  const {render} = setup([
    {id:'valve.only_open',name:'Only open',state:'open',area:'garden',attrs:{supported_features:1}},
    {id:'valve.offline',name:'Offline',state:'unavailable',area:'garden'},
  ]);
  const body = render();
  assert.doesNotMatch(body, /data-id="valve\.only_open" data-confirm/);
  assert.match(body, /data-id="valve\.offline" data-confirm="1" aria-pressed="false" disabled/);
});

// #196: własna nazwa z ustawień urządzenia (Ustawienia → zawór → nazwa) jest na kafelku zaworu i w opisie pokoju
test('valve tile shows the name set in device settings (#196)', () => {
  const {c, render} = setup(zones);
  const empty = {v:1, entities:{}, rooms:{}, cameras:{}, energy:{}};
  c.store = {user:{...empty, entities:{'valve.zone_1':{name:'Front lawn'}}}, system:{...empty}, status:'local'};
  c.storeFor = c.localKey(); c.prefsCache = null; c.invalidate();
  const tiles = render().split('<article').slice(1);
  const z1 = tiles.find(t=>t.includes('valve.zone_1')), z2 = tiles.find(t=>t.includes('valve.zone_2'));
  assert.match(z1, /<\/svg>Front lawn<\/span>|>Front lawn</);
  assert.doesNotMatch(z1, />Zone 1</);
  assert.match(z2, />Zone 2</);
});
