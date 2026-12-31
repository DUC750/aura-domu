// Back to Home after a while without a touch, and the place of a shortcut in the menu
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function card(stored = {}) {
  const k = loadCard();
  for (const [key, v] of Object.entries(stored)) k.storage.set(`aura-domu:${key}`, v);
  const c = new k.AuraDomu(), dialog = {open: false, closed: 0, close() { this.open = false; this.closed++; }, querySelector: () => null}, went = [];
  c.config = {}; c._hass = makeHass({}); c.queue = () => {}; c.toast = () => {};
  Object.defineProperty(c, 'isConnected', {value: true});
  Object.defineProperty(c, 'shadowRoot', {value: {activeElement: null}, configurable: true});
  c.$ = s => s === '.aura-dialog' ? dialog : null;
  c.haEditing = () => false; c.activeDraft = () => null; c.bellCameraOpen = () => false;
  c.navigate = page => { went.push(page); c.ui.page = page; };
  let armed = 0; c.armReturn = () => { armed++; };
  c.ui.page = 'energy';
  return {...k, c, dialog, went, armed: () => armed};
}

test('return to Home is off by default and takes only the listed times', () => {
  assert.equal(card().c.returnDelay(), 0);
  assert.equal(card({return: '60'}).c.returnDelay(), 60000);
  for (const bad of ['off', '5', 'x', '']) assert.equal(card({return: bad}).c.returnDelay(), 0);
});

test('return to Home: closes a window with readings, stays put on Home', () => {
  const {c, went, dialog} = card({return: '60'});
  dialog.open = true; c.editing = {type: 'lights'};
  c.returnHome();
  assert.deepEqual(went, ['home']);
  assert.equal(dialog.closed, 1);
  c.returnHome();
  assert.deepEqual(went, ['home']);
});

test('return to Home waits for an alarm, a camera, typed text and changes that are not saved', () => {
  const cases = [
    ({c}) => { c.ui.event = {priority: 9}; }, ({c}) => { c.activeDraft = () => ({}); }, ({c}) => { c.camFull = true; }, ({c}) => { c.voice = {}; },
    ({c, dialog}) => { dialog.open = true; c.editing = {type: 'devpop', id: 'camera.door'}; }, ({c, dialog}) => { dialog.open = true; c.editing = {type: 'owntab'}; },
    ({c}) => { c.shadowRoot.activeElement = {tagName: 'INPUT', type: 'text', value: 'milk'}; },
  ];
  for (const [i, prepare] of cases.entries()) {
    const k = card({return: '60'}); prepare(k); k.c.returnHome();
    assert.deepEqual(k.went, [], `case ${i}`);
    assert.equal(k.armed(), 1, 'tries again later');
  }
});

test('a shortcut keeps the tab it stands behind, an unknown tab puts it at the end', () => {
  const {run} = card(), link = after => JSON.parse(run(`JSON.stringify(cleanMenuLink({name:'Music',path:'/music-assistant',icon:'spark',after:${JSON.stringify(after)}}))`));
  assert.equal(link('media').after, 'media');
  assert.equal(link('home').after, 'home');
  for (const bad of ['nope', 'toString', 5, null, '"]']) assert.equal('after' in link(bad), false, String(bad));
});

test('the place of a shortcut is chosen in its window and saved', () => {
  const k = loadCard(), c = new k.AuraDomu(), prefs = {ui: {menu_links: [{name: 'Music', path: '/music-assistant', icon: 'spark'}]}};
  c.config = {}; c._hass = makeHass({}); c.queue = c.toast = c.renderEditor = () => {};
  c.$ = s => s === '.aura-dialog' ? {close() {}} : null;
  c.setPrefs = change => change(prefs);
  c.editing = {type: 'menulink', index: 0, name: 'Music', path: '/music-assistant', icon: 'spark'};
  c.editorAction('ed-menulink-after', 'media');
  c.editorAction('ed-menulink-save', '');
  assert.equal(prefs.ui.menu_links[0].after, 'media');
  c.editorAction('ed-menulink-after', '');
  c.editorAction('ed-menulink-save', '');
  assert.equal('after' in prefs.ui.menu_links[0], false);
});

test('return from another page: apps are recognised under each address, settings and editors are left alone', () => {
  const {run} = card(), root = p => run(`awayRoot(${JSON.stringify(p)})`), never = p => run(`AWAY_NEVER.test(${JSON.stringify(p)})`);
  for (const p of ['/app/abc_music_assistant', '/hassio/ingress/abc_music_assistant', '/abc_music_assistant/x']) { assert.equal(root(p), 'abc_music_assistant'); assert.equal(never(p), false, p); }
  assert.notEqual(root('/app/one'), root('/app/two'));
  for (const p of ['/config/devices', '/hassio/dashboard', '/developer-tools/state', '/profile', '/app/core_ssh', '/app/core_configurator']) assert.equal(never(p), true, p);
});

test('Settings show the version of the Aura file itself', () => {
  const {run} = card(), src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.equal(run('AURA_VERSION'), src.match(/· v(\d+\.\d+\.\d+)/)[1]);
  assert.match(src, /row\('Wersja Aury',AURA_VERSION\)/);
});

// the start page of this device (#460)
function opened(stored = {}, hash = '') {
  const k = loadCard();
  for (const [key, v] of Object.entries(stored)) k.storage.set(`aura-domu:${key}`, v);
  const c = new k.AuraDomu(), urls = [];
  c.config = {}; c._hass = makeHass({}); c.render = c.queue = c.stopSectionEnter = () => {};
  c.haEditing = () => false;
  k.location.hash = hash;
  Object.assign(k.run('typeof history === "undefined" ? (globalThis.history = {}) : history'), {replaceState: (_state, _title, url) => { urls.push(url); }});
  return {...k, c, urls};
}

test('start page: Home unless this device has another tab chosen', () => {
  for (const start of [undefined, 'home', 'nope', 'toString', '']) {
    const {c, urls} = opened(start === undefined ? {} : {start});
    c.fromHash(true);
    assert.equal(c.ui.page, 'home', String(start)); assert.deepEqual(urls, []);
  }
  const {c, urls} = opened({start: 'weather'});
  c.fromHash(true);
  assert.equal(c.ui.page, 'weather'); assert.deepEqual(urls, ['#pogoda']);
});

test('start page: an address with a tab wins, Home stays reachable, editing the dashboard is left alone', () => {
  const link = opened({start: 'weather'}, '#energia');
  link.c.fromHash(true);
  assert.equal(link.c.ui.page, 'energy');
  const back = opened({start: 'weather'});
  back.c.ui.page = 'energy'; back.c.fromHash();
  assert.equal(back.c.ui.page, 'home', 'the Back button to Home');
  const edit = opened({start: 'weather'});
  edit.c.haEditing = () => true; edit.c.fromHash(true);
  assert.equal(edit.c.ui.page, 'home'); assert.deepEqual(edit.urls, []);
});

test('start page: the return without a touch goes there, a hidden tab means Home', () => {
  const k = card({return: '60', start: 'weather'});
  k.c.tabVisible = () => true;
  k.c.returnHome(); k.c.returnHome();
  assert.deepEqual(k.went, ['weather']);
  k.c.tabVisible = () => false;
  k.c.returnHome(); k.c.returnHome();
  assert.deepEqual(k.went, ['weather', 'home']);
});

test('start page: Bins inside Calendar and Heating inside Climate open the shared tab', () => {
  for (const [start, check, page] of [['bins', 'binsInCalendar', 'calendar'], ['heating', 'heatInClimate', 'climate']]) {
    const {c} = opened({start});
    c.tabVisible = () => true;
    c[check] = () => true; assert.equal(c.startTab(), page);
    c[check] = () => false; assert.equal(c.startTab(), start);
  }
});

test('start page: chosen in Settings, Home clears it, the screen reset and the backup know it', () => {
  const {c, storage, run} = opened();
  const tap = mode => { const button = {dataset: {act: 'start-page', mode}, closest: () => null}; c.click({target: {closest: q => q === 'button' ? button : null}, preventDefault() {}, stopPropagation() {}}); };
  tap('weather'); assert.equal(storage.get('aura-domu:start'), 'weather');
  tap('home'); assert.equal(storage.has('aura-domu:start'), false);
  assert.equal(run("screenOptions.start.includes('weather') && screenOptions.start.includes('home') && !screenOptions.start.includes('settings')"), true);
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src.slice(src.indexOf('  resetScreen() {')).slice(0, 400), /'start'/);
});

test('the return without a touch is named after the start tab, not after Home', () => {
  const en = JSON.parse(readFileSync(new URL('../i18n/TEMPLATE.json', import.meta.url), 'utf8')).strings;
  assert.equal(en['Powrót na stronę startową'], 'Return to the start tab');
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /Powrót na Dom|wraca na Dom|Return to Home|returns to Home/);
});
