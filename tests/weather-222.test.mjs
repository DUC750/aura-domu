// #222: optional humidity and wind speed in Home weather overview + interactive daily forecasts
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const dayAt = (offsetDays, hour = 12) => {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
};

const mkCard = (hass, config = {}) => {
  const c = cardWith(hass, config);
  c.queue = () => {};
  c.toast = () => {};
  c.subscribeForecast = () => {};
  c.renderPageScene = () => {};
  return c;
};

const renderWeatherHTML = c => {
  const out = {};
  c.$ = () => ({});
  c.setHTML = (k, v) => { out[k] = v; };
  c.renderWeather();
  return Object.values(out).join('');
};

const clickBtn = (c, dataset, targetOverrides = {}) => {
  const btn = {dataset, closest: sel => sel === 'button' ? btn : null};
  const target = {
    closest: sel => targetOverrides[sel] ?? (sel === 'button' ? btn : null),
  };
  c.click({target, preventDefault(){}, stopPropagation(){}});
};

test('#222: Home weather overview hides humidity and wind by default, shows them when enabled in Settings', () => {
  const hass = makeHass({
    language: 'en',
    entities: [
      {id:'weather.home', name:'Home', state:'sunny', attrs:{temperature:21, temperature_unit:'°C', humidity:54, wind_speed:14.2, wind_speed_unit:'km/h', supported_features:3}},
      {id:'weather.station', name:'Station', state:'cloudy', attrs:{temperature:68, temperature_unit:'°F', humidity:62, wind_speed:9, wind_speed_unit:'mph', supported_features:3}},
    ],
  });
  const c = mkCard(hass);
  // Default: off (preserves existing overview)
  assert.equal(c.homeWeatherDetailsOn(), false);
  const model = c.getModel();
  c.overview(model.rows, []);
  assert.doesNotMatch(c.snapshot.weather, /humidity|wind|54%|14/);

  // Settings GUI exposes the option and toggles it via ui-flag
  let settingsHtml = '';
  c.setHTML = (_, v) => { settingsHtml += v; };
  c.renderSettings([], []);
  assert.match(settingsHtml, /data-act="ui-flag" data-key="home_weather_details" data-val="true" aria-pressed="false"/);
  assert.match(settingsHtml, /Humidity and wind on Home/);

  clickBtn(c, {act:'ui-flag', key:'home_weather_details', val:'true'});
  assert.equal(c.homeWeatherDetailsOn(), true);
  c.overview(model.rows, []);
  assert.match(c.snapshot.weather, /humidity 54%/);
  assert.match(c.snapshot.weather, /wind 14[.,]2 km\/h/);

  // Selected weather entity from Settings wins and uses its own units
  c.picking = {kind:'ui', id:'weather_entity'};
  c.closePicker = () => {};
  c.choosePicked('weather.station');
  c.overview(c.getModel().rows, []);
  assert.match(c.snapshot.weather, /humidity 62%/);
  assert.match(c.snapshot.weather, /wind 9 mph/);

  // Selected entity offline produces no Home weather overview (matching #202)
  c._hass.states['weather.station'].state = 'unavailable';
  c.model = null;
  c.overview(c.getModel().rows, []);
  assert.equal(c.snapshot.weather, '');
});

test('#222: Home weather overview hides missing humidity or wind readings and uses Polish translations', () => {
  const hass = makeHass({
    language: 'pl',
    entities: [
      {id:'weather.only_hum', name:'Hum', state:'cloudy', attrs:{temperature:15, temperature_unit:'°C', humidity:71}},
    ],
  });
  hass.config.unit_system = {temperature:'°C', wind_speed:'m/s'};
  const c = mkCard(hass, {home_weather_details:true});
  c.overview(c.getModel().rows, []);
  assert.match(c.snapshot.weather, /wilgotność 71%/);
  assert.doesNotMatch(c.snapshot.weather, /wiatr|undefined|NaN|—/);

  // Only wind (using unit_system fallback when wind_speed_unit is absent)
  c._hass.states['weather.only_hum'].attributes = {friendly_name:'Hum', temperature:15, temperature_unit:'°C', wind_speed:5.4};
  c.model = null;
  c.overview(c.getModel().rows, []);
  assert.doesNotMatch(c.snapshot.weather, /wilgotność/);
  assert.match(c.snapshot.weather, /wiatr 5[.,]4 m\/s/);
});

test('#222: Weather tab daily forecast rows expand/collapse with available readings and matching hourly slots', () => {
  const hass = makeHass({
    language: 'en',
    entities: [
      {id:'weather.ecowitt', name:'Ecowitt', state:'rainy', attrs:{
        temperature:60, temperature_unit:'°F', precipitation_unit:'in', wind_speed_unit:'mph', pressure_unit:'inHg', supported_features:3,
      }},
    ],
  });
  const c = mkCard(hass);
  const d0 = dayAt(0, 12), d1 = dayAt(1, 12);
  const k0 = c.dayKey(Date.parse(d0)), k1 = c.dayKey(Date.parse(d1));
  c.forecast = {
    daily: [
      {
        datetime: d0, condition: 'rainy', temperature: 64, templow: 48,
        apparent_temperature: 61, precipitation: 0.35, precipitation_probability: 80,
        humidity: 78, wind_speed: 12, wind_gust_speed: 22, wind_bearing: 270,
        pressure: 29.8, uv_index: 3, cloud_coverage: 85, dew_point: 52,
      },
      {
        datetime: d1, condition: 'sunny', temperature: 70,
      },
    ],
    hourly: [
      {datetime: dayAt(0, 14), condition: 'rainy', temperature: 63, precipitation: 0.12},
      {datetime: dayAt(0, 18), condition: 'cloudy', temperature: 58, precipitation_probability: 30},
    ],
  };

  // Collapsed by default
  const initial = renderWeatherHTML(c);
  assert.match(initial, new RegExp(`data-act="weather-day" data-day="${k0}" aria-expanded="false"`));
  assert.doesNotMatch(initial, /class="day-detail"/);

  // Tap day 0: expands with all available metrics in local units + matching hourly strip
  clickBtn(c, {act:'weather-day', day:k0});
  assert.equal(c.weatherDay, k0);
  const open0 = renderWeatherHTML(c);
  assert.match(open0, new RegExp(`data-act="weather-day" data-day="${k0}" aria-expanded="true"`));
  assert.match(open0, /class="day-detail"/);
  assert.match(open0, /64\s*°F\s*\/\s*48\s*°F/);
  assert.match(open0, /Feels like.*61\s*°F/);
  assert.match(open0, /Precipitation.*0[.,]4\s*in\s*\(80%\)/);
  assert.match(open0, /Humidity.*78%/);
  assert.match(open0, /Wind.*12\s*mph/);
  assert.match(open0, /Wind gusts.*22\s*mph/);
  assert.match(open0, /Pressure.*29[.,]8\s*inHg/);
  assert.match(open0, /UV index.*3/);
  assert.match(open0, /Cloud cover.*85%/);
  assert.match(open0, /Dew point.*52\s*°F/);
  assert.match(open0, /class="day-hours"/);
  assert.equal((open0.match(/class="day-hour"/g) || []).length, 2);

  // Tap day 1 (sparse readings, no matching hourly slots): switches selection and hides missing fields
  clickBtn(c, {act:'weather-day', day:k1});
  assert.equal(c.weatherDay, k1);
  const open1 = renderWeatherHTML(c);
  assert.match(open1, new RegExp(`data-act="weather-day" data-day="${k0}" aria-expanded="false"`));
  assert.match(open1, new RegExp(`data-act="weather-day" data-day="${k1}" aria-expanded="true"`));
  const detail1 = open1.slice(open1.indexOf('<div class="day-detail"'));
  assert.match(detail1, /70\s*°F/);
  assert.doesNotMatch(detail1, /Feels like|Precipitation|Humidity|Wind|Pressure|UV index|Cloud cover|Dew point/);
  assert.doesNotMatch(detail1, /class="day-hours"/);

  // Tap day 1 again: collapses detail panel
  clickBtn(c, {act:'weather-day', day:k1});
  assert.equal(c.weatherDay, null);
  assert.doesNotMatch(renderWeatherHTML(c), /class="day-detail"/);
});

test('#222: tapping a day in Home 5-day forecast opens Weather tab with that day expanded', () => {
  const hass = makeHass({
    language: 'en',
    entities: [{id:'weather.home', name:'Weather', state:'sunny', attrs:{temperature:20, supported_features:1}}],
  });
  const c = mkCard(hass);
  c.snapshot = {mood:'calm'};
  const d0 = dayAt(0, 12), d2 = dayAt(2, 12);
  const k2 = c.dayKey(Date.parse(d2));
  c.forecast = {
    daily: [
      {datetime: d0, condition: 'sunny', temperature: 20, templow: 10},
      {datetime: dayAt(1, 12), condition: 'cloudy', temperature: 18, templow: 9},
      {datetime: d2, condition: 'rainy', temperature: 16, templow: 8, precipitation: 4.5, humidity: 82},
    ],
  };

  // Home stage forecast tags each day with data-day while keeping existing markup
  const stageHtml = c.stageForecastHTML(false);
  assert.match(stageHtml, new RegExp(`data-day="${k2}" class="sf-day"`));

  // Tapping day 2 inside #stage-forecast selects that day and navigates to weather
  let navigated = null;
  c.navigate = p => { navigated = p; };
  clickBtn(c, {go:'weather'}, {'.sf-day[data-day]': {dataset:{day:k2}}});
  assert.equal(navigated, 'weather');
  assert.equal(c.weatherDay, k2);

  // Weather view renders with day 2 expanded
  const wxHtml = renderWeatherHTML(c);
  assert.match(wxHtml, new RegExp(`data-act="weather-day" data-day="${k2}" aria-expanded="true"`));
  assert.match(wxHtml, /4[.,]5\s*mm/);
  assert.match(wxHtml, /82%/);
});
