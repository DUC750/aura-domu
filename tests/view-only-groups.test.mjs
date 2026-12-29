// A device set to view only is skipped by group commands, so the others still react; its own blind tile has no controls
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const lamp = (id, state = 'on') => ({id, name:id, state, area:'living', attrs:{supported_color_modes:['brightness'], brightness:state === 'on' ? 100 : null}});
const blind = id => ({id, name:id, state:'open', area:'living', attrs:{device_class:'blind', supported_features:255, current_position:60, current_tilt_position:50}});
const home = (viewOnly, lamps = [lamp('light.a'), lamp('light.b')]) => {
  const sent = [], card = cardWith(makeHass({areas:[{id:'living', name:'Living room'}], entities:[...lamps, blind('cover.a'), blind('cover.b')]}));
  card._hass.callService = async (domain, service, data) => { sent.push([service, [...data.entity_id].sort().join()]); };
  card.toast = () => {}; card.queue = () => {};
  card.readOnly = id => viewOnly.includes(id);
  return {card, sent, room:card.getModel().rooms.find(r => r.id === 'living')};
};
const ring = ({card, room}, kind, key) => card.ringOptions(kind, room).find(o => o.key === key);

test('lights: the room button, all off and the quick menu skip a view-only lamp', async () => {
  const h = home(['light.b']);
  await h.card.allOff();
  await h.card.toggleRoom('living');
  assert.deepEqual(h.sent, [['turn_off', 'light.a'], ['turn_off', 'light.a']]);
  h.sent.length = 0;
  await ring(h, 'light', 'level-50').run();
  assert.deepEqual(h.sent, [['turn_on', 'light.a']]);
});

test('lights: nothing changes when no lamp is view only', async () => {
  const h = home([]);
  await h.card.allOff();
  await ring(h, 'light', 'all-off').run();
  assert.deepEqual(h.sent, [['turn_off', 'light.a,light.b'], ['turn_off', 'light.a,light.b']]);
});

test('lights: a lit view-only lamp does not turn the room button into "off"', async () => {
  const h = home(['light.b'], [lamp('light.a', 'off'), lamp('light.b')]);
  await h.card.toggleRoom('living');
  assert.deepEqual(h.sent, [['turn_on', 'light.a']]);
});

test('lights: a room with only view-only lamps has no light button, but still shows that they are on', () => {
  assert.match(home([]).card.roomTile(home([]).room), /class="bulb"/);
  const h = home(['light.a', 'light.b']), html = h.card.roomTile(h.room);
  assert.doesNotMatch(html, /class="bulb"/);
  assert.match(html, /tile room active/);
});

test('blinds: the quick menu and its slats skip a view-only blind', async () => {
  const h = home(['cover.b']);
  for (const key of ['open', 'half', 'slats', 'close']) await ring(h, 'blinds', key).run();
  assert.deepEqual(h.sent, [['open_cover', 'cover.a'], ['set_cover_position', 'cover.a'], ['set_cover_tilt_position', 'cover.a'], ['close_cover', 'cover.a']]);
  assert.equal(home(['cover.a', 'cover.b']).card.ringOptions('blinds', h.room).length, 0);
});

test('blinds: a view-only tile shows the picture and the state without controls', () => {
  const {card} = home(['cover.b']);
  const free = card.blindTile({entity:'cover.a'}), view = card.blindTile({entity:'cover.b'});
  for (const part of ['class="cover-pos"', 'data-act="cover"', 'data-act="cover-preset"', 'class="blind-tilt"']) {
    assert.ok(free.includes(part), part);
    assert.ok(!view.includes(part), part);
  }
  assert.ok(view.includes('blind-art') && view.includes('60%'));
});

test('blinds: the buttons for all blinds stay while at least one can be moved', () => {
  const head = viewOnly => {
    const {card} = home(viewOnly);
    let html = '';
    card.setHTML = (sel, value) => { if (sel === '#covers-body') html = value; };
    card.renderPageScene = card.popLag = () => {}; card.$ = () => null;
    card.renderCovers();
    return html.includes('data-act="covers"');
  };
  assert.deepEqual([head([]), head(['cover.b']), head(['cover.a', 'cover.b'])], [true, true, false]);
});

test('header motion: a picture that failed to load is tried again, with a limit', () => {
  const {AuraDomu, run} = loadCard(), c = new AuraDomu();
  run('var files = [], ok = false, waits = []; var Image = class { set src(v) { files.push(v); ok ? this.onload() : this.onerror(); } }; setTimeout = (f, ms) => { waits.push(ms); f(); };');
  c.queue = () => {}; c.animMode = () => 'idle'; c.pageHeroSize = () => 'large';
  for (let i = 0; i < 9; i++) assert.equal(c.liveHTML('media', ['play']), '');
  assert.equal(run('files.length'), 6);
  assert.deepEqual([...run('waits')], [5000, 15000, 45000, 135000, 405000]);
  const d = new AuraDomu();
  d.queue = c.queue; d.animMode = c.animMode; d.pageHeroSize = c.pageHeroSize;
  d.liveHTML('media', ['play']); run('ok = true');
  d.liveHTML('media', ['play']);
  assert.match(d.liveHTML('media', ['play']), /scene-live/);
});
