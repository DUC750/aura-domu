import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Every Settings tile says in the same place, with the same short text, where it saves.
const setup = ({language = 'en', status = 'synced', shared = []} = {}) => {
  const hass = makeHass({
    language,
    areas: [{id: 'salon', name: 'Salon'}, {id: 'kitchen', name: 'Kitchen'}],
    entities: [
      {id: 'light.salon', name: 'Lamp', area: 'salon', state: 'off'}, {id: 'light.kitchen', name: 'Kitchen', area: 'kitchen', state: 'on'},
      {id: 'scene.evening', name: 'Evening', area: 'salon', state: 'unknown'}, {id: 'script.pan', name: 'Pan', state: 'off'},
      {id: 'camera.door', name: 'Door', area: 'salon', state: 'idle'}, {id: 'media_player.tv', name: 'TV', area: 'salon', state: 'idle'},
      {id: 'climate.salon', name: 'Heating', area: 'salon', state: 'heat', attrs: {temperature: 21, current_temperature: 20, hvac_modes: ['heat', 'off']}},
      {id: 'calendar.home', name: 'Home', state: 'off'}, {id: 'weather.home', name: 'Weather', state: 'sunny'}, {id: 'person.eva', name: 'Eva', state: 'home'},
      {id: 'sensor.grid', name: 'Grid', state: '500', attrs: {unit_of_measurement: 'W', device_class: 'power'}},
    ],
  });
  const storage = new Map();
  const c = cardWith(hass, {rooms: [{id: 'salon', name: 'Salon', lights: ['light.salon'], cameras: ['camera.door'], climate: ['climate.salon'], media: ['media_player.tv']}, {id: 'kitchen', name: 'Kitchen', lights: ['light.kitchen']}]}, {storage});
  c.queue = () => {};
  c.toast = () => {};
  c.tick = () => {}; // draws the clock, there is no page here
  c.ensureStore().status = status;
  const area = c.sharedArea;
  c.sharedArea = key => shared.includes(key) ? {} : area.call(c, key);
  let html = '';
  c.setHTML = (sel, v) => { if (sel === '#settings-body') html = v; };
  const m = c.getModel();
  c.renderSettings(m.rooms, m.rows);
  const tiles = [...html.matchAll(/<article class="tile[^>]*>[\s\S]*?<\/article>/g)].map(([tile]) => ({
    html: tile,
    title: tile.match(/<span class="label">(?:<svg[\s\S]*?<\/svg>)?([^<]*)<\/span>/)?.[1] ?? 'Language',
    saved: [...tile.matchAll(/<small class="saved-where">([^<]*)<\/small>/g)].map(x => x[1]),
  }));
  return {c, tiles, storage};
};
const nothingToSave = ['Shared dashboard configuration', 'Setup diagnostics', 'Aura domu settings', 'Ready-made configuration', 'Dashboard', 'Home Assistant'];

test('Settings: every tile with a setting has one label, right below its title', () => {
  const {tiles} = setup();
  assert.ok(tiles.length > 25);
  for (const {html, title, saved} of tiles) {
    if (nothingToSave.includes(title)) { assert.equal(saved.length, 0, title); continue; }
    assert.equal(saved.length, 1, title);
    assert.ok(['This device', 'My account', 'This device · My account'].includes(saved[0]), `${title}: ${saved[0]}`);
    assert.match(html, /^<article[^>]*>(?:<span class="label">(?:<svg[\s\S]*?<\/svg>)?[^<]*<\/span>)?<small class="saved-where">/, title);
  }
});

test('Settings: the label matches the place where the buttons of the tile really save', () => {
  const {c, tiles, storage} = setup();
  let used = 0;
  for (const {html, title, saved} of tiles.filter(t => t.saved.length)) for (const [, attrs] of html.matchAll(/<button([^>]*)>/g)) {
    if (/\sdisabled/.test(attrs)) continue;
    const dataset = Object.fromEntries([...attrs.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k.replace(/-(\w)/g, (_, x) => x.toUpperCase()), v]));
    // these only open a window or an example
    if (['pick', 'energy-add', 'own-tab-new', 'menu-link-new', 'tab-rename', 'saver-test'].includes(dataset.act)) continue;
    const place = new Set();
    c.setPrefs = () => { place.add('My account'); };
    const btn = {dataset, closest: () => null, getAttribute: k => attrs.match(new RegExp(`${k}="([^"]*)"`))?.[1] ?? null, setAttribute() {}, classList: {toggle() {}, add() {}, remove() {}}};
    const before = JSON.stringify([...storage]);
    c.click({target: {closest: s => s === 'button' ? btn : null}, composedPath: () => [btn], preventDefault() {}, stopPropagation() {}});
    if (JSON.stringify([...storage]) !== before) place.add('This device');
    for (const p of place) { used++; assert.ok(saved[0].split(' · ').includes(p), `${title}, ${dataset.act}: saves to ${p}, label says ${saved[0]}`); }
  }
  // the language comes from a window: the choice is saved to the account, installed language files stay on the device
  let language = '';
  c.applyLang = () => {};
  c.setPrefs = () => { language = 'My account'; };
  c.setLangPref('de');
  assert.equal(language, 'My account');
  assert.deepEqual(tiles.find(t => t.title === 'Language').saved, ['This device · My account']);
  assert.ok(used > 60, `only ${used} buttons saved something`);
});

test('Settings: without the account store every label says "This device"', () => {
  const {tiles} = setup({status: 'local'});
  for (const {title, saved} of tiles) if (saved.length) assert.deepEqual(saved, ['This device'], title);
});

test('Settings: an area managed for the whole dashboard says so', () => {
  const {tiles} = setup({shared: ['navigation']});
  assert.deepEqual(tiles.find(t => t.title === 'Menu tabs').saved, ['Shared dashboard configuration · My account']);
});

test('Settings: the label is translated', () => {
  assert.ok(setup({language: 'de'}).tiles.some(t => t.saved[0] === 'Mein Konto'));
  assert.ok(setup({language: 'pl'}).tiles.some(t => t.saved[0] === 'To urządzenie'));
});
