// Ogrzewanie w mieszkaniu: same głowice grzejników bez kotła w HA → zakładka bez karty kotła (`heating_page.system: rooms`).
// Instalacje z kotłem (integracja kotła, termostat ścienny, gaz, własna konfiguracja bez `system`) zostają jak dotąd.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));

const areas = [{id:'wohn', name:'Wohnzimmer'}, {id:'schlaf', name:'Schlafzimmer'}];
const trv = (id, device, attrs = {}, extra = {}) => ({id, name:id, state:'heat', device, platform:'mqtt', attrs:{hvac_modes:['off','heat'], hvac_action:'idle', current_temperature:20, temperature:21, ...attrs}, ...extra});
// Sonoff TRVZB przez Zigbee2MQTT: głowica z nastawą otwarcia zaworu (to nie jest bieżące otwarcie)
const trvzb = (id, device, attrs) => [trv(id, device, attrs), {id:`number.${device}_valve_opening_degree`, name:'Valve opening degree', state:'100', device, platform:'mqtt', attrs:{unit_of_measurement:'%'}, category:'config'}];
const trvDevices = [{id:'d1', area:'wohn', name:'Heizung Wohnzimmer', manufacturer:'SONOFF', model:'Zigbee thermostatic radiator valve (TRVZB)'}, {id:'d2', area:'schlaf', name:'Heizung Schlafzimmer', manufacturer:'SONOFF', model:'TRVZB'}];
const apartment = (lang = 'pl', more = []) => makeHass({language:lang, areas, devices:trvDevices, entities:[...trvzb('climate.wohn', 'd1', {hvac_action:'heating', current_temperature:19.5, temperature:21}), ...trvzb('climate.schlaf', 'd2', {current_temperature:18, temperature:18}), ...more]});

function render(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}});
  c.queue = () => {};
  const scene = [];
  c.renderPageScene = (...a) => { scene.push(a); };
  c.renderHeating();
  return {body:html['#heating-body'], scene:scene[0]};
}

test('mieszkanie z samymi głowicami: konfiguracja automatyczna dostaje `system: rooms`, zakładka bez kotła', () => {
  const c = cardWith(apartment(), {});
  const p = c.effective().heating_page;
  assert.equal(p.system, 'rooms');
  assert.equal(c.heatSystem(), 'rooms');
  assert.equal(c.tabAvailable('heating'), true);
  const {body, scene} = render(c);
  assert.doesNotMatch(body, /boiler-art|Praca kotła dziś|Kocioł|Pompa obiegowa|Aktywne obiegi|Żądanie ciepła/);
  assert.match(body, /Przegląd/);
  // bis 6 Räume: Namen statt „1 / 2“
  assert.match(body, /Pokoje grzeją<\/span><b>Wohnzimmer</);
  assert.doesNotMatch(body, /1 \/ 2/);
  assert.match(body, /Najchłodniej<\/span><b>Schlafzimmer · 18/);
  assert.match(body, /Tryb ogrzewania/);
  assert.equal(scene[1], 'Ogrzewanie');
  assert.equal(scene[2], 'Grzeje');
});

test('mieszkanie: nastawa zaworu (valve_opening_degree) nie jest otwarciem, pokój bez grzania nie „prosi o ciepło”', () => {
  const c = cardWith(apartment(), {});
  const rooms = [...c.heatRooms()].sort((a, b) => a.climate.localeCompare(b.climate)).reverse(); // wohn, schlaf
  const st = rooms.map(r => c.heatRoomState(r));
  assert.deepEqual(plain(st.map(x => x.valve)), [null, null]);
  assert.deepEqual(plain(st.map(x => x.wants)), [true, false]);
  assert.deepEqual(plain(st.map(x => x.note)), ['grzeje', 'temperatura osiągnięta']);
});

test('mieszkanie: tryby ustawiają wszystkie pokoje tak samo, bez termostatu głównego', () => {
  const c = cardWith(apartment(), {});
  const [, comfort] = c.heatPlan('comfort');
  assert.deepEqual(plain(comfort.map(([s, d]) => [s, d.entity_id, d.temperature])).sort(), [['set_temperature','climate.schlaf',21], ['set_temperature','climate.wohn',21]]);
  const [, eco] = c.heatPlan('eco');
  assert.deepEqual(plain(eco.map(([, d]) => d.temperature)), [18, 18]);
  assert.deepEqual(plain(c.heatModes().map(([k]) => k)), ['comfort','eco','boost']);
  assert.equal(c.heatCurrent(), null);
  c._hass.states['climate.wohn'].attributes.temperature = 18; c.invalidate();
  assert.equal(c.heatCurrent(), 'eco');
});

test('mieszkanie: głowice z presetami eco/none dostają Auto i preset Eco', () => {
  const pr = {preset_modes:['none','eco','boost'], preset_mode:'none'};
  const hass = makeHass({areas, devices:trvDevices, entities:[trv('climate.wohn', 'd1', pr), trv('climate.schlaf', 'd2', pr)]});
  const c = cardWith(hass, {});
  assert.equal(c.heatSystem(), 'rooms');
  assert.deepEqual(plain(c.heatModes().map(([k]) => k)), ['auto','comfort','eco','boost']);
  assert.deepEqual(plain(c.heatPlan('eco')[1].map(([s, d]) => [s, d.preset_mode])), [['set_preset_mode','eco'], ['set_preset_mode','eco']]);
  assert.deepEqual(plain(c.heatPlan('auto')[1].map(([, d]) => d.entity_id)).sort(), ['climate.schlaf','climate.wohn']);
  assert.equal(c.heatCurrent(), 'comfort'); // 21° w każdym pokoju
  for (const id of ['climate.wohn','climate.schlaf']) c._hass.states[id].attributes.temperature = 20.5;
  c.invalidate();
  assert.equal(c.heatCurrent(), 'auto');
});

test('mieszkanie po niemiecku: Übersicht, bez Heizkessel', () => {
  const c = cardWith(apartment('de'), {});
  const {body} = render(c);
  assert.match(body, /Übersicht/);
  assert.match(body, /Heizende Räume/);
  assert.match(body, /Kältester Raum/);
  assert.doesNotMatch(body, /Heizkessel|Kessellaufzeit/);
});

test('dom z kotłem: termostat Nest zostawia kartę kotła i YAML bez `system`', () => {
  const c = cardWith(apartment('pl', [{id:'climate.nest', name:'Nest', state:'heat', area:'wohn', platform:'nest', attrs:{hvac_modes:['off','heat'], hvac_action:'heating', current_temperature:20, temperature:21, preset_modes:['none','eco']}}]), {});
  const p = c.effective().heating_page;
  assert.equal('system' in p, false);
  assert.equal(c.heatSystem(), 'boiler');
  const {body} = render(c);
  assert.match(body, /boiler-art/);
  assert.match(body, /Praca kotła dziś/);
});

test('dom z kotłem: integracja kotła (OpenTherm), gaz w `energy_page` albo encja nazwana jak kocioł', () => {
  const ot = cardWith(apartment('pl', [{id:'sensor.boiler_flame', state:'off', platform:'opentherm_gw'}]), {});
  assert.equal(ot.effective().heating_page.system, undefined);
  const gas = cardWith(apartment(), {energy_page:{gas_today_kwh:'sensor.gas'}});
  assert.equal(gas.effective().heating_page.system, undefined);
  const relay = cardWith(apartment('pl', [{id:'switch.heizkessel_relais', name:'Heizkessel', state:'off', platform:'shelly'}]), {});
  assert.equal(relay.effective().heating_page.system, undefined);
  assert.equal(relay.heatSystem(), 'boiler');
});

// rozpoznanie nie zależy od modelu: liczy się tylko brak źródła ciepła w HA
const vendor = (platform, attrs = {}, device) => ({id:`climate.${platform}_wohn`, name:'Thermostat Wohnzimmer', state:'heat', area:'wohn', device, platform, attrs:{hvac_modes:['off','heat','auto'], hvac_action:'idle', current_temperature:20.5, temperature:21, ...attrs}});
for (const [label, entity] of [
  ['tado', vendor('tado', {preset_modes:['home','away']})],
  ['Homematic IP', vendor('homematicip_cloud', {preset_modes:['boost','eco']})],
  ['Danfoss Ally (ZHA)', vendor('zha', {pi_heating_demand:12})],
  ['Eurotronic Spirit (deCONZ)', vendor('deconz', {valve:30})],
  ['Aqara E1 (Matter)', vendor('matter')],
  ['Bosch Smart Home', vendor('bosch_shc')],
  ['Tuya', vendor('tuya')],
  ['generic_thermostat', vendor('generic_thermostat')],
  ['bez rejestru urządzeń i atrybutów', {id:'climate.raum', name:'Raum', state:'heat', area:'wohn', platform:'mqtt', attrs:{hvac_modes:['heat'], current_temperature:20, temperature:21}}],
]) {
  test(`mieszkanie bez kotła rozpoznane niezależnie od modelu: ${label}`, () => {
    const c = cardWith(makeHass({areas, entities:[entity]}), {});
    assert.equal(c.effective().heating_page.system, 'rooms');
    assert.equal(c.heatSystem(), 'rooms');
    const b = cardWith(makeHass({areas, entities:[entity, {id:'sensor.therme_vorlauf', name:'Therme Vorlauf', state:'45', platform:'mqtt'}]}), {});
    assert.equal(b.heatSystem(), 'boiler');
  });
}

test('własna konfiguracja bez `system` zostaje przy kotle; `system: rooms` i `system: auto` zmieniają widok', () => {
  const cfg = system => ({heating_page:{source:'climate.wohn', rooms:[{name:'Wohnzimmer', climate:'climate.wohn'}, {name:'Schlafzimmer', climate:'climate.schlaf'}], ...(system ? {system} : {})}});
  assert.equal(cardWith(apartment(), cfg()).heatSystem(), 'boiler');
  assert.match(render(cardWith(apartment(), cfg())).body, /boiler-art/);
  assert.equal(cardWith(apartment(), cfg('rooms')).heatSystem(), 'rooms');
  assert.equal(cardWith(apartment(), cfg('apartment')).heatSystem(), 'rooms');
  assert.equal(cardWith(apartment(), cfg('auto')).heatSystem(), 'rooms');
  assert.equal(cardWith(apartment(), cfg('boiler')).heatSystem(), 'boiler');
  const withBoiler = cardWith(apartment('pl', [{id:'binary_sensor.kessel', state:'on', platform:'vicare'}]), cfg('auto'));
  assert.equal(withBoiler.heatSystem(), 'boiler');
});

test('Better Thermostat i grupa głowic bez kotła: mieszkanie', () => {
  const bt = cardWith(makeHass({areas, entities:[{id:'climate.bt_wohn', name:'BT Wohnzimmer', state:'heat', area:'wohn', platform:'better_thermostat', attrs:{hvac_modes:['off','heat'], hvac_action:'idle', current_temperature:20, temperature:21}}]}), {});
  assert.equal(bt.effective().heating_page.system, 'rooms');
  const grp = cardWith(makeHass({areas, devices:trvDevices, entities:[trv('climate.a', 'd1'), trv('climate.b', 'd2'),
    {id:'climate.group', name:'Gruppe', state:'heat', area:'wohn', platform:'climate_group', attrs:{hvac_modes:['off','heat'], hvac_action:'idle', current_temperature:20, temperature:21, entity_id:['climate.a','climate.b']}}]}), {});
  assert.equal(grp.effective().heating_page.system, 'rooms');
});

test('mieszkanie: zakładka Ogrzewanie widoczna jak w domu (ten sam układ), przełącznik w Ustawieniach ją ukrywa', () => {
  const c = cardWith(apartment(), {});
  assert.equal(c.tabVisible('heating'), true);
  c.toggleTab('heating');
  assert.equal(c.tabVisible('heating'), false);
  const {body} = render(cardWith(apartment(), {}));
  assert.match(body, /class="heat-grid"/);
  assert.match(body, /class="heat-foot rooms-foot no-gas"/);
  assert.doesNotMatch(body, /Heizdauer heute|Ogrzewanie dziś|Praca kotła/); // in der Wohnung keine Laufzeit-Kachel
  assert.doesNotMatch(body, /Gas heute|Gaz dziś/);
  assert.match(body, /Ciepło 21°/); assert.match(body, /Oszczędnie 18°/); assert.match(body, /Dogrzej \+1°/);
  assert.match(body, /Wszystkie pokoje<\/span><span class="ac-step">.*data-act="heat-all"/);
  assert.match(render(cardWith(apartment('pl', [{id:'sensor.gas', state:'3.2', platform:'mqtt', attrs:{unit_of_measurement:'kWh', device_class:'gas'}}]), {heating_page:{source:'climate.wohn', system:'rooms', gas_kwh:'sensor.gas', rooms:[{name:'W', climate:'climate.wohn'}]}})).body, /Gaz dziś/);
});

test('Ustawienia „Rodzaj domu”: Mieszkanie wygrywa z własnym `heating_page` bez `system`, Dom wygrywa z automatem; `system` w YAML ma pierwszeństwo', () => {
  const own = {heating_page:{source:'climate.wohn', rooms:[{name:'Wohnzimmer', climate:'climate.wohn'}, {name:'Schlafzimmer', climate:'climate.schlaf'}]}};
  const setHome = (c, type) => c.setPrefs(p => { if (type) p.rooms['@home'] = {type}; else delete p.rooms['@home']; });
  const c = cardWith(apartment(), own);
  assert.equal(c.homeType(), 'auto');
  assert.equal(c.heatSystem(), 'boiler');
  assert.equal(c.tabVisible('heating'), true);
  setHome(c, 'apartment');
  assert.equal(c.homeType(), 'apartment');
  assert.equal(c.heatSystem(), 'rooms');
  assert.equal(c.tabVisible('heating'), true);
  assert.match(c.homeTypeTile(), /data-mode="apartment" aria-pressed="true"/);
  const a = cardWith(apartment(), {});
  assert.equal(a.heatSystem(), 'rooms');
  setHome(a, 'house');
  assert.equal(a.heatSystem(), 'boiler');
  assert.equal(a.tabVisible('heating'), true);
  assert.match(render(a).body, /boiler-art/);
  setHome(a, null);
  assert.equal(a.heatSystem(), 'rooms');
  const yaml = cardWith(apartment(), {heating_page:{...own.heating_page, system:'boiler'}});
  setHome(yaml, 'apartment');
  assert.equal(yaml.heatSystem(), 'boiler');
});

test('Ustawienia „Rodzaj domu”: bez termostatów grzewczych kafelka nie ma; po niemiecku „Wohnart”', () => {
  assert.equal(cardWith(makeHass({areas}), {}).homeTypeTile(), '');
  const html = cardWith(apartment('de'), {}).homeTypeTile();
  assert.match(html, /Wohnart/);
  assert.match(html, /Wohnung ohne Heizkessel/);
});

function renderClimate(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}});
  c.queue = () => {};
  c.renderClimate(c.getModel().rooms);
  return html['#climate-body'];
}

test('Klimat w mieszkaniu wygląda jak w domu: bez trybów ogrzewania; bez klimatyzacji tytuł „Termostaty”', () => {
  const c = cardWith(apartment('de'), {});
  const body = renderClimate(c);
  assert.doesNotMatch(body, /data-act="heat-mode"/);
  // Thermostate stehen im Reiter Heizung, Klima verweist nur dorthin (keine Doppelung)
  assert.doesNotMatch(body, />Thermostate</);
  assert.match(body, /data-go="heating"[^>]*>.*Heizungsthermostate: 2 · steuern im Reiter Heizung/);
  // Reiter Heizung ausgeblendet: Thermostate wieder in Klima wie im Original
  c.toggleTab('heating');
  const hidden = renderClimate(c);
  assert.match(hidden, />Thermostate</); assert.doesNotMatch(hidden, /heat-link/);
});

test('Klimat w domu z kotłem: bez trybów; sama klimatyzacja: tytuł „Klimatyzacja”', () => {
  const house = cardWith(apartment('pl', [{id:'sensor.boiler_flame', state:'off', platform:'opentherm_gw'}]), {});
  assert.doesNotMatch(renderClimate(house), /data-act="heat-mode"/);
  const ac = cardWith(makeHass({areas, entities:[{id:'climate.ac', name:'AC', state:'cool', area:'wohn', platform:'daikin', attrs:{hvac_modes:['off','cool','heat','dry','fan_only'], current_temperature:24, temperature:22}}]}), {});
  assert.match(renderClimate(ac), />Klimatyzacja</);
});

test('tytuły: pokój i Klimat według urządzeń (termostat, klimatyzacja, oba)', () => {
  const ac = {id:'climate.ac', name:'AC', state:'cool', area:'wohn', platform:'daikin', attrs:{hvac_modes:['off','cool','heat','dry','fan_only'], current_temperature:24, temperature:22}};
  const t = trv('climate.trv', null, {}, {area:'wohn'});
  const titles = ents => { const c = cardWith(makeHass({language:'de', areas, entities:ents}), {}); c.setPrefs(q => { q.ui.heating_tab = true; }); return [c.climateTitle(ents.map(e => ({entity:e.id}))), renderClimate(c)]; };
  let [room, tab] = titles([t]);
  assert.equal(room, 'Ogrzewanie'); assert.match(tab, /Heizungsthermostate: 1/);
  [room, tab] = titles([ac]);
  assert.equal(room, 'Klimatyzacja'); assert.match(tab, />Klimaanlage</);
  [room, tab] = titles([t, ac]);
  // Klimaanlage bleibt in Klima, der Heizungsthermostat steht im Reiter Heizung
  assert.equal(room, 'Ogrzewanie i klimatyzacja'); assert.match(tab, />Klimaanlage</); assert.match(tab, /Heizungsthermostate: 1/);
});

test('mieszkanie: pokój o ponad 1° cieplejszy od zadanej nie liczy się jako grzejący; nieznany tryb bez chipa „Heizmodus: —”', () => {
  const hass = makeHass({language:'de', areas, devices:trvDevices, entities:[trv('climate.wohn', 'd1', {hvac_action:'heating', current_temperature:20.4, temperature:16, valve_open_percent:40}), trv('climate.schlaf', 'd2', {hvac_action:'heating', current_temperature:16.2, temperature:16})]});
  const c = cardWith(hass, {});
  const st = [...c.heatRooms()].map(r => [r.climate, c.heatRoomState(r).wants]);
  assert.deepEqual(plain(Object.fromEntries(st)), {'climate.wohn':false, 'climate.schlaf':true});
  const {body} = render(c);
  assert.doesNotMatch(body, /Heizmodus: —/);
});

test('mieszkanie: przyciski z temperaturą, „Wszystkie pokoje” plus/minus ustawia jedną nastawę wszędzie, dom bez zmian', async () => {
  const c = cardWith(apartment('de'), {});
  const {body} = render(c);
  assert.match(body, /Warm 21°/); assert.match(body, /Sparen 18°/); assert.match(body, /Aufheizen \+1°/);
  assert.match(body, /Alle Räume/); assert.doesNotMatch(body, /Komfort|Boost/);
  // średnia nastaw 21 i 18 → 19,5; plus o pół stopnia → 20
  assert.equal(c.heatAllNow(), 19.5);
  const calls = [];
  c.call = async (key, domain, service, data) => { calls.push([key, domain, service, plain(data)]); return true; };
  c.toast = () => {}; c.queue = () => {};
  c.heatAllStep(0.5); c.heatAllStep(0.5);
  assert.equal(c.heatAllT, 20.5);
  clearTimeout(c.heatAllTimer);
  await c.heatAllApply();
  assert.deepEqual(calls.map(x => [x[2], x[3].entity_id, x[3].temperature]).sort(), [['set_temperature','climate.schlaf',20.5], ['set_temperature','climate.wohn',20.5]]);
  assert.equal(c.heatAllT, null);
  // granice termostatu
  const lim = cardWith(apartment('pl', []), {});
  lim.queue = () => {};
  for (let i = 0; i < 40; i++) lim.heatAllStep(0.5);
  clearTimeout(lim.heatAllTimer);
  assert.equal(lim.heatAllT, 30);
  // Dogrzej w mieszkaniu: każdy pokój o 1° wyżej
  assert.deepEqual(plain(c.heatPlan('boost')[1].map(([, d]) => [d.entity_id, d.temperature])).sort(), [['climate.schlaf',19], ['climate.wohn',22]]);
});

test('dom z kotłem: tryby Komfort/Eco/Boost jak w oryginale, bez „Wszystkie pokoje”', () => {
  const c = cardWith(apartment('pl', [{id:'binary_sensor.heizkessel_brenner', name:'Heizkessel Brenner', state:'off', platform:'mqtt'}]), {});
  assert.equal(c.heatSystem(), 'boiler');
  const tile = c.heatModesTile();
  assert.match(tile, />Komfort</); assert.match(tile, />Eco</); assert.match(tile, />Boost</);
  assert.doesNotMatch(tile, /heat-all|Ciepło/);
});

// plan ogrzewania: Aura zapisuje w HA pomocnika „Harmonogram” i automatyzację, które przełączają termostaty bez panelu
const HA_DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
// pomocnik „Harmonogram” jak w HA 2026.12: zapis odrzuca bloki puste i nakładające się, koniec doby to 24:00:00, lista oddaje to, co zapisane
function haSchedules(log) {
  const items = new Map(), names = {};
  const store = (id, msg) => {
    const item = {...items.get(id), id, name:msg.name, icon:msg.icon};
    for (const d of HA_DAYS) {
      if (!msg[d]) continue;
      const list = [...msg[d]].sort((a, b) => a.from < b.from ? -1 : 1);
      list.forEach((b, i) => {
        for (const t of [b.from, b.to]) if (!/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$|^24:00:00$/.test(t)) throw {code:'invalid_format', message:t};
        if (b.from >= b.to) throw {code:'invalid_format', message:'Invalid time range'};
        if (i && list[i - 1].to > b.from) throw {code:'invalid_format', message:'Overlapping times'};
      });
      item[d] = list;
    }
    items.set(id, item);
    return item;
  };
  const call = async msg => {
    if (msg.type === 'schedule/list') return structuredClone([...items.values()]);
    // Aura's own delayed settings save is not a heating request (on a busy computer it lands in the middle of a test)
    if (!/^frontend\/(get|set)_user_data$/.test(msg.type)) log.push(plain(msg));
    if (msg.type === 'schedule/create') { const id = `sch${items.size + 1}`; names[id] = items.size ? `schedule.aura_heizplan_${items.size + 1}` : 'schedule.aura_heizplan'; return store(id, plain(msg)); }
    if (msg.type === 'schedule/update') { if (!items.has(msg.schedule_id)) throw {code:'not_found'}; return store(msg.schedule_id, plain(msg)); }
    if (msg.type === 'schedule/delete') { if (!items.delete(msg.schedule_id)) throw {code:'not_found'}; return null; }
    if (msg.type === 'config/entity_registry/list') return Object.entries(names).map(([unique_id, entity_id]) => ({platform:'schedule', unique_id, entity_id}));
    return {};
  };
  return {items, call};
}
function planHass(c, admin = true) {
  // stored: automatyzacja zapisana w HA (GET zwraca ją razem z id, jak edytor HA; brak = 404)
  const ws = [], api = [], ha = {stored:null, reads:0}, {items, call} = haSchedules(ws);
  c._hass.user = {is_admin:admin};
  c._hass.callWS = call;
  c._hass.callApi = async (method, path, body) => {
    if (method === 'GET') { ha.reads++; if (ha.stored) return structuredClone(ha.stored); throw {status_code:404, error:'Response error: 404'}; }
    api.push([method, path, plain(body ?? null)]);
    ha.stored = method === 'DELETE' ? null : {id:'aura_domu_heating_plan', ...plain(body)};
    return {result:'ok'};
  };
  c.toast = () => {}; c.queue = () => {}; c.$ = () => null; c.openEditor = () => {};
  return {ws, api, ha, items};
}

test('plan ogrzewania: bez planu kafelek zaprasza do ustawienia (tylko administrator), w domu i w mieszkaniu', () => {
  const c = cardWith(apartment('de'), {});
  planHass(c, true);
  assert.match(c.hpTile(), /Heizplan/); assert.match(c.hpTile(), /Kein Plan/); assert.match(c.hpTile(), /data-act="hp-open"/);
  // Wohnung: Heizplan im unteren Reihe neben Heizmodus
  assert.match(render(c).body, /class="heat-foot rooms-foot no-gas">[\s\S]*Heizmodus[\s\S]*tile plan-tile/);
  const u = cardWith(apartment('de'), {});
  planHass(u, false);
  assert.doesNotMatch(u.hpTile(), /hp-open/); assert.match(u.hpTile(), /Einrichten kann nur ein HA-Administrator/);
  const h = cardWith(apartment('pl', [{id:'binary_sensor.heizkessel_brenner', name:'Heizkessel Brenner', state:'off', platform:'mqtt'}]), {});
  planHass(h, true);
  assert.equal(h.heatSystem(), 'boiler');
  assert.match(render(h).body, /class="heat-plan"/);
});

test('plan ogrzewania: zapis tworzy Harmonogram (codziennie 6:00–22:00) i automatyzację dla wszystkich termostatów', async () => {
  const c = cardWith(apartment('de'), {});
  const {ws, api} = planHass(c);
  c.hpOpen();
  assert.deepEqual(plain(c.hpDraft), {from:'06:00', to:'22:00', tw:21, ts:18, rooms:{'climate.schlaf':null, 'climate.wohn':null}});
  c.hpStep('tw', 0.5); c.hpStep('ts', -0.5);
  c.hpDraft.from = '06:30';
  await c.hpSave(c.hpDraft);
  const create = ws.find(m => m.type === 'schedule/create');
  assert.equal(create.name, 'Aura Heizplan');
  for (const d of ['monday','tuesday','wednesday','thursday','friday','saturday','sunday']) assert.deepEqual(create[d], [{from:'06:30:00', to:'22:00:00'}]);
  const [method, path, cfg] = api[0];
  assert.equal(method, 'POST'); assert.equal(path, 'config/automation/config/aura_domu_heating_plan');
  assert.equal(cfg.alias, 'Aura Heizplan');
  assert.deepEqual(cfg.triggers, [{trigger:'state', entity_id:'schedule.aura_heizplan', to:['on','off'], not_from:['unavailable','unknown'], id:'p0'}]);
  const [warm, save] = cfg.actions[0].choose;
  assert.deepEqual(warm.conditions, [{condition:'trigger', id:'p0'}, {condition:'state', entity_id:'schedule.aura_heizplan', state:'on'}]);
  assert.deepEqual(warm.sequence.map(a => [a.action, a.target.entity_id, a.data.temperature]), [['climate.set_temperature', ['climate.schlaf','climate.wohn'], 21.5]]);
  assert.deepEqual(save.conditions, [{condition:'trigger', id:'p0'}]);
  assert.deepEqual(save.sequence.map(a => [a.action, a.target.entity_id, a.data.temperature]), [['climate.set_temperature', ['climate.schlaf','climate.wohn'], 17.5]]);
  const {fp, sn, ...hp} = plain(c.hpPrefs());
  assert.equal(sn, 'Aura Heizplan');
  assert.match(fp, /^[0-9a-z]+-[0-9a-z]+$/);
  assert.deepEqual(hp, {from:'06:30', to:'22:00', tw:21.5, ts:17.5, sid:'sch1', eid:'schedule.aura_heizplan', ids:'climate.schlaf,climate.wohn'});
  assert.deepEqual(plain(c.hpDraft), null);
  // Warm/Sparen z planu to też wartości przycisków
  assert.equal(c.heatModesCfg().comfort.rooms, 21.5); assert.equal(c.heatModesCfg().eco.rooms, 17.5);
  // drugi zapis aktualizuje ten sam Harmonogram zamiast tworzyć nowy
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'off', attributes:{friendly_name:'Aura Heizplan'}};
  c.hpOpen(); c.hpDraft.to = '23:00';
  await c.hpSave(c.hpDraft);
  assert.equal(ws.filter(m => m.type === 'schedule/create').length, 1);
  assert.deepEqual(ws.find(m => m.type === 'schedule/update').monday, [{from:'06:30:00', to:'23:00:00'}]);
});

test('plan ogrzewania: okres przez północ to dwa bloki, równe godziny odrzucone, kafelek pokazuje stan i następną zmianę', async () => {
  const c = cardWith(apartment('de'), {});
  const {ws} = planHass(c);
  for (const day of plain(c.hpWeek({from:'22:00', to:'06:00'}))) assert.deepEqual(day, [{from:'00:00:00', to:'06:00:00'}, {from:'22:00:00', to:'24:00:00'}]);
  assert.deepEqual(plain(c.hpWeek({from:'07:00', to:'07:00'}))[0], []);
  await c.hpSave({from:'07:00', to:'07:00', tw:21, ts:18});
  assert.equal(ws.length, 0);
  // stan z HA: automatyzacja włączona, Harmonogram wyłączony → teraz Sparen, następna zmiana z next_event
  await c.hpSave({from:'06:00', to:'22:00', tw:21, ts:18});
  const next = new Date(); next.setHours(6, 0, 0, 0);
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'off', attributes:{friendly_name:'Aura Heizplan', next_event:next.toISOString()}};
  c._hass.states['automation.aura_heizplan'] = {entity_id:'automation.aura_heizplan', state:'on', attributes:{id:'aura_domu_heating_plan', friendly_name:'Aura Heizplan'}};
  c.invalidate?.();
  const tile = c.hpTile();
  assert.match(tile, /Jetzt Sparen · ab 06:00 Warm/);
  assert.match(tile, /06:00–22:00: Warm 21°, sonst Sparen 18°/);
  assert.match(tile, /data-act="hp-toggle" aria-pressed="true"/);
  assert.match(tile, /Plan ändern/);
  c._hass.states['automation.aura_heizplan'].state = 'off';
  c.invalidate?.();
  assert.match(c.hpTile(), /Pausiert/);
});

test('plan ogrzewania: nowy termostat dopisywany do automatyzacji, usuwanie czyści HA', async () => {
  const c = cardWith(apartment('de'), {});
  const {api, ws} = planHass(c);
  await c.hpSave({from:'06:00', to:'22:00', tw:21, ts:18});
  c._hass.states['automation.aura_heizplan'] = {entity_id:'automation.aura_heizplan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'on', attributes:{}};
  c.invalidate?.();
  api.length = 0;
  c.hpSync();
  assert.equal(api.length, 0); // bez zmian w termostatach nic nie zapisuje
  c.hpTargets = () => ({src:null, ids:['climate.bad','climate.schlaf','climate.wohn']});
  await Promise.all([c.hpSync(), c.hpSync()]);
  assert.equal(api.length, 1);
  assert.deepEqual(api[0][2].actions[0].choose[1].sequence[0].target.entity_id, ['climate.bad','climate.schlaf','climate.wohn']);
  await c.hpDelete();
  assert.ok(api.some(([m, p]) => m === 'DELETE' && p === 'config/automation/config/aura_domu_heating_plan'));
  assert.ok(ws.some(m => m.type === 'schedule/delete' && m.schedule_id === 'sch1'));
  assert.deepEqual(plain(c.hpPrefs()), {});
});

test('plan ogrzewania: własne godziny pokoju = osobny Harmonogram i własna gałąź w tej samej automatyzacji', async () => {
  const c = cardWith(apartment('de'), {});
  const {ws, api} = planHass(c);
  c.hpOpen();
  c.hpOwn('climate.schlaf');
  assert.deepEqual(plain(c.hpDraft.rooms['climate.schlaf']), {from:'06:00', to:'22:00', tw:21, ts:18});
  c.hpDraft.rooms['climate.schlaf'].from = '20:00'; c.hpDraft.rooms['climate.schlaf'].to = '07:00';
  c.hpStep('ts', -1, 'climate.schlaf');
  const dlg = c.hpDialog();
  assert.match(dlg, /Schlafzimmer/); assert.match(dlg, /Wie alle Räume<\/button>/); assert.match(dlg, /Eigene Zeiten<\/button>/);
  await c.hpSave(c.hpDraft);
  const creates = ws.filter(m => m.type === 'schedule/create');
  assert.deepEqual(creates.map(m => m.name), ['Aura Heizplan', 'Aura Heizplan · Schlafzimmer']);
  assert.deepEqual(creates[1].monday, [{from:'00:00:00', to:'07:00:00'}, {from:'20:00:00', to:'24:00:00'}]);
  const cfg = api.at(-1)[2];
  assert.deepEqual(cfg.triggers.map(t => [t.entity_id, t.id]), [['schedule.aura_heizplan','p0'], ['schedule.aura_heizplan_2','p1']]);
  const seq = cfg.actions[0].choose.map(b => [b.conditions[0].id, b.conditions.length, b.sequence[0].target.entity_id, b.sequence[0].data.temperature]);
  assert.deepEqual(seq, [['p0',2,['climate.wohn'],21], ['p0',1,['climate.wohn'],18], ['p1',2,['climate.schlaf'],21], ['p1',1,['climate.schlaf'],17]]);
  assert.equal(c.hpRoomPrefs('climate.schlaf').eid, 'schedule.aura_heizplan_2');
  // Kachel nennt die eigenen Zeiten
  c._hass.states['automation.aura_heizplan'] = {entity_id:'automation.aura_heizplan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'on', attributes:{}};
  c._hass.states['schedule.aura_heizplan_2'] = {entity_id:'schedule.aura_heizplan_2', state:'off', attributes:{}};
  c.invalidate?.();
  assert.match(c.hpTile(), /Eigene Zeiten: Schlafzimmer 20:00–07:00/);
  // zurück zu „wie alle“: Harmonogram des Raums gelöscht, eine Gruppe
  c.hpOpen(); c.hpOwn('climate.schlaf');
  await c.hpSave(c.hpDraft);
  assert.ok(ws.some(m => m.type === 'schedule/delete' && m.schedule_id === 'sch2'));
  assert.equal(api.at(-1)[2].triggers.length, 1);
  assert.equal(c.hpRoomPrefs('climate.schlaf'), null);
});

test('Klima: Hinweis auf den Reiter Heizung hat ein kleines Symbol (CSS-Größe gesetzt)', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /\.tile\.heat-link svg\{width:20px;height:20px/);
});

test('Zuhause-Kachel Klima: in der Wohnung ohne eigene Wahl der Durchschnitt aller Räume statt eines zufälligen Raum-Thermostats, im Haus der Hauptthermostat', () => {
  const flat = cardWith(apartment('de'), {});
  assert.equal(flat.heatSystem(), 'rooms');
  assert.equal(flat.climatePref().mode, 'all');
  assert.equal(flat.houseTemp().mode, 'all');
  // eigene Wahl in Einstellungen bleibt
  flat.setPrefs(p => { p.rooms['@climate'] = {mode:'thermostat'}; });
  assert.equal(flat.climatePref().mode, 'thermostat');
  const house = cardWith(apartment('de', [{id:'binary_sensor.heizkessel_brenner', name:'Heizkessel Brenner', state:'off', platform:'mqtt'}]), {});
  assert.equal(house.heatSystem(), 'boiler');
  assert.equal(house.climatePref().mode, 'thermostat');
});

test('Heizung in der Wohnung: heizende Räume mit Namen statt Anzahl, Chip mit höchstens 3 Namen und +n; keiner heizt = „keiner“', () => {
  const {body, scene} = render(cardWith(apartment('de'), {}));
  assert.deepEqual(plain(scene[4]), [['fire', 'Heizt: Wohnzimmer']]);
  assert.match(body, /Heizende Räume<\/span><b>Wohnzimmer</);
  const idle = render(cardWith(makeHass({language:'de', areas, devices:trvDevices, entities:[...trvzb('climate.wohn', 'd1', {current_temperature:21, temperature:21}), ...trvzb('climate.schlaf', 'd2', {current_temperature:18, temperature:18})]}), {}));
  assert.match(idle.body, /Heizende Räume<\/span><b>keiner</);
  assert.deepEqual(plain(idle.scene[4]), [['fire', '']]);
  const many = Array.from({length:7}, (_, i) => ({id:`r${i}`, name:`Raum ${i}`}));
  const devs = many.map((a, i) => ({id:`dv${i}`, area:a.id, name:`TRV ${i}`}));
  const ents = many.flatMap((a, i) => trvzb(`climate.r${i}`, `dv${i}`, {hvac_action:i < 3 ? 'heating' : 'idle', current_temperature:18, temperature:21}));
  const big = render(cardWith(makeHass({language:'de', areas:many, devices:devs, entities:ents}), {}));
  assert.match(big.body, /Heizende Räume<\/span><b>Raum 0, Raum 1, Raum 2</);
  const ents5 = many.flatMap((a, i) => trvzb(`climate.r${i}`, `dv${i}`, {hvac_action:i < 5 ? 'heating' : 'idle', current_temperature:18, temperature:21}));
  const five = render(cardWith(makeHass({language:'de', areas:many, devices:devs, entities:ents5}), {}));
  assert.deepEqual(plain(five.scene[4]), [['fire', 'Heizt: Raum 0, Raum 1, Raum 2 +2']]);
});

test('ohne Klimaanlage: Reiter Klima ausgeblendet, Heizung zeigt „Temperatur zu Hause“ und Räume ohne Thermostat; mit Klimaanlage bleibt Klima', () => {
  const bad = [{id:'sensor.bad_t', name:'Bad Temperatur', state:'22.4', area:'bad', platform:'mqtt', attrs:{unit_of_measurement:'°C', device_class:'temperature'}}, {id:'sensor.bad_h', name:'Bad Feuchte', state:'61', area:'bad', platform:'mqtt', attrs:{unit_of_measurement:'%', device_class:'humidity'}}];
  const hass = makeHass({language:'de', areas:[...areas, {id:'bad', name:'Badezimmer'}], devices:trvDevices, entities:[...trvzb('climate.wohn', 'd1', {hvac_action:'heating', current_temperature:19.5, temperature:21}), ...trvzb('climate.schlaf', 'd2', {current_temperature:18, temperature:18}), ...bad]});
  const c = cardWith(hass, {});
  assert.equal(c.tabVisible('heating'), true);
  assert.equal(c.tabVisible('climate'), false);
  const {body} = render(c);
  assert.match(body, /data-act="clim-settings"/); assert.match(body, /Temperatur zu Hause/);
  assert.match(body, /Weitere Räume/); assert.match(body, /Badezimmer/); assert.match(body, /61/);
  assert.doesNotMatch(body.slice(body.indexOf('Weitere Räume')), /Wohnzimmer/);
  // Klima-Kachel auf Zuhause führt dann zu Heizung
  let went = ''; c.navigate = p => { went = p; }; c.openGroup('climate');
  assert.equal(went, 'heating');
  // in den Einstellungen wieder eingeblendet: wie vorher, Heizung ohne Extras
  c.toggleTab('climate');
  assert.equal(c.tabVisible('climate'), true);
  assert.doesNotMatch(render(c).body, /Weitere Räume|clim-settings/);
  // mit Klimaanlage bleibt Klima sichtbar
  const ac = {id:'climate.ac', name:'AC', state:'cool', area:'wohn', platform:'daikin', attrs:{hvac_modes:['off','cool','heat','dry','fan_only'], current_temperature:24, temperature:22}};
  const withAc = cardWith(makeHass({language:'de', areas, devices:trvDevices, entities:[...trvzb('climate.wohn', 'd1', {}), ac]}), {});
  assert.equal(withAc.tabVisible('climate'), true);
});

test('heating mode switches on the first tap and the note says what was set', async () => {
  const c = cardWith(apartment('de'), {});
  const calls = [];
  c.call = async (key, domain, service, data) => { calls.push([domain, service, data]); return true; };
  c.toast = () => {};
  await c.heatMode('comfort');
  assert.ok(calls.length > 0);
  assert.ok(calls.every(([d]) => d === 'climate'));
  const {body} = render(c);
  assert.doesNotMatch(body, /class="preset arm"/);
  assert.doesNotMatch(body, /zweimal/);
  assert.ok(body.includes(c.heatPlan('comfort')[0].replace(/„|“/g, '')) || body.includes(c.heatPlan('comfort')[0]));
});

// #393: kilka przedziałów „Ciepło” na dobę (np. łazienka 6–8 i 17–20)
test('#393: plan z dwoma przedziałami: Harmonogram dostaje oba bloki, kafelek i okno pokazują oba', async () => {
  const c = cardWith(apartment('en'), {});
  const {ws} = planHass(c);
  c.hpOpen();
  assert.match(c.hpDialog(), /data-act="hp-slot-add" data-room=""/);
  c.hpSlotAdd();
  assert.deepEqual(plain(c.hpDraft).from2, '17:00');
  c.hpDraft.from = '06:00'; c.hpDraft.to = '08:00';
  const dlg = c.hpDialog();
  assert.match(dlg, /data-k="from2"[^>]*value="17:00"/); assert.match(dlg, /data-k="to2"[^>]*value="20:00"/);
  assert.match(dlg, /data-act="hp-slot-del" data-room="" data-n="1"/);
  assert.match(dlg, /Like all rooms: 06:00–08:00, 17:00–20:00/);
  await c.hpSave(c.hpDraft);
  const create = ws.find(m => m.type === 'schedule/create');
  for (const d of ['monday','sunday']) assert.deepEqual(create[d], [{from:'06:00:00', to:'08:00:00'}, {from:'17:00:00', to:'20:00:00'}]);
  assert.deepEqual([c.hpPrefs().from2, c.hpPrefs().to2], ['17:00', '20:00']);
  c._hass.states['automation.aura_plan'] = {entity_id:'automation.aura_plan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'off', attributes:{}};
  assert.match(c.hpTile(), /06:00–08:00, 17:00–20:00/);
  // ponowne otwarcie wczytuje drugi przedział
  c.hpOpen();
  assert.deepEqual([c.hpDraft.from2, c.hpDraft.to2], ['17:00', '20:00']);
});

test('#393: nakładające się i przez północ przedziały są łączone, puste odrzucone, najwyżej siedem', () => {
  const c = cardWith(apartment('en'), {});
  assert.deepEqual(plain(c.hpWeek({from:'06:00', to:'09:00', from2:'08:00', to2:'10:00', from3:'22:00', to3:'06:30'})[2]),
    [{from:'00:00:00', to:'10:00:00'}, {from:'22:00:00', to:'24:00:00'}]);
  assert.equal(c.hpValid({from:'06:00', to:'08:00', from2:'17:00', to2:'17:00'}), false);
  assert.equal(c.hpValid({from:'06:00', to:'08:00', from2:'17:00', to2:'20:00'}), true);
  // nieprawidłowe pola z kopii ustawień są pomijane
  assert.deepEqual(plain(c.hpSlots({from:'06:00', to:'08:00', from2:'x', to2:5})), [['06:00','08:00']]);
  planHass(c); c.hpOpen();
  for (let i = 0; i < 9; i++) c.hpSlotAdd();
  assert.deepEqual([c.hpDraft.from7, c.hpDraft.to7, c.hpDraft.from8], ['12:00', '14:00', undefined]);
  assert.doesNotMatch(c.hpDialog(), /hp-slot-add/);
  // usunięcie drugiego przesuwa trzeci na jego miejsce
  c.hpSlotDel('', 1);
  assert.deepEqual([c.hpDraft.from2, c.hpDraft.to2, c.hpDraft.from7], ['12:00', '14:00', undefined]);
});

test('#393: pokój z własnymi godzinami może mieć kilka przedziałów (łazienka), zapis waliduje każdy', async () => {
  const c = cardWith(apartment('en'), {});
  const {ws} = planHass(c);
  let toast = '';
  c.toast = t => { toast = t; };
  c.hpOpen(); c.hpOwn('climate.schlaf');
  const own = c.hpDraft.rooms['climate.schlaf'];
  own.from = '06:00'; own.to = '08:00';
  c.hpSlotAdd('climate.schlaf');
  own.from2 = '17:00'; own.to2 = '17:00';
  await c.hpSave(c.hpDraft);
  assert.equal(ws.filter(m => m.type === 'schedule/create').length, 0);
  assert.match(toast, /differ|różnić/);
  own.to2 = '20:00';
  await c.hpSave(c.hpDraft);
  const creates = ws.filter(m => m.type === 'schedule/create');
  assert.deepEqual(creates[0].monday, [{from:'06:00:00', to:'22:00:00'}]);
  assert.deepEqual(creates[1].monday, [{from:'06:00:00', to:'08:00:00'}, {from:'17:00:00', to:'20:00:00'}]);
  assert.deepEqual([c.hpRoomPrefs('climate.schlaf').from2, c.hpRoomPrefs('climate.schlaf').to2], ['17:00', '20:00']);
});

// ---------- #396: ręczne zmiany automatyzacji w HA ----------
async function savedPlan() {
  const c = cardWith(apartment('en'), {}), h = planHass(c), toasts = [];
  c.toast = t => { toasts.push(t); };
  await c.hpSave({from:'06:00', to:'22:00', tw:21, ts:18});
  c._hass.states['automation.plan'] = {entity_id:'automation.plan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'on', attributes:{}};
  c.invalidate?.();
  h.api.length = 0; h.ws.length = 0; toasts.length = 0;
  return {c, ...h, toasts};
}
const moreRooms = c => { c.hpTargets = () => ({src:null, ids:['climate.bad','climate.schlaf','climate.wohn']}); };
const edit = ha => { ha.stored.actions.push({action:'notify.phone', data:{message:'x'}}); };

test('#396: nowy termostat nie nadpisuje automatyzacji zmienionej ręcznie; kafelek prosi o decyzję', async () => {
  const {c, api, ha} = await savedPlan();
  edit(ha); moreRooms(c);
  c.hpTile(); await c.hpSync(); await new Promise(r => setTimeout(r, 0));
  assert.equal(api.length, 0);
  assert.equal(ha.stored.actions.length, 2);
  assert.match(c.hpTile(), /edited in Home Assistant, so Aura leaves it alone/);
});

test('#396: zapis i usunięcie pytają przy ręcznych zmianach, dopiero potwierdzenie działa', async () => {
  const {c, api, ws, ha} = await savedPlan();
  edit(ha); c.hpOpen();
  await c.hpSave(c.hpDraft);
  assert.deepEqual([api.length, ws.length, c.hpBusy], [0, 0, false]);
  assert.match(c.hpDialog(), /Saving from Aura will replace those changes/);
  assert.match(c.hpDialog(), /data-act="hp-save" data-force="1"/); assert.match(c.hpDialog(), /data-act="hp-keep"/);
  await c.hpDelete();
  assert.deepEqual([api.length, ws.length], [0, 0]);
  assert.match(c.hpDialog(), /data-act="hp-delete" data-force="1"/);
  await c.hpSave(c.hpDraft, true);
  assert.deepEqual(api.map(a => a[0]), ['POST']);
  assert.equal(ha.stored.actions.length, 1);
  // po zastąpieniu automatyzacja znów należy do Aury: zwykłe usunięcie bez pytania
  await c.hpDelete();
  assert.equal(ha.stored, null); assert.deepEqual(plain(c.hpPrefs()), {});
});

test('#396: plan zapisany przed odciskami: niezmieniony synchronizuje się dalej, zmieniony jest chroniony', async () => {
  for (const changed of [false, true]) {
    const {c, api, ha} = await savedPlan();
    c.setPrefs(p => { const {fp, ...old} = p.rooms['@heatplan']; p.rooms['@heatplan'] = old; });
    // HA może oddać pola w innej kolejności
    ha.stored = Object.fromEntries(Object.entries(ha.stored).reverse());
    if (changed) edit(ha);
    moreRooms(c); await c.hpSync();
    assert.equal(api.length, changed ? 0 : 1);
    assert.equal(Boolean(c.hpPrefs().fp), !changed);
  }
});

test('#396: błędy HA są widoczne i niczego nie kasują po drodze', async () => {
  const {c, ws, ha, toasts} = await savedPlan(), ok = c._hass.callApi;
  c._hass.callApi = async (m, ...a) => { if (m !== 'GET') throw {status_code:500}; return ok(m, ...a); };
  await c.hpDelete();
  assert.deepEqual(toasts, ['Could not delete the plan in Home Assistant.']);
  assert.equal(ws.length, 0); assert.ok(ha.stored); assert.equal(c.hpPrefs().sid, 'sch1');
  moreRooms(c); await c.hpSync();
  assert.match(c.hpTile(), /Could not update the plan in Home Assistant/);
  // bez odczytu nie ma zapisu
  let writes = 0;
  c._hass.callApi = async m => { if (m === 'GET') throw {status_code:500}; writes++; };
  c.hpOpen(); await c.hpSave(c.hpDraft); await c.hpDelete();
  assert.equal(writes, 0); assert.equal(ws.length, 0);
  // Harmonogram usunięty wcześniej ręcznie nie blokuje usunięcia planu
  c._hass.callApi = ok; c._hass.callWS = async m => { if (m.type === 'schedule/list') return []; throw {code:'not_found'}; };
  await c.hpDelete();
  assert.deepEqual(plain(c.hpPrefs()), {});
});

test('#400: domyślne „Dodaj godziny” od razu mówi, że godziny się łączą; kafelek pokazuje to, co dostaje HA', async () => {
  const c = cardWith(apartment('en'), {}), {ws} = planHass(c);
  c.hpOpen();
  assert.doesNotMatch(c.hpDialog(), /join together/);
  c.hpSlotAdd();
  assert.match(c.hpDialog(), /These hours join together\. Warm will be: 06:00–22:00\./);
  assert.equal(c.hpRange(c.hpDraft), '06:00–22:00');
  c.hpDraft.to = '08:00';
  assert.equal(c.hpOverlap(c.hpDraft), '');
  assert.equal(c.hpRange(c.hpDraft), '06:00–08:00, 17:00–20:00');
  // przez północ, do północy i cała doba
  assert.equal(c.hpRange({from:'22:00', to:'06:00', from2:'05:00', to2:'08:00'}), '22:00–08:00');
  assert.equal(c.hpRange({from:'17:00', to:'00:00'}), '17:00–00:00');
  assert.equal(c.hpRange({from:'00:00', to:'12:00', from2:'12:00', to2:'00:00'}), '00:00–24:00');
  await c.hpSave({from:'17:00', to:'00:00', tw:21, ts:18});
  assert.deepEqual(ws.find(m => m.type === 'schedule/create').monday, [{from:'17:00:00', to:'24:00:00'}]);
});

// ---------- #393: dni tygodnia ----------
const weekend = {from:'17:00', to:'00:00', days:'5', from2:'00:00', to2:'00:00', days2:'6', from3:'00:00', to3:'12:00', days3:'7'};
const block = (from, to) => ({from:`${from}:00`, to:`${to}:00`});
const later = () => new Promise(r => setTimeout(r, 0));

test('#393: od piątku 17:00 do niedzieli 12:00: HA dostaje trzy różne dni, kafelek i okno pokazują jeden okres', async () => {
  const c = cardWith(apartment('en'), {}), {ws} = planHass(c);
  c.hpOpen(); Object.assign(c.hpDraft, weekend);
  assert.match(c.hpDialog(), /Warm will be: Fri 17:00 – Sun 12:00\.|These hours join together\. Warm will be: Fri 17:00 – Sun 12:00\./);
  await c.hpSave(c.hpDraft);
  const create = ws.find(m => m.type === 'schedule/create');
  assert.deepEqual(HA_DAYS.map(d => create[d]), [[], [], [], [], [block('17:00','24:00')], [block('00:00','24:00')], [block('00:00','12:00')]]);
  c._hass.states['automation.plan'] = {entity_id:'automation.plan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
  c._hass.states['schedule.aura_heizplan'] = {entity_id:'schedule.aura_heizplan', state:'off', attributes:{}};
  c.invalidate?.();
  assert.match(c.hpTile(), /Fri 17:00 – Sun 12:00: Warm/);
  // zapis i ponowne otwarcie niczego nie gubią
  c.hpOpen();
  for (const [k, v] of Object.entries(weekend)) assert.equal(c.hpDraft[k], v, k);
  assert.deepEqual(plain(c.hpWeek(c.hpDraft)), HA_DAYS.map(d => create[d]));
});

test('#393: okres przez północ przechodzi na następny dzień, z niedzieli na poniedziałek', () => {
  const c = cardWith(apartment('en'), {});
  const week = o => plain(c.hpWeek(o));
  assert.deepEqual(week({from:'22:00', to:'06:00', days:'5'}), [[], [], [], [], [block('22:00','24:00')], [block('00:00','06:00')], []]);
  assert.deepEqual(week({from:'22:00', to:'06:00', days:'7'}), [[block('00:00','06:00')], [], [], [], [], [], [block('22:00','24:00')]]);
  assert.equal(c.hpRange({from:'22:00', to:'06:00', days:'7'}), 'Sun 22:00–06:00');
  assert.equal(c.hpRange({from:'17:00', to:'00:00', days:'7', from2:'00:00', to2:'09:00', days2:'1'}), 'Sun 17:00–09:00');
  assert.equal(c.hpRange({from:'06:00', to:'08:00', days:'12345', from2:'17:00', to2:'22:00', days2:'12345', from3:'08:00', to3:'23:00', days3:'67'}), 'Mon–Fri 06:00–08:00, 17:00–22:00; Sat, Sun 08:00–23:00');
  assert.equal(c.hpRange({from:'06:00', to:'08:00', from2:'17:00', to2:'22:00', days2:'5'}), 'Mon–Sun 06:00–08:00; Fri 17:00–22:00');
  assert.equal(c.hpRange({from:'00:00', to:'00:00', days:'67'}), 'Sat, Sun 00:00–24:00');
  assert.equal(c.hpRange({from:'00:00', to:'00:00'}), '00:00–24:00');
  // dokładnie doba od 17:00 do 17:00
  assert.equal(c.hpRange({from:'17:00', to:'00:00', days:'5', from2:'00:00', to2:'17:00', days2:'6'}), 'Fri 17:00 – Sat 17:00');
});

test('#393: każdy plan daje bloki, które HA przyjmie, a zapis minut zgadza się z wybranymi okresami', async () => {
  const c = cardWith(apartment('en'), {}), log = [], {call, items} = haSchedules(log);
  let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const clock = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  for (let k = 0; k < 300; k++) {
    const o = {}, warm = new Set();
    for (let n = 1; n <= 1 + rnd(7); n++) {
      const a = rnd(48) * 30, b = rnd(48) * 30, days = [1,2,3,4,5,6,7].filter(() => rnd(2)).join('') || '3', x = n > 1 ? n : '';
      if (a === b && a) continue;
      Object.assign(o, {[`from${x}`]:clock(a), [`to${x}`]:clock(b), [`days${x}`]:days});
      const len = a === b ? 1440 : (b - a + 1440) % 1440;
      for (const d of days) for (let m = 0; m < len; m += 30) warm.add(((Number(d) - 1) * 1440 + a + m) % 10080);
    }
    const week = plain(c.hpWeek(o)), item = await call({type:'schedule/create', name:'x', ...Object.fromEntries(HA_DAYS.map((d, i) => [d, week[i]]))});
    const got = new Set(), min = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    HA_DAYS.forEach((d, i) => item[d].forEach(b => { for (let m = min(b.from); m < min(b.to); m += 30) got.add(i * 1440 + m); }));
    assert.deepEqual([...got].sort(), [...warm].sort(), JSON.stringify(o));
  }
  assert.equal(items.size, 300);
});

test('#393: okno: dni i cały dzień przy każdym okresie, też w pokoju; bez dni nie da się zapisać', async () => {
  const c = cardWith(apartment('en'), {}), {ws, items} = planHass(c);
  let toast = ''; c.toast = t => { toast = t; };
  c.hpOpen();
  assert.equal([...c.hpDialog().matchAll(/data-act="hp-day"[^>]*aria-pressed="true"/g)].length, 7);
  assert.equal(c.hpDraft.days, undefined);
  for (const d of [5, 6]) c.hpDay('', 0, d);
  assert.equal(c.hpDraft.days, '12345');
  assert.match(c.hpDialog(), /Warm will be: Mon–Fri 06:00–22:00\./);
  c.hpDay('', 0, 6); c.hpDay('', 0, 5);
  assert.equal(c.hpDraft.days, undefined); // wszystkie dni = plan jak dotąd
  assert.doesNotMatch(c.hpDialog(), /Warm will be/);
  c.hpDraft.from = '07:00';
  c.hpAllDay('', 0);
  assert.deepEqual([c.hpDraft.from, c.hpDraft.to], ['00:00', '00:00']);
  assert.doesNotMatch(c.hpDialog(), /class="ed-input hp-time"/);
  c.hpAllDay('', 0);
  assert.deepEqual([c.hpDraft.from, c.hpDraft.to], ['07:00', '22:00']);
  // pokój startuje od wspólnych dni, potem ma własne
  c.hpDay('', 0, 6);
  c.hpOwn('climate.schlaf');
  assert.equal(c.hpDraft.rooms['climate.schlaf'].days, '123456');
  for (const d of [0, 1, 2, 3, 4, 5]) c.hpDay('climate.schlaf', 0, d);
  assert.match(c.hpDialog(), /Choose the days of the week/);
  await c.hpSave(c.hpDraft);
  assert.equal(ws.length, 0); assert.match(toast, /Choose the days/);
  c.hpDay('climate.schlaf', 0, 6);
  await c.hpSave(c.hpDraft);
  assert.deepEqual([items.get('sch1').sunday, items.get('sch1').saturday.length, items.get('sch2').sunday.length, items.get('sch2').monday], [[], 1, 1, []]);
  // to samo dla wspólnego planu bez dni
  c.hpOpen(); c.hpDraft.days = ''; toast = '';
  const before = ws.length;
  await c.hpSave(c.hpDraft);
  assert.equal(ws.length, before); assert.match(toast, /Choose the days/);
});

test('#393: usunięcie okresu przesuwa też jego dni', () => {
  const c = cardWith(apartment('en'), {});
  planHass(c); c.hpOpen(); Object.assign(c.hpDraft, weekend);
  c.hpSlotDel('', 1);
  assert.deepEqual([c.hpDraft.from2, c.hpDraft.to2, c.hpDraft.days2, c.hpDraft.from3, c.hpDraft.days3], ['00:00', '12:00', '7', undefined, undefined]);
  c.hpSlotAdd();
  assert.equal(c.hpDraft.days3, undefined);
});

test('#393: następna zmiana na kafelku: północ w środku okresu się nie liczy, dalsza ma nazwę dnia', () => {
  const c = cardWith(apartment('en'), {});
  c._hass.config = {...c._hass.config, time_zone:'Europe/Warsaw'};
  const spans = c.hpSpans(c.hpParts(weekend)), time = iso => c.hpTime(iso, spans);
  // 2099-01-02 to piątek: HA podaje „zmianę” o północy z piątku na sobotę (23:00 UTC)
  assert.match(time('2099-01-02T23:00:00Z'), /^Sun 12:00/);
  assert.match(time('2099-01-04T11:00:00Z'), /^Sun 12:00/);
  assert.match(time('2099-01-02T16:00:00Z'), /^Fri (17:00|05:00)/);
  // zmiana czasu w nocy z soboty na niedzielę (28.03.2099 → 29.03.2099)
  assert.match(time('2099-03-27T23:00:00Z'), /^Sun 12:00/);
  // cały tydzień ciepło: nie ma następnej zmiany
  assert.equal(c.hpTime('2099-01-02T23:00:00Z', c.hpSpans(c.hpParts({from:'00:00', to:'00:00'}))), '');
});

// ---------- ręczne zmiany w pomocniku „Harmonogram” ----------
test('plan sprzed 0.19.101 (bez dni) działa bez pytania i bez zapisu przy otwarciu', async () => {
  const {c, api, ws, items} = await savedPlan();
  c.setPrefs(p => { const {sn, ...old} = p.rooms['@heatplan']; p.rooms['@heatplan'] = old; });
  c.hpTile(); await later();
  assert.doesNotMatch(c.hpTile(), /changed in Home Assistant/);
  assert.match(c.hpTile(), /06:00–22:00: Warm/);
  assert.deepEqual([api.length, ws.length], [0, 0]);
  c.hpOpen(); assert.equal(c.hpDraft.days, undefined);
  await c.hpSave(c.hpDraft);
  assert.deepEqual([c.hpReview, api.length], [null, 1]);
  for (const d of HA_DAYS) assert.deepEqual(items.get('sch1')[d], [block('06:00','22:00')]);
});

test('godziny zmienione w Harmonogramie w HA: kafelek pokazuje prawdziwe, zapis i usunięcie pytają', async () => {
  const {c, api, ws, items} = await savedPlan();
  items.get('sch1').saturday = [block('09:00','23:00')];
  c.hpTile(); await later();
  assert.match(c.hpTile(), /Sat 09:00–23:00/);
  assert.match(c.hpTile(), /times shown here come from Home Assistant/);
  c.hpOpen();
  await c.hpSave(c.hpDraft);
  assert.deepEqual([api.length, ws.length, c.hpBusy, c.hpReview], [0, 0, false, 'save']);
  assert.match(c.hpDialog(), /times in the Schedule helper were changed[^<]*Saving from Aura/);
  assert.doesNotMatch(c.hpDialog(), /plan automation was changed/);
  await c.hpDelete();
  assert.deepEqual([api.length, ws.length, c.hpReview], [0, 0, 'delete']);
  assert.match(c.hpDialog(), /times in the Schedule helper were changed[^<]*Deleting the plan/);
  await c.hpSave(c.hpDraft, true);
  assert.deepEqual(items.get('sch1').saturday, [block('06:00','22:00')]);
  c.hpTile(); await later();
  assert.doesNotMatch(c.hpTile(), /changed in Home Assistant/);
  await c.hpDelete();
  assert.equal(items.size, 0);
});

test('Harmonogram pokoju zmieniony w HA: „Jak wszystkie” też najpierw pyta; zmieniona nazwa i ikona zostają', async () => {
  const {c, ws, items} = await savedPlan();
  c.hpOpen(); c.hpOwn('climate.schlaf'); await c.hpSave(c.hpDraft);
  c._hass.states['schedule.aura_heizplan_2'] = {entity_id:'schedule.aura_heizplan_2', state:'on', attributes:{}};
  c.invalidate?.();
  Object.assign(items.get('sch1'), {name:'Heizung', icon:'mdi:fire'});
  c.hpOpen(); c.hpStep('tw', .5); await c.hpSave(c.hpDraft);
  assert.deepEqual([items.get('sch1').name, items.get('sch1').icon, c.hpReview], ['Heizung', 'mdi:fire', null]);
  // dodatkowe dane bloku to też ręczna zmiana
  items.get('sch2').monday[0].data = {scene:'x'};
  c.hpOpen(); c.hpOwn('climate.schlaf'); ws.length = 0;
  await c.hpSave(c.hpDraft);
  assert.deepEqual([c.hpReview, ws.length, items.size], ['save', 0, 2]);
  await c.hpSave(c.hpDraft, true);
  assert.equal(items.size, 1);
});

test('bez odczytu Harmonogramu nic nie jest zapisywane; przerwany zapis można powtórzyć bez pytania', async () => {
  const {c, api, ws, items} = await savedPlan(), call = c._hass.callWS, send = c._hass.callApi;
  c._hass.callWS = async m => { if (m.type === 'schedule/list') throw {code:'unknown_error'}; return call(m); };
  c.hpOpen(); c.hpDraft.to = '21:00';
  await c.hpSave(c.hpDraft); await c.hpDelete();
  assert.deepEqual([api.length, ws.length], [0, 0]);
  c._hass.callWS = call;
  // pomocnik zapisany, automatyzacja nie: to zapis Aury, a nie ręczna zmiana
  c._hass.callApi = async (m, ...a) => { if (m === 'POST') throw {status_code:500}; return send(m, ...a); };
  await c.hpSave(c.hpDraft);
  assert.deepEqual(items.get('sch1').monday, [block('06:00','21:00')]);
  c.hpTile(); await later();
  assert.match(c.hpTile(), /06:00–21:00: Warm/); assert.doesNotMatch(c.hpTile(), /changed in Home Assistant/);
  c._hass.callApi = send;
  await c.hpSave(c.hpDraft);
  assert.deepEqual([c.hpReview, c.hpPrefs().to], [null, '21:00']);
});

test('Harmonogram usunięty w HA: zapis tworzy nowy, encja o zmienionej nazwie zostaje ta sama', async () => {
  const {c, ws, items} = await savedPlan();
  // zmieniona nazwa encji: ten sam pomocnik, bez drugiego
  delete c._hass.states['schedule.aura_heizplan']; c.invalidate?.();
  c.hpOpen(); await c.hpSave(c.hpDraft);
  assert.deepEqual([ws.filter(m => m.type === 'schedule/create').length, items.size], [0, 1]);
  items.clear();
  c.hpOpen(); await c.hpSave(c.hpDraft);
  assert.deepEqual([ws.filter(m => m.type === 'schedule/create').length, items.size], [1, 1]);
});

test('przyciski pokoju w oknie planu nie przełączają zakładki w tle', () => {
  const c = cardWith(apartment('en'), {});
  planHass(c); c.hpOpen();
  const went = []; c.navigate = (...a) => { went.push(a); };
  const tap = dataset => c.click({target:{closest:() => ({dataset, setAttribute() {}})}});
  tap({act:'hp-own', room:'climate.schlaf'});
  tap({act:'hp-slot-add', room:'climate.schlaf'});
  tap({act:'hp-day', room:'climate.schlaf', n:'1', day:'6'});
  tap({act:'hp-allday', room:'climate.schlaf', n:'0'});
  assert.deepEqual(plain(c.hpDraft.rooms['climate.schlaf']), {from:'00:00', to:'00:00', tw:21, ts:18, from2:'17:00', to2:'20:00', days2:'123456'});
  assert.deepEqual(went, []);
  tap({room:'wohn'});
  assert.deepEqual(went, [['room', 'wohn']]);
});

test('#393: krótkie nazwy dni mieszczą się na przyciskach w każdym języku', () => {
  for (const lang of ['pl','en','bg','cs','da','de','el','es','fr','hu','it','nl','pt','ro','ru','sk','sv','th','uk']) {
    const c = cardWith(apartment(lang), {}), names = [0,1,2,3,4,5,6].map(d => c.hpDayName(d));
    assert.equal(new Set(names).size, 7, `${lang}: ${names}`);
    for (const n of names) assert.ok(n && n.length <= 5, `${lang}: ${n}`);
  }
});

test('Heating plan: a thermostat added while the page is customised is not undone by Cancel (#396)', async () => {
  const {c, api} = await savedPlan();
  c.queue = () => {}; c.ui.page = 'heating'; c.tabEdit = 'heating'; c.openDraft('heating');
  moreRooms(c); await c.hpSync();
  assert.equal(api.length, 1);
  assert.equal(c.activeDraft().changes.size, 0, 'what is already in HA is not part of the draft');
  c.closeDraft();
  c.hpSynced = null; await c.hpSync();
  assert.equal(c.hpSyncNote, ''); assert.equal(api.length, 1);
  clearTimeout(c.prefsTimer);
});
