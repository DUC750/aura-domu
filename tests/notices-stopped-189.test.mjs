// #189 pkt 1: komunikat „urządzenie przestało pracować”: czujnik mocy wybrany w Ustawieniach pokazuje prawie 0 W
// dłużej niż wybrany czas (np. pompa przydomowej oczyszczalni albo zamrażarka)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const ago = min => new Date(Date.now() - min * 6e4).toISOString();
const tap = (c, act, data = {}) => {
  const btn = {dataset:{act, ...data}, closest:() => null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
};
const home = () => {
  const hass = makeHass({
    areas:[{id:'garden', name:'Ogród'}, {id:'cellar', name:'Piwnica'}],
    entities:[
      {id:'sensor.pompa_power', name:'Pompa oczyszczalni', state:'0', attrs:{device_class:'power', unit_of_measurement:'W'}, area:'garden'},
      {id:'sensor.zamrazarka_power', name:'Zamrażarka', state:'0.4', attrs:{device_class:'power', unit_of_measurement:'W'}, area:'cellar'},
      {id:'sensor.kompresor_power', name:'Kompresor', state:'0.12', attrs:{unit_of_measurement:'kW'}},
      {id:'sensor.temp', name:'Temperatura', state:'21', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
    ],
  });
  hass.states['sensor.pompa_power'].last_changed = ago(45);
  hass.states['sensor.zamrazarka_power'].last_changed = ago(50);
  hass.states['sensor.kompresor_power'].last_changed = ago(120);
  return hass;
};
const card = () => {
  const c = cardWith(home(), {});
  c.queue = () => {};
  return c;
};
const stopped = c => c.noticeList(c.getModel().rows).filter(n => n.kind === 'stopped');

test('#189: bez wybranych urządzeń nie ma komunikatu; wybór pokazuje tylko czujniki mocy', () => {
  const c = card();
  assert.equal(c.noticeOn('stopped'), true);
  assert.equal(stopped(c).length, 0);
  const opts = c.pickOptions('ui', 'stop_devices').options.map(([id]) => id);
  assert.deepEqual(plain(opts.sort()), ['sensor.kompresor_power', 'sensor.pompa_power', 'sensor.zamrazarka_power']);
});

test('#189: prawie 0 W dłużej niż czas = komunikat „Ważne”; praca, brak odczytu i krótszy postój nie', () => {
  const c = card();
  c.setPrefs(q => { q.ui.stop_devices = ['sensor.pompa_power', 'sensor.zamrazarka_power', 'sensor.kompresor_power']; });
  // pompa: 0 W od 45 min, zamrażarka 0,4 W od 50 min (domyślnie 30 min), kompresor 120 W pracuje
  let notes = stopped(c);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].sev, 'alert');
  assert.equal(notes[0].glyph, 'plug');
  assert.match(notes[0].title, /^Nie pracują: /);
  assert.match(notes[0].title, /Zamrażarka/);
  assert.match(notes[0].title, /Pompa oczyszczalni/);
  assert.doesNotMatch(notes[0].title, /Kompresor/);
  assert.match(notes[0].text, /^0 W · od 50 min$/);
  // ważniejszy niż zwykłe ostrzeżenia: stoi na początku listy
  assert.equal(c.noticeList(c.getModel().rows)[0].kind, 'stopped');

  // dłuższy czas dla zamrażarki (cykl sprężarki): stuknięcie 30 → 60 min chowa ją
  tap(c, 'stop-min', {val:'sensor.zamrazarka_power', min:'30'});
  assert.deepEqual(plain(c.uiPrefs().stopped_min), {'sensor.zamrazarka_power':60});
  notes = stopped(c);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].title, 'Nie pracuje: Pompa oczyszczalni');

  // pompa ruszyła: komunikat znika; brak odczytu też nie jest postojem
  const set = v => { c.hass = {...c._hass, states:{...c._hass.states, 'sensor.pompa_power':{...c._hass.states['sensor.pompa_power'], ...v}}}; };
  set({state:'35', last_changed:ago(0)});
  assert.equal(stopped(c).length, 0);
  set({state:'unavailable'});
  assert.equal(stopped(c).length, 0);
  // znowu 0 W: postój liczy się od nowa (od zmiany stanu), więc komunikat jeszcze nie wraca
  set({state:'0', last_changed:ago(2)});
  assert.equal(stopped(c).length, 0);
});

test('#189: × chowa komunikat do kolejnego postoju; przełącznik wyłącza źródło', () => {
  const c = card();
  c.setPrefs(q => { q.ui.stop_devices = ['sensor.pompa_power']; });
  const [n] = stopped(c);
  assert.ok(n.dismiss);
  c.setPrefs(q => { q.ui.notice_seen = [n.key]; });
  assert.equal(stopped(c).length, 0);
  c.setPrefs(q => { q.ui.notice_seen = []; });
  tap(c, 'notice-src', {val:'stopped'});
  assert.equal(c.noticeOn('stopped'), false);
  assert.equal(stopped(c).length, 0);
});

test('#189: zapis ustawień odrzuca złe czasy i identyfikatory; Ustawienia pokazują urządzenie z czasem', () => {
  const c = card();
  c.setPrefs(q => { q.ui.stop_devices = ['sensor.pompa_power']; q.ui.stopped_min = {'sensor.pompa_power':180}; });
  assert.deepEqual(plain(c.stoppedDevices()), [{id:'sensor.pompa_power', min:180}]);
  c.setPrefs(q => { q.ui.stopped_min = {'sensor.pompa_power':7}; });
  assert.equal(c.uiPrefs().stopped_min, undefined);
  assert.equal(c.stoppedDevices()[0].min, 30);
  // cykl czasów: 6 godz. wraca do 15 min
  tap(c, 'stop-min', {val:'sensor.pompa_power', min:'360'});
  assert.equal(c.stoppedDevices()[0].min, 15);
  const out = {};
  c.setHTML = (sel, v) => { out[sel] = v; };
  const m = c.getModel();
  c.renderSettings(m.rooms, m.rows);
  const html = out['#settings-body'];
  assert.match(html, /Urządzenie przestało pracować/);
  assert.match(html, /Urządzenia, które mają stale pracować/);
  assert.match(html, /data-act="stop-min" data-val="sensor\.pompa_power" data-min="15"[^>]*>15 min</);
  assert.match(html, /data-id="stop_devices"/);
});
