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

const warm = viewOnly => {
  const climate = id => ({id, name:id, state:'heat', area:'living', attrs:{temperature:20, current_temperature:19, min_temp:5, max_temp:30, supported_features:1, hvac_modes:['heat', 'off']}});
  const card = cardWith(makeHass({language:'en', areas:[{id:'living', name:'Living room'}], entities:[climate('climate.a'), climate('climate.b')]})), sent = [], toasts = [];
  card._hass.callService = async (domain, service, data) => { sent.push([data.entity_id, data.temperature]); };
  card.toast = text => toasts.push(text); card.queue = () => {};
  card.readOnly = id => viewOnly.includes(id);
  card.heatRooms = () => [{climate:'climate.a', name:'A'}, {climate:'climate.b', name:'B'}];
  card.heatSystem = () => 'rooms';
  return {card, sent, toasts};
};

test('heating: "All rooms" and the modes set the other thermostats and confirm it', async () => {
  const {card, sent, toasts} = warm(['climate.b']);
  card.heatAllT = 21.5;
  await card.heatAllApply();
  await card.heatMode('comfort');
  assert.deepEqual(sent.map(([id]) => id), ['climate.a', 'climate.a']);
  assert.equal(sent[0][1], 21.5);
  assert.equal(card.heatDone, 'comfort');
  assert.equal(toasts.length, 2);
  assert.ok(toasts.every(text => !/view/i.test(text)), toasts.join());
});

test('heating: nothing is confirmed when every thermostat is view only', async () => {
  const {card, sent, toasts} = warm(['climate.a', 'climate.b']);
  assert.equal(card.heatAllNow(), null);
  await card.heatMode('comfort');
  assert.deepEqual([sent.length, card.heatDone, toasts.length], [0, undefined, 1]);
});

test('heating: the lit mode follows the thermostats that Aura can set', () => {
  const {card} = warm(['climate.b']), comfort = card.heatModesCfg().comfort.rooms;
  card._hass.states['climate.a'].attributes.temperature = comfort;
  card._hass.states['climate.b'].attributes.temperature = comfort - 6;
  card.invalidate();
  assert.equal(card.heatCurrent(), 'comfort');
  card.readOnly = () => false;
  assert.equal(card.heatCurrent(), null);
});

test('energy: an empty state is no reading, not 0', () => {
  const watts = state => cardWith(makeHass({entities:[{id:'sensor.p', state, attrs:{unit_of_measurement:'kW', device_class:'power'}}]})).watts('sensor.p');
  assert.deepEqual(['', ' ', 'unavailable', 'abc', '0', '-1.5'].map(watts), [null, null, null, null, 0, -1500]);
  const soc = state => cardWith(makeHass({entities:[{id:'sensor.soc', state, attrs:{unit_of_measurement:'%', device_class:'battery'}}, {id:'sensor.bat', state:'100', attrs:{unit_of_measurement:'W', device_class:'power'}}]}),
    {energy_page:{battery_power:'sensor.bat', battery_soc:'sensor.soc'}}).energyNow().batteries[0].soc;
  assert.deepEqual(['', '55'].map(soc), [null, 55]);
});
