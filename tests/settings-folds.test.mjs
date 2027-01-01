import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Ustawienia: zwijane sekcje z krótkim stanem w nagłówku i podział trzech dużych kafelków (te same ustawienia).
const setup = ({language = 'pl'} = {}) => {
  const hass = makeHass({
    language,
    areas:[{id:'salon', name:'Salon'}, {id:'kuchnia', name:'Kuchnia'}],
    entities:[
      {id:'light.salon', name:'Lampa', area:'salon', state:'off'},
      {id:'light.kuchnia', name:'Kuchnia', area:'kuchnia', state:'on'},
      {id:'calendar.dom', name:'Dom', state:'off'},
      {id:'weather.dom', name:'Pogoda', state:'sunny'},
      {id:'sensor.grid', name:'Sieć', state:'500', attrs:{unit_of_measurement:'W', device_class:'power'}},
    ],
  });
  const cfg = {rooms:[{id:'salon', name:'Salon', lights:['light.salon']}, {id:'kuchnia', name:'Kuchnia', lights:['light.kuchnia']}]};
  const c = cardWith(hass, cfg);
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  const render = () => { const m = c.getModel(); c.renderSettings(m.rooms, m.rows); return html['#settings-body']; };
  return {c, render};
};
const sections = out => Object.fromEntries([...out.matchAll(/<section data-settings-section="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map(([, k, body]) => [k, body]));
const labels = body => [...body.matchAll(/<span class="label">(?:<svg[\s\S]*?<\/svg>)?([^<]*)<\/span>/g)].map(m => m[1]);

test('Ustawienia: każda sekcja to zwinięty <details>, nagłówek h2 w <summary> i krótki stan', () => {
  const {render} = setup();
  const secs = sections(render());
  assert.deepEqual(Object.keys(secs), ['appearance', 'home', 'energy', 'heating', 'devices', 'diagnostics', 'advanced']);
  for (const [key, body] of Object.entries(secs)) {
    assert.match(body, new RegExp(`^<details class="settings-fold" data-fold="${key}"><summary class="settings-sum"><h2 class="settings-sec-head" id="set-sec-${key}">`), key);
  }
  const state = key => secs[key].match(/<small class="settings-state">([^<]*)<\/small>/)?.[1];
  assert.equal(state('appearance'), 'Zakładki w menu: 4/4 · Automatyczny · Menu: Górne');
  assert.match(state('home'), /^Karty na Domu: \d+\/\d+ · Pokoje: 2\/2$/);
  assert.match(state('energy'), /^Czujniki energii: \d+$/);
  assert.equal(state('devices'), 'Zmienione: 0 · Ukryte: 0');
  assert.equal(state('advanced'), 'Twoje zmiany: 0');
  assert.equal(state('heating'), undefined);
});

test('Ustawienia: otwarta sekcja zostaje otwarta po odświeżeniu, „Szukaj w urządzeniach” otwiera Urządzenia', () => {
  const {c, render} = setup();
  const fold = {open:false};
  const sec = {dataset:{settingsSection:'devices'}, querySelector: sel => sel === 'details.settings-fold' ? fold : null, scrollIntoView() {}};
  c.$ = sel => sel === '#settings-body [data-settings-section="devices"]' ? sec : null;
  c.applySettingsSearch = () => {};
  c.setQuery = 'lampa';
  const btn = {dataset:{act:'set-search-devices'}, closest:()=>null};
  c.click({target:{closest:s => s === 'button' ? btn : null}, composedPath:()=>[btn], preventDefault(){}, stopPropagation(){}});
  assert.equal(fold.open, true);
  assert.deepEqual([...c.setOpen], ['devices']);
  delete c.$;
  const secs = sections(render());
  assert.match(secs.devices, /^<details class="settings-fold" data-fold="devices" open>/);
  assert.match(secs.home, /^<details class="settings-fold" data-fold="home">/);
  assert.doesNotMatch(render(), /settings-jump|settings-links/);
});

test('Ustawienia: trzy duże kafelki podzielone w tych samych sekcjach, wszystkie przyciski zostają', () => {
  const {render} = setup();
  const out = render(), secs = sections(out);
  assert.deepEqual(labels(secs.energy).slice(0, 4), ['Czujniki energii', 'Liczniki dzienne', 'Cena prądu', 'Szczyt mocy']);
  assert.match(secs.appearance, /Zakładki w menu[\s\S]*Menu i ekran Domu[\s\S]*Ten ekran[\s\S]*Wygaszacz i animacje[\s\S]*Język/);
  assert.match(secs.home, /Karty na Domu[\s\S]*Pokoje i piętra[\s\S]*>Dom i domownicy<[\s\S]*>Osoby<[\s\S]*>Kalendarze<[\s\S]*>Kosze<[\s\S]*>Pogoda<[\s\S]*Komunikaty na Domu/);
  assert.match(secs.energy, />Czujniki energii<[\s\S]*>Liczniki dzienne<[\s\S]*>Cena prądu<[\s\S]*>Szczyt mocy</);
  // kafelki: każdy przycisk z dawnych dużych kafelków jest w swojej sekcji
  const tileOf = (body, name) => body.split('<article').find(t => t.includes(`${name}</span>`)) || '';
  const screen = tileOf(secs.appearance, 'Ten ekran'), menu = tileOf(secs.appearance, 'Menu i ekran Domu'), saver = tileOf(secs.appearance, 'Wygaszacz i animacje');
  for (const act of ['theme-mode', 'clock-mode', 'kiosk-mode', 'screen-scale', 'screen-reset']) assert.match(screen, new RegExp(act), act);
  assert.match(secs.appearance, /settings-language[\s\S]*lang-pick/);
  for (const act of ['nav-mode', 'nav-style', 'room-menu', 'header-mode', 'home-cols']) assert.match(menu, new RegExp(act), act);
  for (const act of ['anim-mode', 'saver-time', 'saver-style', 'saver-test']) assert.match(saver, new RegExp(act), act);
  const home = tileOf(secs.home, 'Dom i domownicy'), people = tileOf(secs.home, 'Osoby'), cals = tileOf(secs.home, 'Kalendarze'), bins = tileOf(secs.home, 'Kosze'), weather = tileOf(secs.home, 'Pogoda');
  for (const id of ['quick', 'home_rooms', 'todo_lists', 'greeting_entity', 'energy_tile']) assert.match(home, new RegExp(`data-id="${id}"`), id);
  for (const id of ['people', 'pets']) assert.match(people, new RegExp(`data-id="${id}"`), id);
  assert.match(people, /data-key="pets_hidden"[\s\S]*data-key="persons_address"/);
  assert.match(cals, /data-id="calendars"[\s\S]*data-act="cal-hide-save"/);
  assert.match(bins, /data-id="bins_calendar"[\s\S]*data-act="bin-today"/);
  assert.match(weather, /data-id="weather_entity"[\s\S]*data-id="outdoor_temp"[\s\S]*data-key="pollen_web"/);
  const sensors = tileOf(secs.energy, 'Czujniki energii'), price = tileOf(secs.energy, 'Cena prądu'), peak = tileOf(secs.energy, 'Szczyt mocy');
  assert.match(sensors, /data-act="energy-add"/);
  assert.doesNotMatch(sensors, /price-pick|data-peak-field/);
  assert.match(price, /data-act="rate-currency"[\s\S]*price-pick/);
  assert.match(peak, /data-act="pick" data-pick="peak"[\s\S]*data-peak-field="limit"/);
  assert.doesNotMatch(peak, /<p>Szczyt mocy<\/p>/);
});

test('Ustawienia po angielsku: nowe tytuły kafelków', () => {
  const {render} = setup({language:'en'});
  const out = render();
  assert.match(out, />Menu and Home screen</);
  assert.match(out, />Screen saver and animations</);
});

test('wyszukiwarka otwiera zwinięte sekcje z wynikami, a po wyczyszczeniu wraca zapamiętany stan', () => {
  const cls = () => { const set = new Set(); return {toggle(k, v) { if (v) set.add(k); else set.delete(k); }, contains: k => set.has(k)}; };
  const node = text => ({textContent:text, classList:cls(), cloneNode() { return {textContent:text, querySelectorAll:() => []}; }, querySelectorAll:() => [], querySelector:() => ({textContent:text, cloneNode() { return {textContent:text, querySelectorAll:() => []}; }, querySelectorAll:() => []})});
  const makeSec = (key, title, tiles) => {
    const head = node(title), fold = {open:false};
    return {fold, dataset:{settingsSection:key}, classList:cls(),
      querySelector: sel => sel === '.settings-sec-head' ? head : sel === 'details.settings-fold' ? fold : null,
      querySelectorAll: sel => sel === 'article.tile' ? tiles : []};
  };
  const secs = [makeSec('appearance', 'Wygląd', [node('Wygaszacz i animacje')]), makeSec('home', 'Dom', [node('Kosze')]), makeSec('energy', 'Energia', [node('Cena prądu Waluta')])];
  const layout = {classList:cls(), querySelectorAll: sel => sel === '[data-settings-section]' ? secs : []};
  const {c} = setup();
  c.$ = sel => sel === '#settings-body' ? {querySelector: s => s === '.settings-layout' ? layout : null} : sel === '.set-empty' ? {hidden:true} : null;
  c.setOpen = new Set(['home']);
  c.setQuery = 'waluta';
  c.applySettingsSearch();
  assert.deepEqual(secs.map(s => s.fold.open), [false, false, true]);
  c.setQuery = '';
  c.applySettingsSearch();
  assert.deepEqual(secs.map(s => s.fold.open), [false, true, false]);
});

test('otwarcie sekcji: kafelki wyrastają z wklęsłego kółka (klasa enter), potem wraca zwykły stan', async () => {
  const {c} = setup();
  const cls = new Set(), tiles = [0, 1, 2].map(() => ({props:{}, style:{setProperty(k, v) { this.owner.props[k] = v; }}}));
  tiles.forEach(t => { t.style.owner = t; });
  const body = {classList:{add:k => cls.add(k), remove:k => cls.delete(k)}, querySelectorAll: sel => sel === '.tile, .settings-topic' ? tiles : []};
  const fold = {querySelector: sel => sel === '.settings-fold-body' ? body : null};
  let queued = 0;
  c.queue = () => { queued++; };
  c.playFoldEnter(fold);
  assert.equal(cls.has('enter'), true);
  assert.equal(c.enterSection, body, 'odświeżanie czeka do końca animacji');
  assert.deepEqual(tiles.map(t => t.props['--i']), [0, 1, 2]);
  c.stopSectionEnter();
  assert.equal(cls.has('enter'), false);
  assert.equal(c.enterSection, null);
});

test('styl: kółko w Ustawieniach przy górnej krawędzi kafelka, ten sam efekt co na zakładkach', () => {
  const css = loadCard().run('AURA_CSS');
  assert.match(css, /:is\(\.inner,\.settings-fold-body,\.settings-topic\)\.enter :is\(\.entity,\.tile,\.hour,\.day,\.bin-row\):not\(\.enter-skip\)::before/);
  // ta sama (lub wyższa) waga selektora co reguła ogólna, inaczej Ustawienia dostałyby kółko na środku kafelka
  assert.match(css, /:is\(\.settings-fold-body,\.settings-topic\)\.enter \.tile:not\(\.enter-skip\)\{animation-name:fold-emerge;/);
  assert.match(css, /:is\(\.settings-fold-body,\.settings-topic\)\.enter \.tile:not\(\.enter-skip\)::before\{top:var\(--cy\);/);
});

test('zamknięcie sekcji: kafelki chowają się w kółko (od dołu), potem sekcja się zwija i zapomina', async () => {
  const {c} = setup();
  const cls = new Set(), tiles = [0, 1, 2].map(() => { const t = {props:{}}; t.style = {setProperty:(k, v) => { t.props[k] = v; }}; return t; });
  const body = {classList:{add:k => cls.add(k), remove:(...k) => k.forEach(x => cls.delete(x)), contains:k => cls.has(k)}, querySelectorAll: sel => sel === '.tile, .settings-topic' ? tiles : []};
  const fold = {open:true, dataset:{fold:'home'}, querySelector: sel => sel === '.settings-fold-body' ? body : null};
  c.setOpen = new Set(['home']);
  let queued = 0;
  c.queue = () => { queued++; };
  assert.equal(c.playFoldLeave(fold), true);
  assert.equal(cls.has('leave'), true);
  assert.deepEqual(tiles.map(t => t.props['--i']), [2, 1, 0], 'dolny kafelek chowa się pierwszy');
  assert.equal(fold.open, true, 'sekcja zwija się dopiero po animacji');
  assert.equal(c.playFoldLeave(fold), true, 'drugie stuknięcie w trakcie nic nie psuje');
  await new Promise(r => setTimeout(r, 700));
  assert.equal(fold.open, false);
  assert.equal(cls.has('leave'), false);
  assert.equal(c.setOpen.has('home'), false);
  assert.equal(c.enterSection, null);
  assert.equal(queued, 1);
});

test('bulk fold toggle updates the saved sections and leaves an active search alone', () => {
  const {c} = setup({language:'en'});
  const folds = ['appearance','home','energy'].map(fold=>({dataset:{fold},open:false}));
  const button = {};
  c.shadowRoot.querySelectorAll = () => folds;
  c.$ = selector => selector === '[data-act="settings-fold-all"]' ? button : null;

  c.toggleAllSettingsSections();
  assert.ok(folds.every(fold=>fold.open));
  assert.deepEqual([...c.setOpen],['appearance','home','energy']);
  assert.equal(button.textContent,'Collapse all');
  c.setQuery = 'energy';
  c.updateSettingsFoldButton();
  assert.equal(button.hidden,true);
  c.toggleAllSettingsSections();
  assert.equal(c.setOpen.size,3);
  c.setQuery = '';
  c.toggleAllSettingsSections();
  assert.ok(folds.every(fold=>!fold.open));
  assert.equal(c.setOpen.size,0);
  assert.equal(button.hidden,false);
  assert.equal(button.textContent,'Expand all');
});

test('Home settings are a list of topics: closed at first, an open one stays open after a redraw', () => {
  const {c, render} = setup();
  const home = () => sections(render()).home;
  const topics = [...home().matchAll(/<details class="settings-topic" data-topic="([a-z]+)"( open)?>/g)];
  assert.deepEqual(topics.map(m => m[1]).slice(0, 5), ['cards', 'rooms', 'home', 'people', 'calendars']);
  assert.ok(topics.every(m => !m[2]));
  assert.equal((home().match(/<article class="tile/g) || []).length, topics.length);
  c.topicOpen.add('people');
  assert.match(home(), /data-topic="people" open>/);
  assert.match(home(), /data-topic="rooms">[\s\S]*?<small>Widoczne: 2\/2<\/small>/);
});

test('People in Settings say that a shared configuration is used', () => {
  const {c} = setup();
  c.sharedArea = area => area === 'people' ? {} : undefined;
  assert.match(c.savedWhere(false, true, 'people'), /Wspólna konfiguracja pulpitu/);
  assert.doesNotMatch(c.savedWhere(false, true, 'people'), /Moje konto|To urządzenie/);
  assert.doesNotMatch(c.savedWhere(false, true), /Wspólna/);
});

test('Hide event details is one setting of Home, Calendars, for this device', () => {
  const {c, render} = setup({language:'en'});
  c.ensureStore().status = 'synced';
  const topic = () => sections(render()).home.match(/<details class="settings-topic" data-topic="calendars"[\s\S]*?<\/details>/)[0];
  assert.equal((render().match(/data-act="calendar-details"/g) || []).length, 1);
  assert.match(topic(), /<p>This device<\/p><div class="modes"><button class="preset" data-act="calendar-details" aria-pressed="false">[\s\S]*?Hide event details<\/button>/);
  assert.match(topic(), /<small class="saved-where">This device · My account<\/small>/);
  assert.ok(!labels(sections(render()).appearance).includes('Calendar'));
  const button = {dataset:{act:'calendar-details'}, setAttribute() {}};
  c.click({target:{closest:() => button}});
  assert.match(topic(), /data-act="calendar-details" aria-pressed="true"/);
});

test('Without a calendar there is no Hide event details, and Calendars save to the account only', () => {
  const {c, render} = setup({language:'en'});
  c.ensureStore().status = 'synced';
  c.calIds = () => [];
  assert.doesNotMatch(render(), /data-act="calendar-details"/);
  assert.match(sections(render()).home, /Calendars<\/span><small class="saved-where">My account<\/small>/);
});

test('a topic inside a section opens and closes with the same effect; another tap at once still closes the first', () => {
  const {c} = setup();
  const topic = name => {
    const cls = new Set(), tile = {props:{}, classList:{toggle() {}}}; tile.style = {setProperty:(k, v) => { tile.props[k] = v; }};
    const t = {open:true, cls, tile, dataset:{topic:name}, matches: sel => sel === '.settings-topic', querySelectorAll: () => [tile],
      classList:{add:k => cls.add(k), remove:(...k) => k.forEach(x => cls.delete(x)), contains:k => cls.has(k)}};
    tile.parentElement = {closest: () => t};
    return t;
  };
  const a = topic('cards'), b = topic('rooms');
  c.topicOpen = new Set(['cards', 'rooms']);
  c.playFoldEnter(a);
  assert.ok(a.cls.has('enter')); assert.equal(a.tile.props['--i'], 0);
  assert.equal(c.playFoldLeave(a), true);
  assert.ok(a.cls.has('leave')); assert.equal(a.open, true);
  c.playFoldEnter(b);
  assert.equal(a.open, false); assert.equal(a.cls.size, 0); assert.deepEqual([...c.topicOpen], ['rooms']); assert.ok(b.cls.has('enter'));
  c.stopSectionEnter();
  assert.equal(b.open, true);
});
