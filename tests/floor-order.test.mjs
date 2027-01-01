// Settings → Rooms and floors: whole floors can be moved, so the ground floor can stand before the upper one
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
function home(t, config = {}) {
  const c = cardWith(makeHass({
    floors:{up:{floor_id:'up',name:'Upper',level:0},down:{floor_id:'down',name:'Ground',level:1},yard:{floor_id:'yard',name:'Yard',level:null}},
    areas:[{id:'attic',name:'Attic',floor:'up'},{id:'bath',name:'Bath',floor:'down'},{id:'kids',name:'Kids',floor:'up'},{id:'living',name:'Living',floor:'down'},{id:'loose',name:'Loose'},{id:'shed',name:'Shed',floor:'yard'}],
    entities:['attic','bath','kids','living','loose','shed'].map(area=>({id:`light.${area}`,name:area,area,state:'on',attrs:{supported_color_modes:['onoff']}})),
  }),config);
  c.queue = c.renderPageScene = c.renderDevList = () => {};
  const $ = c.$;
  t.after(() => clearTimeout(c.prefsTimer));
  const settings = () => {
    let html = '';
    c.$ = () => null;
    c.setHTML = (sel,v) => { if (sel === '#settings-body') html = v; };
    c.renderSettings(c.getModel().rooms,c.getModel().rows);
    c.$ = $;
    return html;
  };
  return {c,settings,rooms:()=>plain(c.getModel().rooms.map(r=>r.id)),tabs:()=>plain(c.roomFloorGroups(c.getModel().rooms).map(g=>g.name))};
}

test('without a move nothing changes: rooms in their order, floors on the tabs by level', t => {
  const {rooms,tabs} = home(t);
  assert.deepEqual(rooms(),['attic','bath','kids','living','loose','shed']);
  assert.deepEqual(tabs(),['Upper','Ground','Yard','']);
});

test('moving a floor puts all its rooms first, on Home and on the tabs', t => {
  const {c,rooms,tabs} = home(t);
  c.moveFloor('floor-up','Ground');
  assert.deepEqual(rooms(),['bath','living','attic','kids','shed','loose']);
  assert.deepEqual(tabs(),['Ground','Upper','Yard','']);
  c.moveFloor('floor-up','Ground');
  assert.deepEqual(tabs(),['Ground','Upper','Yard','']);
  c.moveFloor('floor-down','Ground');
  assert.deepEqual(tabs(),['Upper','Ground','Yard','']);
});

test('rooms still move inside their floor, and a hidden floor keeps its place', t => {
  const {c,rooms,tabs} = home(t);
  c.moveFloor('floor-up','Ground');
  c.moveRoom('room-up','living');
  assert.deepEqual(rooms().slice(0,4),['living','bath','attic','kids']);
  c.toggleRoomPref('@floor:Ground');
  assert.deepEqual(tabs(),['Upper','Yard','']);
  c.toggleRoomPref('@floor:Ground');
  assert.deepEqual(tabs(),['Ground','Upper','Yard','']);
});

test('an order saved earlier on the Rooms and Blinds tabs follows, other sections keep their places', t => {
  const {c} = home(t);
  c.setPrefs(q=>{ q.ui.sections_rooms = ['floor-id:up','extra','floor-id:down','floor-id:yard']; q.ui.sections_covers = ['floor:Upper','floor:Ground']; });
  c.moveFloor('floor-up','Ground');
  assert.deepEqual(plain(c.uiPrefs().sections_rooms),['floor-id:down','extra','floor-id:up','floor-id:yard']);
  assert.deepEqual(plain(c.uiPrefs().sections_covers),['floor:Ground','floor:Upper']);
});

test('Settings: every floor has arrows, off at the ends; one floor has none', t => {
  const {c,settings} = home(t);
  const arrows = html => [...html.matchAll(/data-act="floor-(up|down)" data-val="([^"]+)"[^>]*?(disabled)?>/g)].map(m=>`${m[2]} ${m[1]}${m[3] ? ' off' : ''}`);
  assert.deepEqual(arrows(settings()),['Upper up off','Upper down','Ground up','Ground down','Yard up','Yard down off']);
  c.moveFloor('floor-up','Ground');
  assert.deepEqual(arrows(settings()).slice(0,3),['Ground up off','Ground down','Upper up']);
  const one = home(t,{rooms:[{id:'a',name:'A',floor:'Ground',lights:['light.attic']},{id:'b',name:'B',floor:'Ground',lights:['light.bath']}]});
  assert.deepEqual(arrows(one.settings()),[]);
});
