// Uwagi testerów 0.18.0 (2 grudnia): kierunek magazynu, próg mocy kotła, „Zaryglowane” na Domu, słabe baterie w stanie
// domu, sekcje Ochrony (kolejność, ukrycie, kamery na żywo, tylko słabe baterie), kolejność pokoi, wybór czujników energii.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pw = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W'}});
const pct = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}, ...extra});
const plain = v => JSON.parse(JSON.stringify(v));

test('magazyn liczący odwrotnie (EMMA): ⇅ w Ustawieniach albo `energy_page.invert` odwraca kierunek', () => {
  const c = cardWith(makeHass({entities:[pw('sensor.luna', -821), pct('sensor.luna_soc', 100)]}), {energy_page:{battery_power:'sensor.luna', battery_soc:'sensor.luna_soc'}});
  c.energyPrefs = {energy_sources:[], device_consumption:[]};
  assert.equal(c.energyNow().battery, -821);
  c.setPrefs(p=>{ p.energy.invert = ['sensor.luna']; });
  assert.equal(c.energyNow().battery, 821);
  c.setPrefs(p=>{ delete p.energy.invert; });
  c.config = {energy_page:{battery_power:'sensor.luna', invert:['sensor.luna']}}; c.invalidate();
  assert.equal(c.energyNow().battery, 821);
  // czujnik z panelu HA, który już ma „odwrócony” kierunek, przełącznik odwraca jeszcze raz
  const d = cardWith(makeHass({entities:[pw('sensor.luna', 500)]}), {});
  d.energyPrefs = {energy_sources:[{type:'battery', stat_energy_from:'a', stat_energy_to:'b', power_config:{stat_rate_inverted:'sensor.luna'}}], device_consumption:[]};
  assert.equal(d.energyNow().battery, -500);
  d.setPrefs(p=>{ p.energy.invert = ['sensor.luna']; });
  assert.equal(d.energyNow().battery, 500);
});

test('kocioł z czujnikiem mocy (Shelly 1PM): grzeje dopiero od progu, domyślnie 30 W', () => {
  const c = cardWith(makeHass({entities:[{id:'climate.t', state:'heat', attrs:{hvac_action:'idle'}}, pw('sensor.boiler_power', 8)]}), {heating_page:{source:'climate.t', boiler:'sensor.boiler_power'}});
  assert.equal(c.heatOn(), false);
  c._hass.states['sensor.boiler_power'].state = '120'; c.invalidate();
  assert.equal(c.heatOn(), true);
  assert.equal(c.heatOnState('sensor','0.05',{unit_of_measurement:'kW'}), true);
  c.config = {heating_page:{source:'climate.t', boiler:'sensor.boiler_power', boiler_on_power:200}}; c.invalidate();
  assert.equal(c.heatOn(), false);
  // czujnik bez jednostki mocy (np. stopień modulacji) działa jak dotąd: powyżej zera = grzeje
  assert.equal(c.heatOnState('sensor','3',{unit_of_measurement:'%'}), true);
});

test('Dom: kafelek Ochrona pokazuje „Zaryglowane”, gdy alarm rozbrojony, a zamki i bramy zamknięte', () => {
  const ents = lock => [{id:'alarm_control_panel.home', state:'disarmed'}, {id:'lock.front', state:lock}, {id:'cover.garage', state:'closed', attrs:{device_class:'garage'}}];
  const tile = lock => { const c = cardWith(makeHass({entities:ents(lock)}), {security_page:{alarm:'alarm_control_panel.home', locks:['lock.front','cover.garage']}}); return c.overview(c.getModel().rows, c.getModel().rooms); };
  assert.match(tile('locked'), /<span class="value">Zaryglowane<\/span>/);
  assert.match(tile('locked'), /Alarm: rozbrojony/);
  assert.match(tile('unlocked'), /<span class="value">Rozbrojony<\/span>/);
});

test('stan domu: słabe baterie i czujniki bez odczytu (bez telefonów)', () => {
  const c = cardWith(makeHass({entities:[pct('sensor.door_battery', 9), pct('sensor.window_battery', 80), pct('sensor.phone_battery', 5, {platform:'mobile_app'}),
    {id:'binary_sensor.door', state:'unavailable', attrs:{device_class:'door'}}]}), {});
  c.overview(c.getModel().rows, c.getModel().rooms);
  const s = c.snapshot;
  assert.deepEqual(plain(c.lowBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.door_battery']);
  assert.ok(s.chips.some(([g, t]) => g === 'bolt' && /1 słaba bateria/.test(t)), JSON.stringify(s.chips));
  assert.match(s.brief, /1 słaba bateria: sensor\.door_battery/);
  assert.match(s.brief, /Brak odczytu: binary_sensor\.door/);
});

function security(extra = {}) {
  const {AuraDomu, storage, run} = loadCard();
  const c = new AuraDomu();
  c._hass = makeHass({entities:[{id:'person.a', state:'home'}, {id:'camera.front', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.front?token=abc'}},
    pct('sensor.b1', 9), pct('sensor.b2', 90), pct('sensor.b3', 95)]});
  c.config = {security_page:{cameras:[{entity:'camera.front'}], batteries:['sensor.b1','sensor.b2','sensor.b3'], ...extra}};
  c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  return {c, html, storage, run};
}

test('Ochrona: kamery przed domownikami, domownicy domyślnie ukryci przy widocznej zakładce Osoby, sekcje można przesuwać i włączać', () => {
  const {c, html} = security();
  c.renderSecurity();
  assert.match(html['#security-cams'], /Kamery/);
  // gdy zakładka Osoby jest widoczna, sekcja Domownicy na dole Ochrony jest domyślnie ukryta
  assert.doesNotMatch(html['#security-rest'], /Domownicy/);
  assert.doesNotMatch(html['#security-body'], /Domownicy/);
  // kliknięcie chipa W domu przenosi do zakładki Osoby
  let navigated = '';
  c.navigate = p => { navigated = p; };
  c.secJump('people');
  assert.equal(navigated, 'persons');
  // ręczne włączenie przywraca sekcję Domownicy w Ochronie (i zapamiętuje wybór)
  c.editSec('sec-toggle', 'people'); c.renderSecurity();
  assert.match(html['#security-rest'], /Domownicy/);
  c.editSec('sec-toggle', 'people'); c.renderSecurity();
  assert.doesNotMatch(html['#security-rest'], /Domownicy/);
  c.editSec('sec-down', 'cameras'); c.editSec('sec-down', 'cameras'); c.renderSecurity();
  assert.deepEqual(c.secSections().slice(0,4).map(x=>x.key).join(), 'guard,locks,windows,cameras');
  c.editSec('sec-toggle', 'cameras'); c.renderSecurity();
  assert.equal(html['#security-cams'], '', 'ukryte kamery: pusto, bez obrazu');
  c.secEdit = true; c.renderSecurity();
  assert.match(html['#security-body'], /data-act="sec-toggle" data-val="people" aria-pressed="false"/);
  // gdy zakładka Osoby jest ukryta (persons: false), sekcja Domownicy w Ochronie jest domyślnie widoczna
  const d = security();
  d.c.config.persons = false;
  d.c.renderSecurity();
  assert.match(d.html['#security-rest'], /Domownicy/);
});

test('Ochrona: baterie tylko gdy słabe lub bez odczytu, „Pokaż wszystkie” rozwija listę, bez pustego pudełka gdy naładowane', () => {
  const {c, html} = security();
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.match(all, /data-id="sensor\.b1"/);
  assert.doesNotMatch(all, /data-id="sensor\.b2"/);
  assert.match(all, /Pokaż wszystkie \(3\)/);
  c.batAll = true; c.renderSecurity();
  assert.match(Object.values(html).join(''), /data-id="sensor\.b3"/);
  // gdy wszystkie baterie czujników są pełne, sekcja Baterie czujników nie pojawia się w Ochronie
  const full = security({batteries:['sensor.b2','sensor.b3']});
  full.c.renderSecurity();
  assert.doesNotMatch(Object.values(full.html).join(''), /Baterie czujników|Wszystkie baterie są naładowane/);
});

test('kamery na żywo: strumień z HA tylko po włączeniu, ze stałym adresem', () => {
  const {c, html, storage} = security();
  c.renderSecurity();
  assert.match(html['#security-cams'], /camera_proxy\/camera\.front\?token=abc&amp;t=\d+/);
  storage.set('aura-domu:camlive', 'on');
  c.renderSecurity();
  assert.match(html['#security-cams'], /camera_proxy_stream\/camera\.front\?token=abc&quot;/);
  assert.match(html['#security-cams'], /<iframe sandbox="allow-same-origin" tabindex="-1" aria-hidden="true"/);
  const live = html['#security-cams'];
  c.renderSecurity();
  assert.equal(html['#security-cams'], live);
  storage.set('aura-domu:camlive', 'off');
  c.renderSecurity();
  assert.doesNotMatch(html['#security-cams'], /iframe|camera_proxy_stream/);
});

test('kamery na żywo: wygaszacz i ukryta karta blokują ponowne otwarcie strumienia', () => {
  const {c, html, storage, run} = security();
  storage.set('aura-domu:camlive', 'on');
  c.saverOn = true;
  c.renderSecurity();
  assert.doesNotMatch(html['#security-cams'], /iframe|camera_proxy_stream/);
  c.saverOn = false;
  run('document.hidden = true');
  c.renderSecurity();
  assert.doesNotMatch(html['#security-cams'], /iframe|camera_proxy_stream/);
  run('document.hidden = false');
  c.renderSecurity();
  assert.match(html['#security-cams'], /camera_proxy_stream/);
});

test('kamery na żywo: zamknięcie usuwa wszystkie ramki i pozwala odtworzyć ten sam widok', () => {
  const {c, html, storage} = security();
  storage.set('aura-domu:camlive', 'on');
  c.renderSecurity();
  c.signatures['#security-cams'] = html['#security-cams'];
  let removed = 0;
  c.$ = sel => sel === '#security-cams' && {
    querySelectorAll: selector => selector === 'iframe' ? [1,2].map(()=>({remove(){ removed++; }})) : []
  };
  c.stopLiveCameras();
  c.stopLiveCameras();
  assert.equal(removed, 2);
  assert.equal(c.signatures['#security-cams'], undefined);
  const src = fs.readFileSync('src/aura-domu.js', 'utf8');
  assert.match(src, /\.cam:not\(:has\(img,iframe\)\) \.cam-label,\.cam:not\(:has\(img,iframe\)\) \.cam-label small/);
});

test('kolejność pokoi z Ustawień: przesunięcie zapisuje pozycje, reszta zostaje w swojej kolejności', () => {
  const c = cardWith(makeHass({entities:[{id:'light.a', state:'off'}]}), {rooms:[{id:'bath', name:'Bathroom'}, {id:'dress', name:'Dressing'}, {id:'master', name:'Master'}]});
  assert.deepEqual(plain(c.getModel().rooms.map(r=>r.id)), ['bath','dress','master']);
  c.moveRoom('room-up', 'master'); c.moveRoom('room-up', 'master');
  assert.deepEqual(plain(c.getModel().rooms.map(r=>r.id)), ['master','bath','dress']);
  c.moveRoom('room-up', 'master');
  assert.deepEqual(plain(c.getModel().rooms.map(r=>r.id)), ['master','bath','dress']);
  assert.equal(c.prefs().rooms.master.pos, 0);
});

test('Ustawienia: wybór czujników mocy i stanu magazynu, bez już wybranych', () => {
  const c = cardWith(makeHass({entities:[pw('sensor.anker', 300), pw('sensor.huawei', 400), pct('sensor.anker_soc', 50), {id:'sensor.temp', state:'20', attrs:{unit_of_measurement:'°C'}}]}), {});
  const ids = kind => plain(c.pickOptions('energy', kind).options.map(([v])=>v).filter(Boolean));
  assert.deepEqual(ids('battery_power'), ['sensor.anker','sensor.huawei']);
  assert.deepEqual(ids('battery_soc'), ['sensor.anker_soc']);
  c.picking = {kind:'energy', id:'battery_power'}; c.closePicker = () => {};
  c.choosePicked('sensor.anker');
  c.picking = {kind:'energy', id:'battery_power'};
  c.choosePicked('sensor.huawei');
  assert.deepEqual(plain(c.prefs().energy.battery_power), ['sensor.anker','sensor.huawei']);
  assert.deepEqual(ids('battery_power'), []);
  assert.equal(c.pickOptions('energy', 'nope'), null);
});

test('zamek z funkcją otwarcia (Aqara): „Otwórz drzwi” działa dopiero po drugim stuknięciu', async () => {
  const calls = [];
  const c = cardWith(makeHass({entities:[{id:'lock.front', state:'locked', attrs:{supported_features:1}}, {id:'lock.plain', state:'locked', attrs:{supported_features:0}}]}), {});
  c.call = async (...a) => { calls.push(a.slice(1, 4)); };
  c.queue = () => {}; c.stopSectionEnter = () => {};
  assert.match(c.lockTile({entity:'lock.front'}), /data-cmd="open"[^>]*>.*Otwórz drzwi/s);
  assert.doesNotMatch(c.lockTile({entity:'lock.plain'}), /data-cmd="open"/);
  await c.lockCmd('lock.front', 'open');
  assert.equal(calls.length, 0);
  assert.match(c.lockTile({entity:'lock.front'}), /class="mini arm" data-act="lock" data-cmd="open"/);
  // uzbrojone otwarcie nie odblokowuje zamka jednym stuknięciem
  await c.lockCmd('lock.front', 'unlock');
  assert.equal(calls.length, 0);
  await c.lockCmd('lock.front', 'unlock');
  await c.lockCmd('lock.front', 'open'); await c.lockCmd('lock.front', 'open');
  assert.deepEqual(plain(calls), [['lock','unlock',{entity_id:'lock.front'}], ['lock','open',{entity_id:'lock.front'}]]);
});

test('Rolety: jedna siatka na piętro, pokój podpisany na kafelku', () => {
  const blind = id => ({id, name:id, state:'closed', attrs:{device_class:'blind', current_position:0, supported_features:15}});
  const c = cardWith(makeHass({entities:[blind('cover.a'), blind('cover.b'), blind('cover.c')]}),
    {rooms:[{id:'d', name:'Dining', covers:['cover.a']}, {id:'k', name:'Kitchen', covers:['cover.b','cover.c']}]});
  let html = '';
  c.setHTML = (sel, v) => { if (sel === '#covers-body') html = v; };
  c.$ = () => ({textContent:''});
  c.renderCovers();
  assert.equal((html.match(/class="cards blind-cards"/g) || []).length, 1);
  assert.equal((html.match(/class="tile blind/g) || []).length, 3);
  assert.match(html, /cover\.a<small>Dining<\/small>/);
});

test('termostat (głowica, podłogówka): przyciski trybu, także włączenie wyłączonego; klimatyzacja bez zmian', async () => {
  const calls = [];
  const c = cardWith(makeHass({entities:[{id:'climate.trv', state:'off', attrs:{hvac_modes:['off','heat','auto'], current_temperature:20, temperature:21}},
    {id:'climate.one', state:'heat', attrs:{hvac_modes:['heat'], current_temperature:20, temperature:21}}]}), {});
  c.call = async (...a) => { calls.push(a.slice(1, 4)); };
  const html = c.climateCards([{entity:'climate.trv'}, {entity:'climate.one'}]);
  assert.equal((html.match(/data-act="hvac"/g) || []).length, 3);
  assert.match(html, /data-act="hvac" data-val="heat" data-id="climate.trv" aria-pressed="false" >/);
  assert.match(html, /data-val="off" data-id="climate.trv" aria-pressed="true" disabled/);
  // kolory tarczy: gradient obrócony z łukiem, zimno przy minusie
  assert.match(html, /gradientTransform="rotate\(-135 \.5 \.5\)"/);
});

test('Ochrona: rysunek domu na górze pokazuje okna, drzwi i domowników; wielkość Duży / Mały / Ukryty', () => {
  const {AuraDomu, storage} = loadCard();
  const c = new AuraDomu();
  c._hass = makeHass({entities:[{id:'person.a', state:'home'}, {id:'person.b', state:'not_home'}, {id:'lock.front', state:'unlocked'}, {id:'cover.gate', state:'closed', attrs:{device_class:'gate'}},
    {id:'binary_sensor.w1', state:'on', attrs:{device_class:'window'}}, {id:'binary_sensor.w2', state:'off', attrs:{device_class:'window'}}]});
  c.config = {security_page:{locks:['lock.front','cover.gate'], windows:['binary_sensor.w1','binary_sensor.w2']}};
  c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderSecurity();
  const body = html['#security-body'];
  assert.match(body, /class="weather-hero sec-hero" data-size="large" data-bad="false" data-warn="true"/);
  // rysunek Ochrony to od 0.19.7 ilustracja (obrazek), stan pokazują liczby i chipy obok
  assert.match(body, /data-scene-img="security"/);
  assert.match(body, /data-act="sec-jump" data-val="windows"/);
  assert.match(html['#security-rest'] + body, /<section class="block" data-sec="windows">/);
  storage.set('aura-domu:sechero', 'small'); c.renderSecurity();
  assert.match(html['#security-body'], /data-size="small"/);
  storage.set('aura-domu:sechero', 'hidden'); c.renderSecurity();
  assert.doesNotMatch(html['#security-body'], /sec-hero/);
  assert.match(html['#security-body'], /class="status-banner"/);
});
