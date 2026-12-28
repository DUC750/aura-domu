// #390: heating inside the Climate tab (one tab when both are visible), two tabs on request, nothing shown twice, nothing lost
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const areas = [{id:'living', name:'Living', floor:'ground'}, {id:'kids', name:'Kids', floor:'up'}, {id:'bed', name:'Bedroom', floor:'up'}, {id:'bath', name:'Bathroom', floor:'up'}];
const trv = (id, area, action = 'idle', attrs = {}, state = 'heat') => ({id, area, state, attrs:{hvac_modes:['off','heat'], hvac_action:action, current_temperature:20, temperature:21, ...attrs}});
const ac = (action = 'cooling', state = 'cool') => ({id:'climate.ac', area:'bed', state, name:'AC', attrs:{hvac_modes:['off','cool','heat','dry','fan_only'], hvac_action:action, current_temperature:24, temperature:22, supported_features:385}});
const bath = {id:'sensor.bath_temperature', area:'bath', state:'23', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}};
const rooms = [{id:'living', name:'Living', floor:'Ground', climate:[{entity:'climate.living'}]}, {id:'kids', name:'Kids', floor:'Up', climate:[{entity:'climate.kids'}]}, {id:'bed', name:'Bedroom', floor:'Up', climate:[{entity:'climate.ac'}]}, {id:'bath', name:'Bathroom', floor:'Up', temperature:'sensor.bath_temperature'}];
const heating_page = {source:'climate.living', rooms:[{name:'Living', climate:'climate.living'}, {name:'Kids', climate:'climate.kids'}]};
function setup({living = trv('climate.living','living','heating'), kids = trv('climate.kids','kids'), cool = ac(), extra = [], config = {}, phone = false} = {}) {
  const c = cardWith(makeHass({language:'en', areas, entities:[living, kids, cool, bath, ...extra].filter(Boolean)}), {rooms, heating_page, ...config});
  const out = {}, scenes = {};
  c.setHTML = (sel, html) => { out[sel] = html; };
  c.renderPageScene = (key, label, value, note, chips, active) => { scenes[key] = {value, note, chips:chips.map(x => x[1]).filter(Boolean), active}; };
  c.queue = () => {}; c.toast = () => {};
  c.climPhone = () => phone;
  c.ui.page = 'climate';
  return {c, scenes, draw:() => { c.renderClimate(c.getModel().rooms.filter(r => r.id !== '__unassigned')); return out['#climate-body']; }};
}
const count = (html, re) => (html.match(re) || []).length;

test('one tab only when both are visible; Settings win over YAML; a hidden tab keeps everything as before', () => {
  const {c} = setup();
  assert.equal(c.heatInClimate(), true);
  assert.equal(c.tabLabel('climate'), 'Climate');
  c.setPrefs(q => { q.ui.heating_tab = true; });
  assert.equal(c.heatInClimate(), false);
  assert.notEqual(c.tabLabel('climate'), 'Climate');
  assert.equal(setup({config:{heating_page:{...heating_page, own_tab:true}}}).c.heatInClimate(), false);
  const yaml = setup({config:{heating_page:{...heating_page, own_tab:true}}}).c;
  yaml.setPrefs(q => { q.ui.heating_tab = false; });
  assert.equal(yaml.heatInClimate(), true);
  for (const tab of ['climate','heating']) assert.equal(setup({config:{hidden_tabs:[tab]}}).c.heatInClimate(), false, tab);
  assert.equal(cardWith(makeHass({entities:[ac()]}), {}).heatInClimate(), false, 'air conditioning only');
});

test('without air conditioning Climate was already left out of the menu: Heating stays one tab, as before', () => {
  const {c} = setup({cool:null});
  assert.equal(c.tabVisible('climate'), false);
  assert.equal(c.heatInClimate(), false);
});

test('a custom name of the Climate tab stays', () => {
  const {c} = setup();
  c.setPrefs(q => { q.ui.tab_names = {climate:'Warmth'}; });
  assert.equal(c.tabLabel('climate'), 'Warmth');
});

test('fixed order, floors, every thermostat once, no link to the Heating tab', () => {
  const html = setup().draw();
  const at = ['>Ground<','climate.living','>Up<','climate.kids','data-room="bath"','climate.ac','class="clim-heat','heat-mode'].map(x => html.indexOf(x));
  assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), String(at));
  for (const id of ['climate.living','climate.kids','climate.ac']) assert.equal(count(html, new RegExp(`data-act="temp" data-step="1" data-id="${id}"`, 'g')), 1, id);
  assert.doesNotMatch(html, /heat-link/);
  assert.doesNotMatch(html, /data-room="(living|kids)"/);
});

test('two tabs: Climate is as before', () => {
  const x = setup(); x.c.setPrefs(q => { q.ui.heating_tab = true; });
  const html = x.draw();
  assert.match(html, /heat-link/); assert.match(html, /data-room="living"/);
  assert.doesNotMatch(html, /clim-heat|clim-note|clim-row/);
});

test('header: who heats and cools, each room once; standby; no reading', () => {
  let x = setup(); x.draw();
  assert.deepEqual([...x.scenes.climate.chips], ['Heating: Living', 'Cooling: Bedroom']);
  x = setup({living:trv('climate.living','living'), cool:ac('off','off')}); x.draw();
  assert.deepEqual([...x.scenes.climate.chips], ['Standby']); assert.equal(x.scenes.climate.active, false);
  x = setup({living:trv('climate.living','living','idle',{},'unavailable'), cool:ac('off','off')}); x.draw();
  assert.ok(x.scenes.climate.chips.some(t => /1$/.test(t)), String(x.scenes.climate.chips));
});

test('an idle floor circuit is not counted as heating, a working one is, together with the radiator once', () => {
  const floor = action => ({config:{heating_page:{...heating_page, rooms:[{name:'Living', climate:'climate.living', floor_climate:'climate.floor'}]}, rooms:[{...rooms[0], climate:[{entity:'climate.living'},{entity:'climate.floor'}]}]}, cool:null, extra:[trv('climate.floor','living',action)]});
  let {c} = setup({...floor('idle'), living:trv('climate.living','living')});
  assert.equal(c.climateNow([]).heat.length, 0);
  ({c} = setup(floor('heating')));
  assert.equal(c.climateNow([]).heat.length, 1);
});

test('drawing: heating, also during a break of the boiler; air conditioner when heating is off and it cools; own choice wins', () => {
  assert.equal(setup({living:trv('climate.living','living')}).c.climateArt(true), 'heating');
  const off = setup({living:trv('climate.living','living','off',{},'off'), kids:trv('climate.kids','kids','off',{},'off')}).c;
  assert.equal(off.climateArt(true), 'climate');
  assert.equal(off.climateArt(false), 'heating');
  off.setPrefs(q => { q.ui.climate_art = 'heating'; });
  assert.equal(off.climateArt(true), 'heating');
  assert.equal(setup({living:trv('climate.living','living','off',{},'unavailable'), kids:trv('climate.kids','kids','off',{},'off')}).c.climateArt(true), 'heating', 'no reading is not off');
});

test('phone: one row each with − +, the air conditioner with power; a tap opens the card; no reading opens by itself', () => {
  const x = setup({phone:true}); let html = x.draw();
  assert.ok(count(html, /clim-row/g) >= 4);
  assert.doesNotMatch(html, /class="dial"/);
  assert.equal(count(html, /data-act="temp" data-step="-1" data-id="climate.kids"/g), 1);
  assert.match(html, /data-act="ac" data-cmd="turn_off"[^>]*data-id="climate.ac"/);
  assert.match(html, /data-act="heat-mode"/, 'heating modes stay in view');
  assert.doesNotMatch(html, /boiler-art/);
  x.c.climOpen = new Map([['hroom:climate.kids', true], ['boiler', true]]);
  html = x.draw();
  assert.equal(count(html, /class="dial"/g), 1); assert.match(html, /boiler-art/);
  assert.equal(count(html, /data-act="clim-fold"[^>]*aria-expanded="true"/g), 2);
  const lost = setup({phone:true, kids:trv('climate.kids','kids','idle',{},'unavailable')});
  assert.match(lost.draw(), /data-val="hroom:climate.kids" aria-expanded="true"/);
  lost.c.climOpen = new Map([['hroom:climate.kids', false]]);
  assert.match(lost.draw(), /data-val="hroom:climate.kids" aria-expanded="false"/, 'and can be closed');
});

test('Customise: each tile saves to its own tab, so two tabs get their layouts back', () => {
  const x = setup();
  x.c.setPrefs(q => { q.ui.tab_tiles = {heating:{hide:['hroom:climate.kids','heat:plan']}, climate:{hide:['room:bath']}}; });
  let html = x.draw();
  assert.doesNotMatch(html, /climate\.kids"|data-room="bath"|heat-plan|data-act="hp-open"/);
  x.c.tabEdit = 'climate'; html = x.draw();
  assert.match(html, /data-act="tab-tile-show" data-tab="heating" data-val="hroom:climate.kids"/);
  assert.match(html, /data-act="tab-tile-show" data-tab="heating" data-val="heat:plan"/);
  assert.match(html, /data-act="tab-tile-show" data-tab="climate" data-val="room:bath"/);
  assert.match(html, /data-act="tile-pick" data-tab="heating" data-val="hroom:climate.living"/);
  assert.match(html, /data-act="tile-pick" data-tab="climate" data-val="clim:climate.ac"/);
  assert.match(html, /data-act="tab-reset"/);
});

test('a main thermostat outside the room list stays controllable; heating without rooms or a boiler works', () => {
  const x = setup({config:{heating_page:{source:'climate.living', rooms:[{name:'Kids', climate:'climate.kids'}]}}});
  assert.equal(count(x.draw(), /data-act="temp" data-step="1" data-id="climate.living"/g), 1);
  const flat = setup({config:{heating_page:{...heating_page, system:'rooms'}}}).draw();
  assert.match(flat, /heat-summary/); assert.doesNotMatch(flat, /boiler-art/);
  assert.ok(setup({config:{heating_page:{source:'climate.living', rooms:[]}}}).draw().includes('clim-heat'));
});

test('ten rooms keep their order whatever is heating', () => {
  const ids = Array.from({length:10}, (_, i) => `climate.r${i}`);
  const make = hot => setup({cool:ac('off','off'), extra:ids.map((id, i) => trv(id, null, i === hot ? 'heating' : 'idle')), config:{rooms:ids.map((id, i) => ({id:`r${i}`, name:`Room ${i}`, climate:[{entity:id}]})), heating_page:{source:ids[0], rooms:ids.map((id, i) => ({name:`Room ${i}`, climate:id}))}}}).draw();
  const order = html => [...html.matchAll(/data-act="temp" data-step="1" data-id="(climate\.r\d)"/g)].map(m => m[1]);
  assert.match(make(0), /clim-heat/);
  assert.deepEqual(order(make(0)), ids); assert.deepEqual(order(make(7)), ids);
});

test('the note about one tab shows until it is closed or a choice is made', () => {
  const x = setup();
  assert.match(x.draw(), /clim-note/);
  x.c.setPrefs(q => { q.ui.climate_note = true; });
  assert.doesNotMatch(x.draw(), /clim-note/);
  assert.doesNotMatch(setup({config:{heating_page:{...heating_page, own_tab:false}}}).draw(), /clim-note/, 'chosen in YAML');
});

test('#451: a ventilation unit from a room, without a device in HA, shows in Climate and not again under Fans', () => {
  const fan = {id:'fan.rekuperator', state:'on', name:'Rekuperator', attrs:{percentage:50, supported_features:1}};
  const x = setup({extra:[fan], config:{rooms:[...rooms, {id:'tech', name:'Utility', devices:[{type:'ventilation', name:'HRV', entity:'fan.rekuperator'}]}]}});
  for (const own of [false, true]) {
    x.c.setPrefs(q => { q.ui.heating_tab = own; });
    const html = x.draw();
    assert.equal(count(html, /class="tile ventilation/g), 1);
    assert.doesNotMatch(html, /entity-grid/);
  }
});

test('Settings offer the choice only when both tabs can be shown', () => {
  const {c} = setup();
  assert.match(c.heatTabTile(), /data-key="heating_tab"[\s\S]*climate-art/);
  c.setPrefs(q => { q.ui.heating_tab = true; });
  assert.doesNotMatch(c.heatTabTile(), /climate-art/);
  assert.equal(setup({config:{hidden_tabs:['heating']}}).c.heatTabTile(), '');
});

test('a floor thermostat of its own can be set next to the radiator, once', () => {
  const page = {...heating_page, rooms:[{name:'Living', climate:'climate.living', floor_climate:'climate.floor'}]}, extra = [trv('climate.floor','living','idle',{temperature:26})];
  const own = [{...rooms[0], climate:[{entity:'climate.living'},{entity:'climate.floor'}]}, ...rooms.slice(1)];
  const html = setup({extra, config:{heating_page:page, rooms:own}}).draw();
  for (const step of [-1, 1]) assert.equal(count(html, new RegExp(`data-act="temp" data-step="${step}" data-id="climate.floor"`, 'g')), 1);
  assert.match(html, /data-act="hvac" data-val="off" data-id="climate.floor"/);
  assert.match(html, /<b>26°<\/b>/);
  const lost = setup({extra:[trv('climate.floor','living','idle',{},'unavailable')], config:{heating_page:page, rooms:own}}).draw();
  assert.doesNotMatch(lost, /data-id="climate.floor"/);
});

test('a chosen boiler sensor that is missing gives no reading instead of a guess from the thermostat', () => {
  const {c} = setup({config:{heating_page:{...heating_page, boiler:'binary_sensor.gone'}}});
  assert.equal(c.heatOn(), false); assert.equal(c.heatUnknown(), true);
  assert.equal(setup().c.heatOn(), true, 'no sensor chosen: the thermostat, as before');
});

test('a main thermostat that is off does not count as heating while the pump runs', () => {
  const pump = {id:'switch.pump', state:'on', attrs:{}}, config = {heating_page:{...heating_page, pump:'switch.pump'}};
  assert.equal(setup({living:trv('climate.living','living','off',{},'off'), extra:[pump], config}).c.climateNow([]).heat.length, 0);
  assert.equal(setup({extra:[pump], config}).c.climateNow([]).heat.length, 1);
});

test('a ventilation unit added by hand and found by Aura under another entity is shown once', () => {
  const {c} = setup({extra:[{id:'fan.unit', state:'on', attrs:{}}, {id:'fan.unit_boost', state:'off', attrs:{}}], config:{rooms:[{...rooms[0], devices:[{type:'ventilation', entity:'fan.unit_boost'}]}, ...rooms.slice(1)]}});
  c.getModel(); c.hrvDevs = new Map([['dev', {entity:'fan.unit', rows:['fan.unit','fan.unit_boost']}]]);
  assert.deepEqual([...c.hrvSpecs().map(d => d.entity)], ['fan.unit_boost']);
});

test('a main thermostat without a reading does not count as heating while the pump runs', () => {
  const pump = {id:'switch.pump', state:'on', attrs:{}}, config = {heating_page:{...heating_page, pump:'switch.pump'}};
  const now = setup({living:trv('climate.living','living','heating',{},'unavailable'), extra:[pump], config}).c.climateNow([]);
  assert.equal(now.heat.length, 0); assert.ok(now.lost >= 1);
});
