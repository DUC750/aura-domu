// Okienko wyboru z listy w stylu Aury (język, pokój urządzenia) zamiast listy przeglądarki
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup({entities = {}, rooms = [{id:'a', name:'Salon'}, {id:'b', name:'<b>Kuchnia</b>'}]} = {}) {
  const k = loadCard(), c = new k.AuraDomu();
  for (const m of ['queue','toast','render']) c[m] = () => {};
  c.config = {rooms};
  c._hass = makeHass({entities:[{id:'switch.relay', name:'Relay', state:'off'}]});
  c.applyLang();
  const empty = {v:1, entities:{}, rooms:{}, cameras:{}, energy:{}};
  c.store = {user:{...empty, entities}, system:{...empty}, status:'local'};
  c.storeFor = c.localKey();
  c.prefsCache = null;
  c.invalidate();
  const dlg = {open:false, innerHTML:'', showModal() { this.open = true; }, close() { this.open = false; }, querySelector:()=>null};
  c.$ = sel => sel === '.pick-dialog' ? dlg : null;
  const saved = [];
  c.editEntity = (id, change) => { const o = {...(c.store.user.entities[id] || {})}; change(o); saved.push([id, o]); };
  return {c, dlg, saved, storage:k.storage, run:k.run};
}

test('karta nie używa już list przeglądarki', () => {
  const {run} = setup();
  assert.equal(run('AuraDomu.toString()').includes('<select'), false);
});

test('język: przycisk pokazuje wybór, okienko ma wszystkie języki, a wybór się zapisuje', () => {
  const {c, dlg, storage} = setup();
  assert.match(c.pickButton('lang','lang-pick'), /Jak w Home Assistant/);
  c.openPicker('lang');
  assert.equal(dlg.open, true);
  assert.equal((dlg.innerHTML.match(/data-act="pick-set"/g) || []).length, 20);
  assert.match(dlg.innerHTML, /Українська/);
  assert.match(dlg.innerHTML, /data-val="auto" aria-pressed="true"/);
  assert.equal((dlg.innerHTML.match(/aria-pressed="true"/g) || []).length, 1);
  c.choosePicked('ro');
  assert.equal(dlg.open, false);
  assert.equal(JSON.parse(storage.get(c.localKey()+':prefs')).ui.language, 'ro');
  assert.match(c.pickButton('lang','lang-pick'), /Română/);
  c.openPicker('lang');
  c.choosePicked('auto');
  assert.equal(c.langPref(), 'auto');
  assert.equal(storage.has('aura-domu:lang'), false);
  clearTimeout(c.prefsTimer);
});

test('pokój: wybór, powrót do automatu i prośba o pokój', () => {
  const {c, dlg, saved} = setup({entities:{'switch.relay':{kind:'light'}}});
  assert.match(c.pickButton('room','ed-room need','switch.relay'), /class="pick ed-room need"[^>]*data-id="switch\.relay"/);
  assert.match(c.pickButton('room','','switch.relay'), /Wybierz pokój…/);
  c.openPicker('room','switch.relay');
  c.choosePicked('a');
  assert.deepEqual({...saved[0][1]}, {kind:'light', room:'a'});
  const placed = setup({entities:{'switch.relay':{kind:'light', room:'a'}}});
  assert.match(placed.c.pickButton('room','','switch.relay'), /<span>Salon<\/span>/);
  placed.c.openPicker('room','switch.relay');
  placed.c.choosePicked('');
  assert.deepEqual({...placed.saved[0][1]}, {kind:'light'});
  assert.equal(dlg.open, false);
});

test('nazwy pokoi są tekstem, nigdy HTML', () => {
  const {c, dlg} = setup({entities:{'switch.relay':{kind:'light', room:'b'}}});
  c.openPicker('room','switch.relay');
  for (const html of [dlg.innerHTML, c.pickButton('room','','switch.relay')]) {
    assert.doesNotMatch(html, /<b>Kuchnia/);
    assert.match(html, /&lt;b&gt;Kuchnia/);
  }
});

test('ten sam wybór, wartość spoza listy i usunięty pokój niczego nie zapisują', () => {
  const {c, saved, storage} = setup({entities:{'switch.relay':{kind:'light', room:'a'}}});
  for (const val of ['a', 'usuniety', undefined]) { c.openPicker('room','switch.relay'); c.choosePicked(val); }
  c.openPicker('room','switch.relay');
  c.config = {rooms:[{id:'a', name:'Salon'}]};
  c.invalidate();
  c.choosePicked('b');
  c.openPicker('lang');
  c.choosePicked('xx');
  c.choosePicked('ro');
  assert.deepEqual(saved, []);
  assert.equal(storage.has('aura-domu:lang'), false);
});

test('brak urządzenia lub nieznana lista: okienko się nie otwiera, a przycisk jest pusty', () => {
  const {c, dlg} = setup();
  for (const [kind, id] of [['room','switch.nie_ma'], ['room',''], ['inne','']]) {
    c.openPicker(kind,id);
    assert.equal(dlg.open, false);
    assert.equal(c.pickButton(kind,'',id), '');
  }
});

test('strzałki, Home i End przechodzą po opcjach', () => {
  const {c, dlg} = setup();
  const list = [0, 1, 2].map(i => ({i, focus() { c.shadowRoot.activeElement = this; }}));
  dlg.querySelectorAll = () => list;
  const press = key => { let stopped = false; c.pickerKey({key, preventDefault() { stopped = true; }}); return [c.shadowRoot.activeElement?.i, stopped]; };
  assert.deepEqual(press('ArrowDown'), [0, true]);
  assert.deepEqual(press('ArrowDown'), [1, true]);
  assert.deepEqual(press('End'), [2, true]);
  assert.deepEqual(press('ArrowDown'), [0, true]);
  assert.deepEqual(press('ArrowUp'), [2, true]);
  assert.deepEqual(press('Home'), [0, true]);
  assert.deepEqual(press('Tab'), [0, false]);
});

test('wybór ikony pokazuje samą ikonkę obok nazwy, inne okienka bez zmian', () => {
  const {c, dlg} = setup({entities:{'switch.relay':{icon:'gate'}}});
  assert.match(c.pickButton('devicon','devicon-pick','switch.relay'), /<i class="pick-ico"><svg[^]*<span>Brama<\/span>/);
  c.openPicker('devicon','switch.relay');
  assert.match(dlg.innerHTML, /data-val="gate" aria-pressed="true"><i class="pick-ico"><svg/);
  assert.match(dlg.innerHTML, /data-val="" aria-pressed="false"><i class="pick-ico"><\/i><span>/);
  c.closePicker();
  c.openPicker('lang');
  assert.equal(dlg.innerHTML.includes('pick-ico'), false);
});

test('okienko ikon ma własny podpis wyszukiwarki', () => {
  const {c, dlg} = setup();
  c.openPicker('devicon','switch.relay');
  assert.match(dlg.innerHTML, /placeholder="Szukaj ikony…"/);
});
