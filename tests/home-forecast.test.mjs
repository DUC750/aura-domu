// 5-dniowa prognoza pogody na scenie Domu (.stage) i 15 wektorowych piktogramów SVG
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ALL_CONDITIONS = [
  'sunny', 'clear-night', 'partlycloudy', 'cloudy',
  'rainy', 'pouring', 'lightning', 'lightning-rainy',
  'snowy', 'snowy-rainy', 'hail', 'fog',
  'windy', 'windy-variant', 'exceptional',
];

const daysFromToday = (count, startOffset = 0, overrides = []) => Array.from({length:count}, (_, i) => {
  // południe lokalnego dnia (karta bez time_zone liczy dni w strefie systemu): bez przeskoku daty w strefach UTC+ tuż po północy
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + i + startOffset);
  return {
    datetime: d.toISOString(),
    condition: ALL_CONDITIONS[i % ALL_CONDITIONS.length],
    temperature: 18.6 - i,
    templow: 8.2 - i,
    ...(overrides[i] || {}),
  };
});

test('piktogramy pogody: wszystkie 15 stanów HA jako cienka linia 48×48 z paletą jasnego i ciemnego motywu', () => {
  const {run} = loadCard();
  const seen = new Set();
  for (const cond of ALL_CONDITIONS) {
    const svg = run(`weatherIcon(${JSON.stringify(cond)})`);
    assert.match(svg, /^<svg class="wx-ico" data-cond="[^"]+" viewBox="0 0 48 48" fill="none" stroke-width="1\.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">.*<\/svg>$/, cond);
    assert.ok(!seen.has(svg), `duplikat SVG dla ${cond}`);
    seen.add(svg);
  }
  // kolory: słońce i błyskawica w ciepłym złocie, chmury/księżyc/mgła w --symbol, opady/wiatr w --aqua
  assert.match(run(`weatherIcon('sunny')`), /--wx-sun,#dc9550/);
  assert.match(run(`weatherIcon('partlycloudy')`), /--wx-sun,#dc9550/);
  assert.match(run(`weatherIcon('partlycloudy')`), /var\(--symbol\)/);
  assert.match(run(`weatherIcon('lightning')`), /--wx-bolt,#c99430/);
  assert.match(run(`weatherIcon('lightning-rainy')`), /--wx-bolt,#c99430/);
  assert.match(run(`weatherIcon('lightning-rainy')`), /var\(--aqua\)/);
  for (const c of ['clear-night', 'cloudy', 'fog']) assert.match(run(`weatherIcon(${JSON.stringify(c)})`), /var\(--symbol\)/, c);
  for (const c of ['rainy', 'pouring', 'snowy', 'snowy-rainy', 'hail', 'windy', 'windy-variant']) {
    assert.match(run(`weatherIcon(${JSON.stringify(c)})`), /var\(--aqua\)/, c);
  }
  // nieznany stan nie psuje układu (zapasowa chmura)
  assert.match(run(`weatherIcon('unknown-state')`), /var\(--symbol\)/);

  // zmienne kolorów w jasnym i ciemnym motywie oraz brak ramki/kafelka na .stage-forecast
  const css = run('AURA_CSS');
  assert.match(css, /--wx-sun:#dc9550;--wx-bolt:#c99430/);
  assert.match(css, /--wx-sun:#e3a25e;--wx-bolt:#d9a43d/);
  assert.match(css, /\.stage-forecast\{[^}]*justify-self:start[^}]*background:none;border:0;box-shadow:none/);
  assert.match(css, /\.sf-day\[data-today=true\] \.sf-dow\{color:var\(--accent\)/);
  // na telefonie (<=480px) 5-dniowa prognoza i komunikaty w scenie są ukryte; na szerszych ekranach ukrywa się pasek #notices
  assert.match(css, /@media\(max-width:480px\)\{[\s\S]*?:is\(\.stage-forecast,\.stage-notices\)\{display:none!important\}/);
  assert.match(css, /@media\(min-width:481px\)\{[\s\S]*?#home\[data-stage-notices\] #notices\{display:none\}/);
});

test('Dom: prognoza pokazuje maksymalnie 5 dni, oznacza Dziś akcentem, zaokrągla max/min i chowa brakującą min', () => {
  const hass = makeHass({
    language: 'pl',
    entities: [{id:'weather.dom', name:'Pogoda', state:'partlycloudy', attrs:{temperature:18, supported_features:3}}],
  });
  const c = cardWith(hass, {});
  c.snapshot = {mood:'calm'};
  c.forecast = {
    daily: daysFromToday(7, 0, [
      {condition:'sunny', temperature:21.6, templow:11.4},
      {condition:'rainy', temperature:15.2, templow:-0.2},
      {condition:'cloudy', temperature:12, templow:null},
    ]),
  };
  const html = c.stageForecastHTML(false);
  const days = html.match(/class="sf-day"/g) || [];
  assert.equal(days.length, 5);
  assert.match(html, /class="sf-day" data-today="true"><span class="sf-dow">Dziś<\/span>/);
  assert.match(html, /<b class="sf-hi">22°<\/b><span class="sf-lo">11°<\/span>/);
  // -0.2 zaokrąglone do 0° (bez minusa przy zerze)
  assert.match(html, /<b class="sf-hi">15°<\/b><span class="sf-lo">0°<\/span>/);
  // dzień bez templow nie pokazuje pustego sf-lo
  assert.match(html, /<b class="sf-hi">12°<\/b><\/span><\/span>/);
  // pozostałe dni: bez kropki na końcu skrótu dnia i tylko 1 dzień ma data-today
  assert.equal((html.match(/data-today="true"/g) || []).length, 1);
  assert.doesNotMatch(html, /class="sf-dow">[^<]*\.<\/span>/);

  // gdy lista zaczyna się od jutra, żaden dzień nie jest opisany jako Dziś
  c.forecast = {daily: daysFromToday(5, 1)};
  assert.doesNotMatch(c.stageForecastHTML(false), /data-today="true"/);
});

test('Dom: ukrywa prognozę bez encji, bez danych, dla niedostępnej pogody, w trybie zdarzenia i przy alarmie', () => {
  // brak encji pogody
  const noWx = cardWith(makeHass({entities:[]}), {});
  noWx.snapshot = {mood:'calm'};
  noWx.forecast = {daily: daysFromToday(5)};
  assert.equal(noWx.stageForecastHTML(false), '');

  // encja pogody niedostępna
  const unavail = cardWith(makeHass({entities:[{id:'weather.dom', state:'unavailable', attrs:{supported_features:1}}]}), {weather_entity:'weather.dom'});
  unavail.snapshot = {mood:'calm'};
  unavail.forecast = {daily: daysFromToday(5)};
  assert.equal(unavail.stageForecastHTML(false), '');

  // brak danych dziennych
  const c = cardWith(makeHass({entities:[{id:'weather.dom', state:'sunny', attrs:{temperature:20, supported_features:1}}]}), {});
  c.snapshot = {mood:'calm'};
  c.forecast = {};
  assert.equal(c.stageForecastHTML(false), '');
  c.forecast = {daily:[]};
  assert.equal(c.stageForecastHTML(false), '');

  // zdarzenie na scenie (is-event / awake) oraz alarm (mood = alert)
  c.forecast = {daily: daysFromToday(5)};
  assert.ok(c.stageForecastHTML(false).length > 0);
  assert.equal(c.stageForecastHTML(true), '');
  c.snapshot = {mood:'alert'};
  assert.equal(c.stageForecastHTML(false), '');
});

test('Dom: renderStage aktualizuje #stage-forecast i atrybut data-forecast, a kliknięcie otwiera zakładkę Pogoda', () => {
  const subs = [];
  const hass = makeHass({
    language: 'en',
    entities: [{id:'weather.home', name:'Weather', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  hass.connection = {subscribeMessage:(cb, msg) => { subs.push({cb, msg}); return Promise.resolve(() => {}); }};
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.tick = () => {};
  c.ui = {page:'home', area:'', event:null};
  c.snapshot = {mood:'calm', hue:30, tempo:6, caption:'Calm', chips:[], brief:'All quiet', weather:'Sunny, 20°', power:''};

  const stageAttrs = new Set();
  const fcEl = {hidden:true, innerHTML:''};
  const stage = {
    dataset:{}, style:{setProperty(){}},
    toggleAttribute(name, on) { if (on) stageAttrs.add(name); else stageAttrs.delete(name); },
  };
  const dummy = {hidden:false, textContent:'', innerHTML:'', dataset:{}, setAttribute(){}, classList:{toggle(){}, remove(){}, add(){}}, offsetWidth:0};
  const map = {'.stage':stage, '#stage-forecast':fcEl};
  c.shadowRoot = {querySelector: sel => map[sel] || dummy, querySelectorAll: () => []};

  // subskrypcja dziennej prognozy po wejściu na Dom
  const w = c.weatherRow();
  c.subscribeForecast(w);
  assert.equal(subs.length, 1);
  assert.equal(subs[0].msg.type, 'weather/subscribe_forecast');
  assert.equal(subs[0].msg.forecast_type, 'daily');

  // zanim przyjdą dane: ukryte, brak data-forecast
  c.renderStage();
  assert.equal(fcEl.hidden, true);
  assert.equal(stageAttrs.has('data-forecast'), false);

  // po odebraniu 5 dni z HA: widoczne, data-forecast ustawione, po angielsku "Today"
  subs[0].cb({forecast: daysFromToday(5)});
  c.renderStage();
  assert.equal(fcEl.hidden, false);
  assert.equal(stageAttrs.has('data-forecast'), true);
  assert.match(fcEl.innerHTML, /Today/);

  // podczas zdarzenia na scenie: ukryte i data-forecast zdjęte
  c.ui.event = {kind:'bell', title:'Doorbell'};
  c.renderStage();
  assert.equal(fcEl.hidden, true);
  assert.equal(stageAttrs.has('data-forecast'), false);

  // kliknięcie przycisku #stage-forecast otwiera zakładkę Pogoda
  let went = null;
  c.navigate = p => { went = p; };
  const btn = {dataset:{go:'weather'}, closest: sel => sel === 'button' ? btn : null};
  c.click({target:btn, preventDefault(){}, stopPropagation(){}});
  assert.equal(went, 'weather');
  c.unsubscribeForecast();
});

test('Dom: render() na zakładce Dom uruchamia subskrypcję dziennej prognozy pogody', () => {
  const subs = [];
  const hass = makeHass({
    entities: [{id:'weather.dom', name:'Pogoda', state:'cloudy', attrs:{temperature:14, supported_features:1}}],
  });
  hass.connection = {subscribeMessage:(cb, msg) => { subs.push(msg); return Promise.resolve(() => {}); }};
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.tick = () => {};
  c.renderRing = () => {};
  c.revealTab = () => {};
  c.fitHome = () => {};
  c.fitArt = () => {};
  c.renderStage = () => {};
  c.ui = {page:'home', area:'', event:null};
  const dummy = {
    hidden:false, textContent:'', innerHTML:'', dataset:{}, style:{setProperty(){}, removeProperty(){}},
    parentElement:{hidden:false},
    setAttribute(){}, removeAttribute(){}, toggleAttribute(){},
    classList:{toggle(){}, remove(){}, add(){}},
    querySelector: () => null, querySelectorAll: () => [], insertBefore(){},
  };
  dummy.querySelector = () => dummy;
  c.root = dummy;
  const weatherButton = {...dummy,dataset:{}};
  c.shadowRoot = {querySelector: selector=>selector === '.nav [data-go=weather]' ? weatherButton : dummy, querySelectorAll: () => []};
  const effectiveTabPrefs = c.effectiveTabPrefs.bind(c);
  let preferenceReads = 0;
  c.effectiveTabPrefs = () => { preferenceReads++; return effectiveTabPrefs(); };
  c.render();
  assert.equal(preferenceReads,1);
  assert.equal(weatherButton.hidden,false);

  c.toggleTab('weather');
  assert.equal(c.tabVisible('weather'),false,'lookups outside a render see the new preference');
  preferenceReads = 0;
  c.render();
  assert.equal(preferenceReads,1);
  assert.equal(weatherButton.hidden,true,'the next render re-reads navigation preferences');
  const wxSubs = subs.filter(m => m.type === 'weather/subscribe_forecast');
  assert.equal(wxSubs.length, 1);
  assert.equal(wxSubs[0].entity_id, 'weather.dom');
  assert.equal(wxSubs[0].forecast_type, 'daily');
  c.unsubscribeForecast();
  c.unsubscribeNotices?.();
});

test('Dom: przełącznik 5-dniowej prognozy pod trybikiem „Dostosuj” i zapis na koncie HA', () => {
  const hass = makeHass({
    entities: [{id:'weather.dom', name:'Pogoda', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.snapshot = {mood:'calm'};
  c.forecast = {daily: daysFromToday(5)};
  assert.equal(c.homeForecastOn(), true);
  assert.match(c.tabEditTools('home', []), /data-act="tab-forecast" data-val="home" aria-pressed="true"/);
  assert.ok(c.stageForecastHTML(false).length > 0);

  // kliknięcie wyłącza prognozę i zapisuje noforecast w tab_tiles.home
  const btn = {dataset:{act:'tab-forecast', val:'home'}, closest: sel => sel === 'button' ? btn : null};
  c.click({target:btn, preventDefault(){}, stopPropagation(){}});
  assert.equal(c.homeForecastOn(), false);
  assert.equal(c.stageForecastHTML(false), '');
  assert.match(c.tabEditTools('home', []), /data-act="tab-forecast" data-val="home" aria-pressed="false"/);

  // przywrócenie domyślnych włącza prognozę z powrotem
  c.editTabTile('home', 'reset');
  assert.equal(c.homeForecastOn(), true);
  assert.ok(c.stageForecastHTML(false).length > 0);

  // YAML home_forecast: false wyłącza prognozę
  const off = cardWith(hass, {home_forecast:false});
  off.snapshot = {mood:'calm'};
  off.forecast = {daily: daysFromToday(5)};
  assert.equal(off.homeForecastOn(), false);
  assert.equal(off.stageForecastHTML(false), '');
});

test('Dom: komunikaty zastępują 5-dniową prognozę w scenie, skalują się 1→4 i po zamknięciu wraca prognoza', () => {
  const hass = makeHass({
    entities: [{id:'weather.dom', name:'Pogoda', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.tick = () => {};
  c.ui = {page:'home', area:'', event:null};
  c.snapshot = {mood:'calm', hue:30, tempo:6, caption:'Spokojnie', chips:[], brief:'Spokojnie', weather:'Słonecznie, 20°', power:''};
  c.forecast = {daily: daysFromToday(5)};

  const stageAttrs = new Set(), homeAttrs = new Set();
  const fcEl = {hidden:true, innerHTML:''};
  const snEl = {hidden:true, innerHTML:'', dataset:{}};
  const stage = {dataset:{}, style:{setProperty(){}}, toggleAttribute(n, on) { if (on) stageAttrs.add(n); else stageAttrs.delete(n); }};
  const homeEl = {toggleAttribute(n, on) { if (on) homeAttrs.add(n); else homeAttrs.delete(n); }};
  const dummy = {hidden:false, textContent:'', innerHTML:'', dataset:{}, setAttribute(){}, classList:{toggle(){}, remove(){}, add(){}}, offsetWidth:0};
  const map = {'.stage':stage, '#stage-forecast':fcEl, '#stage-notices':snEl, '#home':homeEl};
  c.shadowRoot = {querySelector: sel => map[sel] || dummy, querySelectorAll: () => []};

  const makeNotes = n => Array.from({length:n}, (_, i) => ({
    key:`open:${i}`, glyph:'door', title:`Okno ${i + 1}`, text:'od 10 min', kind:'open', sev:i === 0 ? 'alert' : 'warn', go:'security', dismiss:`open:${i}`,
  }));

  // 0 komunikatów: widać prognozę, brak komunikatów w scenie
  c.homeNotices = [];
  c.renderStage();
  assert.equal(fcEl.hidden, false);
  assert.equal(snEl.hidden, true);
  assert.equal(stageAttrs.has('data-forecast'), true);
  assert.equal(stageAttrs.has('data-notices'), false);
  assert.equal(homeAttrs.has('data-stage-notices'), false);

  // 1 komunikat: prognoza znika, pojawia się 1 duży kafelek z przyciskiem Pokaż i ×
  c.homeNotices = makeNotes(1);
  c.renderStage();
  assert.equal(fcEl.hidden, true);
  assert.equal(snEl.hidden, false);
  assert.equal(snEl.dataset.count, '1');
  assert.equal(stageAttrs.has('data-forecast'), false);
  assert.equal(stageAttrs.has('data-notices'), true);
  assert.equal(homeAttrs.has('data-stage-notices'), true);
  assert.match(snEl.innerHTML, /class="mini" data-go="security"/);
  assert.match(snEl.innerHTML, /data-act="notice-off"/);

  // 3 komunikaty: kompaktowe wiersze z klikalnym .sn-hit i przyciskiem mini-only dla trybu Mała
  c.homeNotices = makeNotes(3);
  c.renderStage();
  assert.equal(snEl.dataset.count, '3');
  assert.equal((snEl.innerHTML.match(/class="notice sn"/g) || []).length, 3);
  assert.match(snEl.innerHTML, /class="sn-hit"/);
  assert.match(snEl.innerHTML, /sn-more mini-only/);

  // 6 komunikatów: maksymalnie 4 wiersze w scenie + widoczny przycisk „Pokaż wszystkie (6)”
  c.homeNotices = makeNotes(6);
  c.renderStage();
  assert.equal(snEl.dataset.count, '4');
  assert.equal((snEl.innerHTML.match(/class="notice sn"/g) || []).length, 4);
  assert.match(snEl.innerHTML, /data-act="stage-notices-all"[^>]*>Pokaż wszystkie \(6\)/);
  assert.doesNotMatch(snEl.innerHTML, /mini-only/);

  // podczas zdarzenia na scenie (awake): oba znikają ze sceny, #home zdejmuje data-stage-notices
  c.ui.event = {kind:'bell', title:'Dzwonek'};
  c.renderStage();
  assert.equal(snEl.hidden, true);
  assert.equal(fcEl.hidden, true);
  assert.equal(homeAttrs.has('data-stage-notices'), false);

  // po zakończeniu zdarzenia i zamknięciu komunikatów: wraca 5-dniowa prognoza
  c.ui.event = null;
  c.homeNotices = [];
  c.renderStage();
  assert.equal(snEl.hidden, true);
  assert.equal(fcEl.hidden, false);
  assert.equal(stageAttrs.has('data-forecast'), true);
});

test('Dom: powrót prognozy po zamknięciu komunikatów lub zdarzenia uruchamia animację z wklęsłego okręgu', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  assert.match(css, /\.stage-forecast\.emerge\{animation:sf-emerge/);
  assert.match(css, /\.stage-forecast\.emerge::before\{[^}]*animation:pit/);
  assert.match(css, /@keyframes sf-emerge\{/);

  const hass = makeHass({
    entities: [{id:'weather.dom', name:'Pogoda', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  const c = cardWith(hass, {});
  c.queue = () => {};
  c.tick = () => {};
  c.ui = {page:'home', area:'', event:null};
  c.snapshot = {mood:'calm', hue:30, tempo:6, caption:'Spokojnie', chips:[], brief:'Spokojnie', weather:'Słonecznie, 20°', power:''};
  c.forecast = {daily: daysFromToday(5)};

  const classes = new Set();
  const fcEl = {hidden:true, innerHTML:'', offsetWidth:0, classList:{add:k=>classes.add(k), remove:k=>classes.delete(k), contains:k=>classes.has(k)}};
  const snEl = {hidden:true, innerHTML:'', dataset:{}};
  const stage = {dataset:{}, style:{setProperty(){}}, toggleAttribute(){}};
  const dummy = {hidden:false, textContent:'', innerHTML:'', dataset:{}, setAttribute(){}, toggleAttribute(){}, classList:{toggle(){}, remove(){}, add(){}}, offsetWidth:0};
  const map = {'.stage':stage, '#stage-forecast':fcEl, '#stage-notices':snEl};
  c.shadowRoot = {querySelector: sel => map[sel] || dummy, querySelectorAll: () => []};

  // pierwsze pokazanie bez wcześniejszego komunikatu: bez klasy emerge
  c.homeNotices = [];
  c.renderStage();
  assert.equal(fcEl.hidden, false);
  assert.equal(classes.has('emerge'), false);

  // pojawia się komunikat, potem zostaje zamknięty: prognoza wraca z klasą emerge
  c.homeNotices = [{key:'open:1', glyph:'door', title:'Okno', text:'od 10 min', kind:'open', sev:'warn', go:'security', dismiss:'open:1'}];
  c.renderStage();
  assert.equal(fcEl.hidden, true);
  assert.equal(classes.has('emerge'), false);

  c.homeNotices = [];
  c.renderStage();
  assert.equal(fcEl.hidden, false);
  assert.equal(classes.has('emerge'), true);

  // gdy animacje są wyłączone, klasa emerge nie jest dodawana
  classes.clear();
  c.animMode = () => 'off';
  c.homeNotices = [{key:'open:2', glyph:'door', title:'Okno', text:'od 10 min', kind:'open', sev:'warn', go:'security', dismiss:'open:2'}];
  c.renderStage();
  c.homeNotices = [];
  c.renderStage();
  assert.equal(classes.has('emerge'), false);
  clearTimeout(c.fcEnterTimer);
});

test('unchanged Home header text stays in place and the clock and date still advance', () => {
  const {AuraDomu,run} = loadCard();
  run(`
    let headerTime = '2026-12-17T19:30:00Z';
    Date = class extends Date {
      constructor(...args) { super(...(args.length ? args : [headerTime])); }
    };
  `);
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({language:'en'});
  c._hass.config.time_zone = 'UTC';
  c.applyLang();
  c.applyKiosk = () => {};
  c.setHTML = () => {};
  c.stageForecastHTML = c.stageNoticesHTML = c.mediaChips = () => '';
  c.greeting = () => 'Good morning';
  c.snapshot = {mood:'calm',hue:30,tempo:6,caption:'Calm',chips:[]};
  const dummy = {dataset:{},style:{setProperty(){}},setAttribute(){},toggleAttribute(){},classList:{toggle(){},remove(){},add(){}}};
  const tracked = new Map(['.orb-caption','.headline','.clock','.date'].map(selector=>{
    const node = {writes:0,text:'',get textContent() { return this.text; },set textContent(value) { this.text = value; this.writes++; }};
    return [selector,node];
  }));
  c.$ = selector=>tracked.get(selector) || dummy;
  c.renderStage();
  const date = tracked.get('.date').text;
  c.renderStage();
  assert.deepEqual([...tracked.values()].map(node=>node.writes),[1,1,1,1]);

  c.ui.event = {kind:'energy',title:'Power changed'};
  c.renderStage();
  c.renderStage();
  assert.equal(tracked.get('.headline').text,'Power changed');
  assert.notEqual(tracked.get('.date').text,date);
  assert.equal(tracked.get('.date').writes,2);

  c.ui.event = null;
  c.snapshot.caption = 'Active';
  c.renderStage();
  assert.equal(tracked.get('.headline').text,'Good morning');
  assert.equal(tracked.get('.date').text,date);
  assert.equal(tracked.get('.orb-caption').text,'Active');

  const clock = tracked.get('.clock').text;
  run(`headerTime = '2026-12-18T19:31:00Z'`);
  c.renderStage();
  assert.notEqual(tracked.get('.clock').text,clock);
  assert.notEqual(tracked.get('.date').text,date);
});

test('Home: the weather at the top can be hidden in Settings, and it comes back as it was', () => {
  const hass = makeHass({
    language: 'en',
    entities: [{id:'weather.dom', name:'Weather', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  const c = cardWith(hass, {}), model = c.getModel();
  c.queue = () => {};
  const flag = val => { const btn = {dataset:{act:'ui-flag', key:'home_weather', val}, closest: sel => sel === 'button' ? btn : null}; c.click({target:btn, preventDefault(){}, stopPropagation(){}}); };
  const look = () => {
    c.overview(model.rows, []);
    c.forecast = {daily: daysFromToday(5)};
    c.snapshot.mood = 'calm';
    return [Boolean(c.snapshot.weather), c.stageForecastHTML(false).length > 0, /tab-forecast/.test(c.tabEditTools('home', []))];
  };
  assert.deepEqual(look(), [true, true, true], 'visible without any choice');
  let settings = '';
  c.setHTML = (_, v) => { settings += v; };
  c.renderSettings([], []);
  assert.match(settings, /data-key="home_weather" data-val="true" aria-pressed="true"/);
  assert.match(settings, /Weather at the top of Home/);
  flag('false');
  assert.deepEqual(look(), [false, false, false]);
  assert.ok(c.weatherRow(), 'the Weather tab still has its source');
  flag('true');
  assert.deepEqual(look(), [true, true, true]);
  // a forecast hidden earlier in Customise stays hidden
  c.editTabTile('home', 'noforecast');
  if (!c.tabCustom('home').noforecast) { const btn = {dataset:{act:'tab-forecast', val:'home'}, closest: sel => sel === 'button' ? btn : null}; c.click({target:btn, preventDefault(){}, stopPropagation(){}}); }
  assert.deepEqual(look(), [true, false, true]);
});
