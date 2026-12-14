// #202: rain in the weather entity's own unit, and the weather source picked in Settings
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hass = () => makeHass({entities:[
  {id:'weather.forecast_home', name:'Forecast Home', state:'rainy', attrs:{temperature:4, temperature_unit:'°C', precipitation_unit:'mm', supported_features:3}},
  {id:'weather.ecowitt', name:'Ecowitt', state:'sunny', attrs:{temperature:41, temperature_unit:'°F', precipitation_unit:'in', supported_features:3}},
]});
const card = (config = {}) => { const c = cardWith(hass(), config); c.queue = () => {}; c.toast = () => {}; return c; };
const pick = (c, val) => { c.picking = {kind:'ui', id:'weather_entity'}; c.closePicker = () => {}; c.choosePicked(val); };

test('#202: rain uses precipitation_unit of the weather entity, mm without it', () => {
  const c = card({weather_entity:'weather.ecowitt'});
  c.subscribeForecast = () => {};
  const at = h => new Date(Date.now() + h * 3600e3).toISOString();
  c.forecast = {hourly:[{datetime:at(0), condition:'rainy', temperature:40, precipitation:0.12}],
    daily:[{datetime:at(0), condition:'rainy', temperature:44, templow:35, precipitation:0.4}]};
  const out = {};
  c.$ = () => ({});
  c.setHTML = (k, v) => { out[k] = v; };
  c.renderPageScene = () => {};
  c.renderWeather();
  const html = Object.values(out).join('');
  assert.match(html, /0[.,]1\s*in/);
  assert.match(html, /0[.,]4\s*in/);
  assert.doesNotMatch(html, /\d\s*mm/);
  // without precipitation_unit the forecast stays in mm
  const plain = card({weather_entity:'weather.forecast_home'});
  plain.subscribeForecast = () => {};
  delete plain._hass.states['weather.forecast_home'].attributes.precipitation_unit;
  plain.model = null;
  plain.forecast = c.forecast;
  const out2 = {};
  plain.$ = () => ({});
  plain.setHTML = (k, v) => { out2[k] = v; };
  plain.renderPageScene = () => {};
  plain.renderWeather();
  assert.match(Object.values(out2).join(''), /0[.,]1\s*mm/);
});

test('#202: weather source from Settings wins over YAML and automatic choice; Automatic clears it', () => {
  const c = card();
  const auto = c.weatherRow().id, other = auto === 'weather.ecowitt' ? 'weather.forecast_home' : 'weather.ecowitt';
  const p = c.pickOptions('ui', 'weather_entity');
  assert.equal(p.value, '');
  assert.deepEqual(JSON.parse(JSON.stringify(p.options.map(([v]) => v).sort())), ['', 'weather.ecowitt', 'weather.forecast_home']);
  pick(c, other);
  assert.equal(c.uiPrefs().weather_entity, other);
  assert.equal(c.weatherRow().id, other);
  assert.equal(c.weatherRow(true).id, other);
  pick(c, '');
  assert.equal(c.uiPrefs().weather_entity, undefined);
  assert.equal(c.weatherRow().id, auto);
  const y = card({weather_entity:'weather.ecowitt'});
  assert.equal(y.weatherRow().id, 'weather.ecowitt');
  pick(y, 'weather.forecast_home');
  assert.equal(y.weatherRow().id, 'weather.forecast_home');
});

test('#202: a picked weather entity that disappeared falls back to automatic; offline gives no live reading', () => {
  const c = card();
  pick(c, 'weather.ecowitt');
  c.row('weather.ecowitt').state = 'unavailable';
  c._hass.states['weather.ecowitt'].state = 'unavailable';
  c.model = null;
  assert.equal(c.weatherRow(true), null);
  delete c._hass.states['weather.ecowitt'];
  c.model = null;
  assert.equal(c.weatherRow().id, 'weather.forecast_home');
});

test('#202: Settings shows the weather source picker with the current choice', () => {
  const c = card();
  pick(c, 'weather.ecowitt');
  const out = {};
  c.setHTML = (k, v) => { out[k] = v; };
  c.renderSettings([], []);
  const html = Object.values(out).join('');
  assert.match(html, /data-pick="ui" data-id="weather_entity"/);
  assert.match(html, /Ecowitt/);
});
