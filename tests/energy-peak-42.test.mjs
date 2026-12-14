import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #42: power peak (capacity tariffs, e.g. 15-minute averages): Aura only shows sensors from HA, nothing is calculated
const kw = (id, state, unit = 'kW') => ({id, name:id, state:String(state), attrs:{unit_of_measurement:unit, device_class:'power'}});
const peakSensors = (cur = 4.2, fc = 8.6, last = 3.1, max = 9.4) => [
  kw('sensor.peak_current', cur), kw('sensor.peak_forecast', fc), kw('sensor.peak_last', last), kw('sensor.peak_month', max),
];
const full = {current:'sensor.peak_current', forecast:'sensor.peak_forecast', last:'sensor.peak_last', month_max:'sensor.peak_month', limit:10};
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function card({entities = peakSensors(), peak = full, energyPage, prefs, config = {}} = {}) {
  const hass = makeHass({entities});
  const c = cardWith(hass, {language:'en', energy_page:energyPage ?? (peak === undefined ? {} : {peak}), ...config});
  c.energyPrefs = {energy_sources:[], device_consumption:[]};
  if (prefs) c.setPrefs(p => { Object.assign(p.energy, prefs); });
  return c;
}

function render(c) {
  const html = {}, nodes = {};
  c.fillDiagram = () => {};
  c.loadEnergyPrefs = async () => {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  c.$ = selector => nodes[selector] ??= {};
  c.renderEnergy(c.getModel().rows);
  return {html, body:text(html['#energy-body'])};
}

// 10:07:30 local time: 7.5 minutes into the 10:00–10:15 interval
const at = (h, m, s = 0) => new Date(2026, 11, 14, h, m, s).getTime();

test('#42: the tile shows the forecast with current, last interval, month max, limit and time left', () => {
  const tile = text(card().peakTile(at(10, 7, 30)));
  assert.match(tile, /^Power peak 8\.6 kW Forecast for the interval · 15 min/);
  assert.match(tile, /Current interval 4\.2 kW/);
  assert.match(tile, /Last interval 3\.1 kW/);
  assert.match(tile, /Highest this month 9\.4 kW/);
  assert.match(tile, /Power limit 10 kW/);
  assert.match(tile, /Interval ends in 8 min/);
});

test('#42: colours follow warn_at × limit and the limit, the bar is capped at 100 %', () => {
  const level = (fc, extra = {}) => card({entities:peakSensors(1, fc), peak:{...full, ...extra}}).peakTile(at(10, 1));
  assert.match(level(5), /peak-tile peak-ok/);
  assert.match(level(8), /peak-tile peak-warn/);
  assert.match(level(10.5), /peak-tile peak-alert/);
  assert.match(level(10.5), /width:100\.0%/);
  assert.match(level(7, {warn_at:0.6}), /peak-warn/);
  assert.match(level(7, {warn_at:0.6}), /left:60\.0%/);
  assert.match(text(level(10.5)), /over limit/);
});

test('#42: only the current interval is enough; without a limit there is no bar and no colour', () => {
  const c = card({peak:{current:'sensor.peak_current'}});
  const tile = c.peakTile(at(10, 14, 50));
  assert.match(text(tile), /^Power peak 4\.2 kW Current interval · 15 min Interval ends in 1 min$/);
  assert.doesNotMatch(tile, /peak-bar|peak-ok|peak-warn|peak-alert/);
});

test('#42: units: W sensors, sensors without a unit (= kW), a limit entity and the interval length', () => {
  const entities = [kw('sensor.peak_current', 2500, 'W'), {id:'sensor.peak_forecast', name:'f', state:'6'}, {id:'input_number.peak_limit', name:'l', state:'5', attrs:{unit_of_measurement:'kW'}}];
  const c = card({entities, peak:{current:'sensor.peak_current', forecast:'sensor.peak_forecast', limit:'input_number.peak_limit', interval:60}});
  const tile = c.peakTile(at(10, 20));
  assert.match(text(tile), /Power peak 6 kW Forecast for the interval · 60 min/);
  assert.match(text(tile), /Current interval 2\.5 kW/);
  assert.match(text(tile), /Power limit 5 kW/);
  assert.match(text(tile), /Interval ends in 40 min/);
  assert.match(tile, /peak-alert/);
});

test('#42: unavailable sensors show — and no colour, nothing breaks', () => {
  const c = card({entities:[kw('sensor.peak_current', 'unavailable'), kw('sensor.peak_forecast', 'unknown')]});
  const tile = text(c.peakTile(at(10, 0)));
  assert.match(tile, /^Power peak — /);
  assert.match(tile, /Last interval —/);
});

test('#42: the tile sits in the Meters block of the Energy tab; without `peak` nothing changes', () => {
  const r = render(card());
  assert.match(r.body, /Power peak 8\.6 kW/);
  const none = card({energyPage:{}});
  assert.equal(none.peakConfig(), null);
  assert.equal(none.peakTile(), '');
  assert.equal(card({energyPage:{peak:false}}).peakConfig(), null);
  assert.equal(card({energyPage:{peak:{last:'sensor.peak_last'}}}).peakConfig(), null, 'last alone is not enough');
});

test('#42: the Energy tab is available with only a peak from Settings', () => {
  const c = card({energyPage:null, config:{energy_page:undefined}, prefs:{peak_current:'sensor.peak_current'}});
  assert.equal(c.tabAvailable('energy'), true);
});

test('#42: Settings choices win over YAML, the limit from Settings is a number in kW', () => {
  const c = card({prefs:{peak_forecast:'sensor.peak_current', peak_limit:4}});
  const p = c.peakConfig();
  assert.equal(p.forecast, 'sensor.peak_current');
  assert.equal(p.current, 'sensor.peak_current');
  assert.equal(p.limit, 4);
  assert.match(c.peakTile(at(10, 0)), /peak-alert/);
});

test('#42: Settings: four sensor pickers and a limit field, YAML values as the default option', () => {
  const c = card();
  const html = c.peakSettingsHTML();
  for (const key of ['current', 'forecast', 'last', 'month_max']) assert.match(html, new RegExp(`data-pick="peak" data-id="${key}"`));
  assert.match(html, /class="ed-input peak-limit"[^>]*placeholder="YAML: 10"/);
  const opts = c.pickOptions('peak', 'forecast');
  assert.equal(opts.value, '');
  assert.match(opts.options[0][1], /^YAML: /);
  assert.ok(opts.options.some(([v]) => v === 'sensor.peak_month'));
  assert.equal(c.pickOptions('peak', 'nope'), null);
});

test('#42: stored settings are checked: entity ids and a sane limit only, other peak_* fields stay as plain values', () => {
  const c = card();
  c.setPrefs(p => { p.energy.peak_current = 'not an entity'; p.energy.peak_forecast = 'sensor.peak_forecast'; p.energy.peak_limit = -3; p.energy.peak_future = 'x'; });
  const E = c.prefs().energy;
  assert.equal(E.peak_forecast, 'sensor.peak_forecast');
  assert.equal(E.peak_current, undefined);
  assert.equal(E.peak_limit, undefined);
  assert.equal(E.peak_future, 'x');
});
