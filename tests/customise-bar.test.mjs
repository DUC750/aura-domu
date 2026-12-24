// Customise: a tile only carries its handle, its actions sit in the bar at the bottom once it is picked
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = page => {
  const c = cardWith(makeHass({
    language:'en',
    areas:[{id:'living', name:'Living room'}],
    entities:[
      {id:'light.lamp', name:'Lamp', area:'living', state:'on'},
      {id:'light.spot', name:'Spot', area:'living', state:'off'},
      {id:'climate.living', name:'Heating', area:'living', state:'heat', attrs:{current_temperature:21, temperature:22}},
      {id:'binary_sensor.window', name:'Window', area:'living', state:'off', attrs:{device_class:'window'}},
      {id:'lock.door', name:'Door', area:'living', state:'locked'},
    ],
  }), {});
  const html = {};
  c.queue = c.invalidate = () => {};
  c.$ = () => null;
  c.setHTML = (k, v) => { html[k] = v; };
  c.renderPageScene = () => {};
  c.ui.page = page;
  c.ui.area = page === 'room' ? 'living' : '';
  return {c, html};
};
const press = (c, dataset) => {
  const b = {dataset, closest:sel=>sel === 'button' ? b : null};
  c.click({target:b, preventDefault(){}, stopPropagation(){}});
};
const tap = (c, tab, val, detail = 1) => {
  const slot = {querySelector:()=>({dataset:{tab, val}})}, el = {closest:sel=>sel === '.tile-edit-item' ? slot : null};
  c.click({target:el, detail, preventDefault(){}, stopPropagation(){}});
};
const home = c => { c.pickedTools = ''; const m = c.getModel(), out = c.overview(m.rows, m.rooms); return out; };

test('Customise: a tap picks a tile, the bar shows its actions, a second tap lets go', () => {
  const {c, html} = setup('home');
  c.openDraft('home'); c.tabEdit = 'home';
  assert.doesNotMatch(home(c), /tab-tile-hide|tab-tile-up/);
  assert.match(c.draftBar(), /Tap a tile to change, hide or remove it/);
  tap(c, 'home', 'climate');
  assert.match(home(c), /data-picked/);
  c.renderDraftBar();
  assert.match(html['#draft-slot'], /data-act="tab-tile-hide" data-tab="home" data-val="climate"/);
  assert.match(html['#draft-slot'], /data-act="draft-done"/);
  tap(c, 'home', 'climate');
  assert.equal(c.picked, null);
  tap(c, 'home', 'climate'); home(c);
  c.editTabTile('home', 'hide', 'climate'); home(c); c.renderDraftBar();
  assert.equal(c.picked, null, 'a hidden tile is no longer picked');
  tap(c, 'home', 'lights', 0);
  assert.equal(c.pickFocus, true, 'the keyboard moves on to the bar');
  c.closeDraft();
  assert.equal(c.picked, null);
});

test('Customise: section tools stand next to the heading, a section without a heading gets its name', () => {
  const {c} = setup('climate');
  c.tabEdit = 'climate';
  const out = c.tabSections('climate', [
    {key:'a', label:'Pokoje', html:c.block('Pokoje', 'rooms', '<i></i>', '<button>x</button>')},
    {key:'b', label:'Kamery', html:'<p>plain</p>'},
  ]);
  assert.match(out, /<\/h2><span class="head-tools"><span class="head-order" data-tab="climate"[^>]*><button class="round" data-act="section-up" data-val="a"[^>]*disabled/);
  assert.match(out, /data-act="sec-title-edit"[\s\S]*data-act="sec-title-toggle"[\s\S]*<\/span><button>x<\/button>/);
  assert.match(out, /<h2 class="muted">Cameras<\/h2><span class="head-tools">[\s\S]*data-act="section-up" data-val="b"[\s\S]*<p>plain<\/p>/);
  c.tabEdit = null;
  assert.doesNotMatch(c.tabSections('climate', [{key:'b', label:'Kamery', html:'<p>plain</p>'}]), /head-tools/);
});
