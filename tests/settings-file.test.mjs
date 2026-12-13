// Kopia ustawień jako plik: zapis do pliku, wczytanie z pliku, wskazówka o kopiach zapasowych HA
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup({admin = true, language} = {}) {
  const hass = makeHass({language});
  hass.user = {id:'u1', is_admin:admin};
  const c = cardWith(hass, {});
  const toasts = [], html = {};
  c.toast = m => toasts.push(m);
  c.queue = () => {};
  c.setHTML = (id, v) => { html[id] = v; };
  return {c, toasts, html};
}
const settingsHTML = c => { const html = {}; c.setHTML = (id, v) => { html[id] = v; }; c.renderSettings([], []); return Object.values(html).join('\n'); };

test('ustawienia: przyciski pliku i wskazówka o kopiach HA (admin widzi przejście)', () => {
  const {c} = setup();
  const out = settingsHTML(c);
  assert.match(out, /data-act="prefs-download"/);
  assert.match(out, /data-act="prefs-file"/);
  assert.match(out, /class="prefs-file-in"[^>]*accept="\.json,application\/json"/);
  assert.match(out, /Kopia zapasowa Home Assistanta/);
  assert.match(out, /data-act="ha-backup"/);
});

test('ustawienia: bez admina brak przejścia do kopii HA, wskazówka zostaje', () => {
  const {c} = setup({admin:false});
  const out = settingsHTML(c);
  assert.doesNotMatch(out, /data-act="ha-backup"/);
  assert.match(out, /Kopia zapasowa Home Assistanta/);
});

test('ustawienia po niemiecku: nowe teksty przetłumaczone', () => {
  const {c} = setup({language:'de'});
  const out = settingsHTML(c);
  assert.match(out, /Als Datei speichern/);
  assert.match(out, /Aus Datei laden/);
  assert.match(out, /HA-Backups/);
  assert.match(out, /Als Text kopieren/);
  assert.match(out, /Aus Text laden/);
});

test('wczytanie z pliku przekazuje treść do importPrefs i czyści pole', async () => {
  const {c} = setup();
  const got = [];
  c.importPrefs = t => { got.push(t); return true; };
  const input = {value:'C:\\fakepath\\a.json', files:[{size:20, text:async () => '{"v":1,"entities":{}}'}]};
  await c.readPrefsFile(input);
  assert.deepEqual(got, ['{"v":1,"entities":{}}']);
  assert.equal(input.value, '');
});

test('za duży albo nieczytelny plik: komunikat, bez wczytywania', async () => {
  const {c, toasts} = setup();
  let called = false;
  c.importPrefs = () => { called = true; };
  await c.readPrefsFile({value:'x', files:[{size:600e3, text:async () => '{}'}]});
  await c.readPrefsFile({value:'x', files:[{size:10, text:async () => { throw new Error('io'); }}]});
  await c.readPrefsFile({value:'', files:[]});
  assert.equal(called, false);
  assert.deepEqual(toasts, ['Kopia ustawień jest za duża.', 'Nie udało się odczytać pliku.']);
});

test('zapis do pliku: plik .json z datą i treścią kopii', () => {
  const {AuraDomu, run} = loadCard();
  run(`globalThis.__dl = []; globalThis.Blob = class { constructor(p, o) { this.parts = p; this.type = o.type; } };
    globalThis.URL = {createObjectURL: b => { __dl.push({blob:b}); return 'blob:x'; }, revokeObjectURL() {}};
    document.body = {appendChild() {}};
    document.createElement = () => { const a = {click() { __dl.push({href:a.href, download:a.download}); }, remove() {}}; return a; };`);
  const hass = makeHass({}); hass.user = {id:'u1', is_admin:true};
  const c = new AuraDomu(); c.config = {}; c._hass = hass; c.applyLang();
  const toasts = []; c.toast = m => toasts.push(m);
  c.backupText = () => '{"v":1}';
  c.downloadPrefs();
  const dl = JSON.parse(run('JSON.stringify(__dl)'));
  assert.deepEqual(dl[0].blob, {parts:['{"v":1}'], type:'application/json'});
  assert.equal(dl[1].href, 'blob:x');
  assert.match(dl[1].download, /^aura-domu-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(toasts.at(-1), 'Zapisano plik z kopią ustawień.');
});

test('zapis do pliku niemożliwy (np. brak Blob): komunikat z drogą przez schowek', () => {
  const {c, toasts} = setup();
  c.downloadPrefs();
  assert.equal(toasts.at(-1), 'Nie udało się zapisać pliku. Użyj „Kopia ustawień”.');
});
