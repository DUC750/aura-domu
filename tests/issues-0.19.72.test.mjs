// 0.19.72: #301 mapa osoby od razu (Ustawienia → Osoby), #296 średni koszt „do wczoraj” albo z własnego czujnika,
// #291 wybór stacji jakości powietrza, druga stacja obok i nazwa stacji przy źródle
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#301: person map setting – default after "Show map", "Right away" overrides YAML both ways', () => {
  const c = cardWith(makeHass({entities:[{id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52, longitude:5}}]}), {});
  assert.equal(c.personMapAuto(), false);
  assert.equal(c.popMapAllowed('person.anna'), false);
  c.setPrefs(q=>{ q.ui.persons_map = true; });
  assert.equal(c.popMapAllowed('person.anna'), true);
  const y = cardWith(makeHass({entities:[]}), {person_map:'auto'});
  assert.equal(y.personMapAuto(), true);
  y.setPrefs(q=>{ q.ui.persons_map = false; });
  assert.equal(y.personMapAuto(), false);
});

const costCard = () => {
  const {AuraDomu} = loadCard();
  const c = new AuraDomu();
  c._hass = makeHass({entities:[
    {id:'sensor.koszt_miesiac', name:'Koszt miesiąca', state:'600', attrs:{device_class:'monetary', unit_of_measurement:'zł'}},
    {id:'sensor.srednia', name:'Średnia', state:'38.62', attrs:{device_class:'monetary', unit_of_measurement:'zł'}},
  ]});
  c._hass.config.currency = 'PLN';
  c._hass.callWS = async () => ({});
  c.config = {}; c.applyLang(); c.queue = () => {}; c.toast = () => {};
  return c;
};
const plan = {sources:[], consumption:[], devices:[], cfg:{}};

test('#296: average daily cost "up to yesterday" skips today; an own average sensor wins', () => {
  const c = costCard(), d = new Date().getDate();
  c.setPrefs(q=>{ q.energy.cost_month = 'sensor.koszt_miesiac'; });
  assert.equal(c.energyCostSummary(plan, {}).mean.value, 600 / d);
  c.setPrefs(q=>{ q.energy.cost_lag = true; });
  assert.equal(c.energyCostSummary(plan, {}).mean.value, 600 / Math.max(1, d - 1));
  c.setPrefs(q=>{ q.energy.cost_mean = 'sensor.srednia'; });
  assert.equal(c.energyCostSummary(plan, {}).mean.value, 38.62);
  assert.ok(c.pickOptions('cost', 'cost_mean'), 'own average sensor can be picked in Settings');
});

const station = (prefix, device, platform, pm25) => [
  {id:`sensor.${prefix}_pm_2_5`, name:`${prefix} PM2.5`, state:pm25, attrs:{unit_of_measurement:'µg/m³', device_class:'pm25'}, platform, device},
  {id:`sensor.${prefix}_pm_10`, name:`${prefix} PM10`, state:'20', attrs:{unit_of_measurement:'µg/m³', device_class:'pm10'}, platform, device},
];
const airCard = (extra = []) => cardWith(makeHass({
  devices:[{id:'gios1', name:'Zdzieszowice, ul. Piastów'}, {id:'lock1', name:'InPost Air Leśnica'}],
  entities:[...station('gios', 'gios1', 'gios', '30'), ...station('locker', 'lock1', 'inpost_air', '12'), {id:'sensor.locker_pm_1', name:'PM1', state:'3', attrs:{unit_of_measurement:'µg/m³', device_class:'pm1'}, platform:'inpost_air', device:'lock1'}, ...extra],
}), {});

test('#291: station name next to the source; main and second station chosen in Settings', () => {
  const c = airCard();
  // bez wyboru: stacja z największą liczbą czujników (InPost, 3), nazwa urządzenia zawiera już źródło
  assert.ok(c.airSummary().rows.every(r => r.row.id.startsWith('sensor.locker')));
  assert.match(c.airCard(c.airSummary(),false), /<small>[^<]*InPost Air Leśnica<\/small>/);
  assert.equal(c.airSummary('second'), null, 'no second station until chosen');
  c.setPrefs(q=>{ q.ui.air_station = 'gios1'; q.ui.air_station2 = 'lock1'; });
  assert.ok(c.airSummary().rows.every(r => r.row.id.startsWith('sensor.gios')));
  assert.match(c.airCard(c.airSummary(),false), /GIOŚ · Zdzieszowice, ul\. Piastów/);
  assert.match(c.airCard(c.airSummary('second'),true), /InPost Air Leśnica/);
  // druga = główna: bez podwójnego bloku
  c.setPrefs(q=>{ q.ui.air_station2 = 'gios1'; });
  assert.equal(c.airSummary('second'), null);
  assert.deepEqual([...c.airRows('stations').map(x => x.key)], ['lock1', 'gios1']);
});

test('#291: second station block can be hidden and moved from the gear (wx:air2)', () => {
  const c = airCard([{id:'weather.dom', name:'Dom', state:'sunny', attrs:{temperature:5}}]), html = {};
  const intro = {textContent:''};
  c.queue = () => {}; c.renderPageScene = () => {};
  c.$ = sel => sel === '#weather-intro' ? intro : null;
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.setPrefs(q=>{ q.ui.air_station2 = 'gios1'; });
  c.tabEdit = 'weather';
  c.renderWeather();
  assert.match(html['#weather-body'] || '', /data-act="tab-tile-hide" data-tab="weather" data-val="wx:air2"/);
  assert.match(html['#weather-body'], /class="air-stations"/);
  assert.equal((html['#weather-body'].match(/<\/svg>Jakość powietrza<\/h2>/g) || []).length, 1);
  assert.match(html['#weather-body'], /<span>InPost Air Leśnica<\/span>/);
  assert.match(html['#weather-body'], /<span>Zdzieszowice, ul\. Piastów<\/span>/);
  c.editTabTile('weather', 'up', 'wx:air2', ['wx:air','wx:air2']);
  c.renderWeather();
  assert.match(html['#weather-body'], /<span>Zdzieszowice, ul\. Piastów<\/span>[\s\S]*<span>InPost Air Leśnica<\/span>/);
  c._hass.devices.gios1.name = ' ';
  c.renderWeather();
  assert.match(html['#weather-body'], /<span>Na zewnątrz<\/span>/);
  c.editTabTile('weather', 'hide', 'wx:air2');
  c.renderWeather();
  assert.match(html['#weather-body'], /data-act="tab-tile-show" data-tab="weather" data-val="wx:air2"/);
  assert.doesNotMatch(html['#weather-body'], /class="air-stations"/);
  assert.match(html['#weather-body'], /Na zewnątrz<\/span>/);
  assert.match(html['#weather-body'], /<small>InPost Air Leśnica<\/small>/);
});
