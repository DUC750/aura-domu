// Tablet na ścianie: pełny ekran bez paska i menu HA (`kiosk`) oraz wygaszacz ekranu (`screensaver`)
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function card(config = {}, stored = {}) {
  const k = loadCard();
  for (const [key, v] of Object.entries(stored)) k.storage.set(`aura-domu:${key}`, v);
  const c = new k.AuraDomu();
  c.config = config; c._hass = makeHass({}); c.queue = () => {}; c.toast = () => {}; c.render = () => {};
  return {...k, c};
}
const tap = (c, act, mode) => {
  const btn = {dataset:{act, mode}, closest:() => null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
};

test('horyzont: animowany dym tylko w chłodne dni, oryginalna animacja poza wygaszaczem', () => {
  const {run} = card();
  assert.match(run("weatherScene('cloudy',false,11)"),/class="smoke"/);
  assert.doesNotMatch(run("weatherScene('cloudy',false,12)"),/class="smoke"/);
  const css = run('AURA_CSS');
  assert.match(css,/\.wx-scene \.smoke\{[^}]*animation:smoke 4\.5s ease-in-out infinite/);
  assert.match(css,/\.saver-hz-art \.wx-scene \.smoke\{animation-name:saver-smoke/);
  assert.match(css,/@keyframes saver-smoke\{\s*from\{clip-path:inset/);
});

test('pełny ekran: domyślnie wyłączony, `kiosk: true` z YAML, wybór urządzenia ma pierwszeństwo', () => {
  assert.equal(card().c.kioskOn(), false);
  assert.equal(card({kiosk:true}).c.kioskOn(), true);
  for (const bad of ['true', 1, 'yes', {}, null]) assert.equal(card({kiosk:bad}).c.kioskOn(), false, String(bad));
  assert.equal(card({kiosk:true},{kiosk:'off'}).c.kioskOn(), false);
  assert.equal(card({},{kiosk:'on'}).c.kioskOn(), true);
  assert.equal(card({kiosk:true},{kiosk:'zle'}).c.kioskOn(), true);
});

test('pełny ekran: `?disable_km` w adresie zawsze pokazuje menu HA (Edytuj pulpit, Pokaż menu HA)', () => {
  for (const search of ['?disable_km', '?disable_km&edit=1', '?edit=1&disable_km', '?disable_km=1']) {
    const {c, location} = card({kiosk:true},{kiosk:'on'});
    location.search = search;
    assert.equal(c.kioskOn(), false, search);
  }
  const {c, location} = card({kiosk:true});
  location.search = '?disable_kmx';
  assert.equal(c.kioskOn(), true);
});

test('pełny ekran: przycisk w Ustawieniach zapisuje wybór na tym urządzeniu', () => {
  const {c, storage} = card();
  tap(c, 'kiosk-mode', 'on');
  assert.equal(storage.get('aura-domu:kiosk'), 'on');
  assert.equal(c.kioskOn(), true);
  tap(c, 'kiosk-mode', 'off');
  assert.equal(storage.get('aura-domu:kiosk'), 'off');
  assert.equal(c.kioskOn(), false);
});

test('pełny ekran: poza Home Assistantem (brak elementów HA) nic się nie psuje', () => {
  const {c} = card({kiosk:true});
  assert.equal(c.kioskTargets().length, 0);
  c.applyKiosk();
  assert.equal((c.kioskStyles || []).length, 0);
});

test('wygaszacz: domyślnie wyłączony, czas z YAML w sekundach, złe wartości są pomijane', () => {
  assert.equal(card().c.saverDelay(), 0);
  assert.equal(card({screensaver:300}).c.saverDelay(), 300000);
  assert.equal(card({screensaver:45}).c.saverDelay(), 45000);
  for (const bad of [0, 5, -60, 100000, '300', true, false, null, NaN, {}]) assert.equal(card({screensaver:bad}).c.saverDelay(), 0, String(bad));
});

test('wygaszacz: wybór urządzenia ma pierwszeństwo przed YAML, nieznany zapis wraca do YAML', () => {
  assert.equal(card({screensaver:300},{saver:'60'}).c.saverDelay(), 60000);
  assert.equal(card({screensaver:300},{saver:'off'}).c.saverDelay(), 0);
  assert.equal(card({},{saver:'1800'}).c.saverDelay(), 1800000);
  for (const bad of ['7', 'abc', '', '300.5']) assert.equal(card({screensaver:300},{saver:bad}).c.saverDelay(), 300000, bad);
});

test('wygaszacz: wygląd zegar albo czarny ekran', () => {
  assert.equal(card().c.saverStyle(), 'clock');
  assert.equal(card({screensaver_style:'black'}).c.saverStyle(), 'black');
  assert.equal(card({screensaver_style:'neon'}).c.saverStyle(), 'clock');
  assert.equal(card({screensaver_style:'black'},{'saver-style':'clock'}).c.saverStyle(), 'clock');
  assert.equal(card({},{'saver-style':'zle'}).c.saverStyle(), 'clock');
});

test('wygaszacz: przyciski w Ustawieniach zapisują czas i wygląd; czas z YAML usuwa wybór urządzenia', () => {
  const {c, storage} = card({screensaver:45});
  tap(c, 'saver-time', '300');
  assert.equal(storage.get('aura-domu:saver'), '300');
  assert.equal(c.saverDelay(), 300000);
  tap(c, 'saver-time', 'off');
  assert.equal(c.saverDelay(), 0);
  tap(c, 'saver-time', '45');
  assert.equal(storage.has('aura-domu:saver'), false);
  assert.equal(c.saverDelay(), 45000);
  tap(c, 'saver-style', 'black');
  assert.equal(c.saverStyle(), 'black');
  tap(c, 'saver-style', 'cokolwiek');
  assert.equal(c.saverStyle(), 'clock');
});

test('wygaszacz: odliczanie startuje tylko w podłączonej karcie i przy włączonym czasie', () => {
  const {c} = card({screensaver:300});
  c.armSaver();
  assert.equal(c.saverTimer, undefined);
  const {c: off} = card();
  Object.defineProperty(off, 'isConnected', {get: () => true});
  off.armSaver();
  assert.equal(off.saverTimer, undefined);
  const {c: on} = card({screensaver:300});
  Object.defineProperty(on, 'isConnected', {get: () => true});
  on.armSaver();
  assert.ok(on.saverTimer);
  clearTimeout(on.saverTimer);
});

test('wygaszacz: nie zasłania alarmu ani edycji pulpitu, dotyk (wake) go zamyka', () => {
  const el = {hidden:true, dataset:{}, innerHTML:''};
  const make = (config = {screensaver:300}) => {
    const {c} = card(config);
    Object.defineProperty(c, 'isConnected', {get: () => true});
    c.$ = sel => sel === '.saver' ? el : null;
    c.ui = {page:'home'};
    return c;
  };
  const c = make();
  c.ui.event = {priority:true, title:'Alarm'};
  c.showSaver(true);
  assert.equal(c.saverOn, false);
  assert.equal(el.hidden, true);
  c.ui.event = null;
  c.huiRoot = () => ({lovelace:{editMode:true}});
  c.showSaver(true);
  assert.equal(c.saverOn, false);
  c.huiRoot = () => null;
  c.showSaver(true);
  assert.equal(c.saverOn, true);
  assert.equal(el.hidden, false);
  assert.match(el.innerHTML, /saver-time/);
  c.wake();
  assert.equal(c.saverOn, false);
  assert.equal(el.hidden, true);
  clearTimeout(c.saverTimer); clearTimeout(c.idleTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest);
});

test('wygaszacz zamyka tylko okno odtwarzacza, bez poleceń do urządzenia', () => {
  const {c, run} = card({screensaver:300, screensaver_style:'black'});
  const el = {hidden:true, dataset:{}, innerHTML:''};
  const lock = {style:{
    overflowY:'hidden', getPropertyValue(){ return this.overflowY; }, getPropertyPriority(){ return ''; },
    setProperty(name,value){ this.overflowY = value; }
  }};
  run("(el) => mediaScrollLocks.set(el,{count:1,value:'auto',priority:''})")(lock);
  Object.defineProperty(c, 'isConnected', {get: () => true});
  c.$ = sel => sel === '.saver' ? el : null;
  const calls = [];
  c._hass = {callService:(...args)=>calls.push(args)};
  c.ui = {page:'media', event:{priority:true}};
  const closed = [];
  const player = {id:'media_player.radio', locks:[lock], dlg:{
    close(){ closed.push('close'); }, remove(){ closed.push('remove'); }
  }};
  c.player = player;
  try {
    c.showSaver(true);
    assert.equal(c.player, player);
    c.ui.event = null;
    c.showSaver(true);
    assert.equal(el.hidden, false);
    assert.equal(c.player, null);
    assert.equal(lock.style.overflowY, 'auto');
    c.showSaver(false);
    assert.deepEqual(closed, ['close','remove']);
    assert.deepEqual(calls, []);
  } finally {
    clearTimeout(c.saverTimer);
    clearInterval(c.saverClock); clearTimeout(c.saverRest);
  }
});

test('wygaszacz: czarny ekran nie pokazuje zegara', () => {
  const el = {hidden:true, dataset:{}, innerHTML:'x'};
  const {c} = card({screensaver:300, screensaver_style:'black'});
  Object.defineProperty(c, 'isConnected', {get: () => true});
  c.$ = sel => sel === '.saver' ? el : null;
  c.ui = {page:'home'};
  c.showSaver(true);
  assert.equal(el.dataset.style, 'black');
  assert.equal(el.innerHTML, '');
  c.showSaver(false);
  clearTimeout(c.saverTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest);
});

test('reset ekranu usuwa też pełny ekran i wygaszacz', () => {
  const {c, storage} = card({}, {kiosk:'on', saver:'60', 'saver-style':'black'});
  c.resetScreen();
  for (const key of ['kiosk', 'saver', 'saver-style']) assert.equal(storage.has(`aura-domu:${key}`), false, key);
  assert.equal(c.kioskOn(), false);
  assert.equal(c.saverDelay(), 0);
  clearTimeout(c.idleTimer);
});

test('wygaszacz: dzwonek zamyka go także poza zakładką Dom', () => {
  const el = {hidden:true, dataset:{}, innerHTML:''};
  const {c} = card({screensaver:300, event_entities:{}});
  Object.defineProperty(c, 'isConnected', {get: () => true});
  c.$ = sel => sel === '.saver' ? el : null;
  c.ui = {page:'settings'}; c.events = [];
  c.showSaver(true);
  assert.equal(c.saverOn, true);
  const prev = {'event.dzwonek': {state:'2026-12-08T10:00:00Z', attributes:{device_class:'doorbell', event_type:'ring'}, last_changed:'2026-12-08T10:00:00Z'}};
  const next = {'event.dzwonek': {state:'2026-12-08T10:05:00Z', attributes:{device_class:'doorbell', event_type:'ring'}, last_changed:'2026-12-08T10:05:00Z'}};
  c.observeEvents(prev, next);
  assert.equal(c.saverOn, false);
  assert.equal(el.hidden, true);
  clearTimeout(c.saverTimer); clearTimeout(c.idleTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest);
});

test('wygaszacz: wybór 4 stylów (Kula i orbita, Stacja i pogoda, Horyzont, Minimalny) i ich renderowanie', () => {
  for (const style of ['clock', 'station', 'horizon', 'oled', 'black']) {
    assert.equal(card({screensaver_style:style}).c.saverStyle(), style);
    const {c} = card();
    tap(c, 'saver-style', style);
    assert.equal(c.saverStyle(), style);
  }
  // alias 'aura' z YAML mapuje na domyślny styl 'clock' (Kula i orbita)
  assert.equal(card({screensaver_style:'aura'}).c.saverStyle(), 'clock');

  const subs = [];
  const makeFor = style => {
    const k = loadCard();
    const c = new k.AuraDomu();
    const hass = makeHass({
      language: 'pl',
      entities: [
        {id:'weather.dom', name:'Pogoda', state:'partlycloudy', attrs:{temperature:14, supported_features:1}},
        {id:'climate.salon', name:'Salon', state:'heat', attrs:{current_temperature:21.4}},
      ],
    });
    const daily = Array.from({length:5}, (_, i) => ({
      datetime: new Date(Date.now() + i * 864e5).toISOString(),
      condition: 'sunny', temperature: 16 - i, templow: 7 - i,
    }));
    hass.connection = {subscribeMessage:(cb, msg) => { subs.push(msg); cb({forecast: daily}); return Promise.resolve(() => {}); }};
    c.config = {screensaver:300, screensaver_style:style};
    c._hass = hass; c.queue = () => {}; c.toast = () => {}; c.render = () => {};
    c.applyLang();
    c.snapshot = {hue:35, caption:'Spokojnie', brief:'Wszystkie światła zgaszone'};
    c.forecast = {daily};
    const el = {hidden:true, dataset:{}, innerHTML:'', style:{setProperty(){}}};
    Object.defineProperty(c, 'isConnected', {get: () => true});
    c.$ = sel => sel === '.saver' ? el : null;
    c.ui = {page:'settings'};
    c.showSaver(true);
    clearTimeout(c.saverTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest);
    c.unsubscribeForecast();
    return el;
  };

  // A: Kula i orbita
  const aura = makeFor('clock');
  assert.equal(aura.dataset.style, 'clock');
  assert.match(aura.innerHTML, /saver-aura/);
  assert.match(aura.innerHTML, /saver-orb/);
  assert.match(aura.innerHTML, /class="wx-ico"/);
  assert.match(aura.innerHTML, /W domu/);

  // B: Stacja i pogoda + 5 dni + subskrypcja prognozy
  const station = makeFor('station');
  assert.equal(station.dataset.style, 'station');
  assert.match(station.innerHTML, /saver-station/);
  assert.match(station.innerHTML, /saver-days/);
  assert.equal((station.innerHTML.match(/class="sf-day"/g) || []).length, 5);
  assert.ok(subs.some(m => m.type === 'weather/subscribe_forecast' && m.forecast_type === 'daily'));

  // D: Horyzont (pejzaż weatherScene)
  const horizon = makeFor('horizon');
  assert.equal(horizon.dataset.style, 'horizon');
  assert.match(horizon.innerHTML, /saver-hz-top/);
  assert.match(horizon.innerHTML, /class="wx-scene"/);

  // E: Minimalny (OLED)
  const oled = makeFor('oled');
  assert.equal(oled.dataset.style, 'oled');
  assert.match(oled.innerHTML, /saver-oled/);
  assert.match(oled.innerHTML, /saver-colon/);
});

test('wygaszacz: porównuje źródło SVG i odświeża tylko zmienione dane stacji', () => {
  const {c} = card({screensaver_style:'station'});
  const weather = {state:'cloudy',attrs:{temperature:10}};
  c.weatherRow = () => weather;
  c.subscribeForecast = () => {};
  c.forecast = {daily:[{datetime:'2026-12-12T12:00:00Z',condition:'sunny',temperature:14}]};
  const writes = [];
  const fragment = sel => ({
    get innerHTML(){ return 'normalized SVG'; },
    set innerHTML(value){ writes.push(sel); }
  });
  const nodes = {'.saver-station':{style:{}},'.saver-st-now':fragment('now'),'.saver-days':fragment('days')};
  const el = {dataset:{},querySelector:sel=>nodes[sel]};
  c.$ = sel => sel === '.saver' ? el : null;
  c.drawSaver();
  c.drawSaver();
  assert.deepEqual(writes,[]);
  weather.attrs.temperature = 11;
  c.drawSaver();
  c.forecast.daily[0].temperature = 15;
  c.drawSaver();
  c.drawSaver();
  assert.deepEqual(writes,['now','days']);
  c.forecast.daily = [];
  c.drawSaver();
  assert.doesNotMatch(el.innerHTML,/saver-days/);
});

test('wygaszacz: ochrona OLED we wszystkich stylach i brak resetu DOM/animacji orbity przy odświeżaniu danych', () => {
  const {c, run} = card({screensaver:300});
  // CSS: kropki orbity krążą wokół środka viewBox, a wskazówka gaśnie po kilku sekundach
  const css = run('AURA_CSS');
  assert.match(css, /\.saver-orbit \.s-pt\{transform-box:view-box;transform-origin:120px 120px;animation:orbit/);
  assert.match(css, /\.saver-hz-art\{[^}]*transition:transform/);
  assert.match(css, /@keyframes saver-hint\{/);

  // każdy styl przesuwa treść co minutę (w tym pejzaż w Horyzoncie)
  const t1 = new Date('2026-12-12T20:00:00Z'), t2 = new Date('2026-12-12T20:01:00Z');
  for (const style of ['clock', 'station', 'horizon', 'oled']) {
    const s1 = c.saverShift(t1, style), s2 = c.saverShift(t2, style);
    assert.match(s1.box, /^translate\(-?\d+vw,-?\d+vh\)$/, style);
    assert.notEqual(s1.box, s2.box, `${style} box shift changes each minute`);
    if (style === 'horizon') {
      assert.match(s1.art, /^translate\(-?\d+vw,-?\d+vh\)$/);
      assert.notEqual(s1.art, s2.art);
    }
  }

  // odświeżenie danych nie przebudowuje innerHTML, więc animacja kropek na orbicie działa bez przerw
  let writes = 0, html = '';
  const nodes = {
    '.saver-aura': {style:{transform:''}},
    '.saver-date': {textContent:''},
    '.saver-time': {textContent:''},
    '.saver-meta': {hidden:false, innerHTML:''},
    '.saver-status': {hidden:false, textContent:''},
  };
  const el = {
    hidden: false, dataset: {}, style: {setProperty(){}},
    get innerHTML() { return html; },
    set innerHTML(v) { writes++; html = v; },
    querySelector: sel => writes > 0 ? nodes[sel] || null : null,
  };
  Object.defineProperty(c, 'isConnected', {get: () => true});
  c.$ = sel => sel === '.saver' ? el : null;
  c.ui = {page:'home'};
  c.snapshot = {hue:30, caption:'Spokojnie', brief:'Wszystkie światła zgaszone'};
  c.showSaver(true);
  assert.equal(writes, 1);
  // ponowne wywołania drawSaver() (np. przy zmianach encji HA) nie nadpisują innerHTML
  c.snapshot = {hue:42, caption:'Dom pracuje', brief:'1 wł.'};
  c.drawSaver();
  c.drawSaver();
  assert.equal(writes, 1);
  assert.equal(nodes['.saver-status'].textContent, 'Dom pracuje · 1 wł.');
  assert.match(nodes['.saver-aura'].style.transform, /^translate\(/);
  c.showSaver(false);
  clearTimeout(c.saverTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest);
});

test('screen saver agenda is opt-in, uses cached sources and keeps private details out', () => {
  const {c,storage} = card({bins:{calendar:'calendar.bins'}});
  c._hass = makeHass({entities:[{id:'calendar.family',state:'off'},{id:'calendar.bins',state:'off'}]});
  c._hass.callApi = () => { throw Error('A redraw must not request calendar data'); };
  const today = c.dayKey(Date.now()), tomorrow = c.dayKey(Date.now() + 864e5);
  c.calFor = `calendar.family|${c.calDays()}`;
  c.calEvents = [{cal:{entity:'calendar.family'},summary:'<Private>',location:'Home address',start:{date:today},end:{date:tomorrow}}];
  c.binCalFor = 'calendar.bins';
  c.calSession = c.binCalSession = c.agendaSession();
  c.binCal = [{binCal:'calendar.bins',summary:'Green',start:{date:tomorrow}}];
  assert.equal(c.saverAgenda(),'');
  storage.set('aura-domu:saver-calendar','on');
  storage.set('aura-domu:saver-bins','on');
  assert.match(c.saverAgenda(), /&lt;Private&gt;/);
  assert.doesNotMatch(c.saverAgenda(), /Home address|<Private>/);
  assert.equal((c.saverAgenda().match(/class="saver-agenda-row" /g) || []).length,2);
  c.calendarDetailsHidden = true;
  assert.doesNotMatch(c.saverAgenda(), /Private|Home address/);
  c._hass.entities['calendar.family'].hidden_by = 'user';
  assert.doesNotMatch(c.saverAgenda(), /Kalendarz|Calendar/);
  delete c._hass.entities['calendar.family'].hidden_by;
  c._hass.user = {...c._hass.user,id:'different-account'};
  assert.equal(c.saverAgenda(),'');
  c._hass.user.id = c.calSession.user;
  c._hass.states['calendar.bins'].state = 'unavailable';
  assert.equal((c.saverAgenda().match(/class="saver-agenda-row" /g) || []).length,1);
  c._hass.connected = false;
  assert.equal(c.saverAgenda(),'');
});

test('screen saver requests enabled sources on opening, never for the black style', t => {
  const {c,storage} = card({bins:{schedule:[{name:'Paper',dates:['2099-06-06']}]}});
  const el = {hidden:true,dataset:{},innerHTML:''};
  Object.defineProperty(c,'isConnected',{get:()=>true});
  c.$ = sel => sel === '.saver' ? el : null;
  const loads = [];
  c.loadCalendar = () => loads.push('calendar');
  c.loadBinCalendar = () => loads.push('bins');
  t.after(() => { clearTimeout(c.saverTimer); clearInterval(c.saverClock); clearTimeout(c.saverRest); });
  c.showSaver(true);
  assert.deepEqual(loads,[]);
  c.showSaver(false);
  storage.set('aura-domu:saver-calendar','on');
  storage.set('aura-domu:saver-bins','on');
  storage.set('aura-domu:saver-style','black');
  c.showSaver(true);
  assert.equal(el.innerHTML,'');
  assert.deepEqual(loads,[]);
  c.showSaver(false);
  storage.set('aura-domu:saver-style','clock');
  c.showSaver(true);
  c.drawSaver();
  c.drawSaver();
  assert.deepEqual(loads,['calendar','bins']);
});

test('screen saver: long scrolling and the on-screen keyboard count as activity, a touch on the saver does not', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const events = src.match(/const ACTIVITY_EVENTS = \[([^\]]+)\]/)[1];
  for (const type of ['pointerdown','touchstart','touchmove','keydown','input','wheel']) assert.ok(events.includes(`'${type}'`), type);
  assert.match(src, /ACTIVITY_EVENTS\) window\.addEventListener\(type,this\.onActivity,\{passive:true,capture:true\}\)/);
  assert.match(src, /ACTIVITY_EVENTS\) window\.removeEventListener\(type,this\.onActivity,\{capture:true\}\)/);
  // a scroll counts only while a finger is on the screen: Aura also moves lists itself after an update
  assert.match(src, /if \(this\.touchHeldAt && .*\) this\.onActivity\(ev\)/);
});

test('screen saver: long waste names wrap instead of being cut after one line', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const css = src.match(/\.saver-agenda-row\[data-row=bin\] span\{([^}]+)\}/)[1];
  assert.match(css, /white-space:normal/);
  assert.match(css, /-webkit-line-clamp:3/);
  assert.match(src, /class="saver-agenda-row" data-row="\$\{glyph\}"/);
});
