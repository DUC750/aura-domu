import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith,loadCard} from './harness.mjs';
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

// 10:07:30 UTC: 7.5 minutes into the 10:00–10:15 interval
const at = (h, m, s = 0) => Date.UTC(2026, 11, 14, h, m, s);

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

test('#42: units: W sensors, kW sensors, a limit entity and the interval length', () => {
  const entities = [kw('sensor.peak_current', 2500, 'W'), kw('sensor.peak_forecast', 6), {id:'input_number.peak_limit', name:'l', state:'5', attrs:{unit_of_measurement:'kW'}}];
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

test('#42: Settings: sensor pickers and a limit field, YAML values as the default option', () => {
  const c = card();
  const html = c.peakSettingsHTML();
  for (const key of ['current', 'forecast', 'last', 'month_max', 'limit_entity', 'interval_end']) assert.match(html, new RegExp(`data-pick="peak" data-id="${key}"`));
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

test('#42: HA wall time, non-hour offsets, midnight, DST and invalid zone', () => {
  const c = card();
  const left = (time_zone,interval,now) => {
    c._hass.config = {time_zone};
    return c.peakLeft({interval},now);
  };
  assert.equal(left('Asia/Kathmandu',60,at(10,20)), '55 min');
  assert.equal(left('Australia/Darwin',30,at(10,30)), '30 min');
  assert.equal(left('UTC',7,at(23,59)), '1 min');
  assert.equal(left('UTC',1440,at(0,0)), '1,440 min');
  assert.equal(left('Europe/Berlin',15,Date.parse('2026-03-29T01:00Z')), '15 min');
  assert.equal(left('Invalid/Zone',15,at(10,0)), '—');
});

test('#42: absolute interval end overrides alignment and never falls back to browser time', () => {
  const id = 'sensor.end', c = card({entities:[...peakSensors(),{id,name:id,state:'2026-12-14T11:19:00+01:00',attrs:{device_class:'timestamp'}}],peak:{...full,interval_end:id}});
  assert.ok(c.pickOptions('peak','interval_end').options.some(([v])=>v === id));
  assert.match(c.peakTile(at(10,12,10)), /class="peak-left">7 min/);
  assert.equal(c.peakLeft(c.peakConfig(),at(10,19)), '—');
  for (const state of ['unavailable','unknown','','2026-12-14T10:19:00','2026-12-14T11:19:00Z']) {
    c.row(id).state = state;
    assert.equal(c.peakLeft(c.peakConfig(),at(10,12)), '—');
  }
});

test('#42: only supported power units, valid finite readings and positive limits give a status', () => {
  const c = card({entities:peakSensors(1,2)});
  const f = c.row(full.forecast);
  for (const state of ['',' ','NaN','unknown','unavailable','0x10','1e309',null,false]) {
    f.state = state;
    assert.equal(c.peakW(f.id),null);
    assert.doesNotMatch(c.peakTile(),/peak-ok/);
  }
  f.state = '2';
  for (const unit of [undefined,'','kWh','mW','%']) {
    f.attrs.unit_of_measurement = unit;
    assert.equal(c.peakW(f.id),null);
    assert.ok(!c.pickOptions('peak','forecast').options.some(([v])=>v === f.id));
  }
  f.attrs.unit_of_measurement = 'MW';
  assert.equal(c.peakW(f.id),2e6);
  f.state = '-0.002';
  assert.match(text(c.peakTile()),/-2 kW/);
  assert.doesNotMatch(c.peakTile(),/peak-bar|peak-ok/);
  f.state = '0';
  assert.match(c.peakTile(),/peak-ok/);
  c.config.energy_page.peak = {...full,limit:f.id};
  assert.doesNotMatch(c.peakTile(),/peak-bar|peak-ok/);
});

test('#42: settings validate, override YAML per field, preserve failed edits and round-trip via account backup', () => {
  const c = card({peak:{...full,warn_at:0.65,interval:20}});
  let error;
  c.toast = msg => { error = msg; };
  const save = (peakField,value) => c.savePeakField({dataset:{peakField},value,setAttribute(){},removeAttribute(){}});
  save('limit','4,5');
  save('warn_at','72,5');
  save('interval','30');
  for (const [k,v] of [['interval','1.2'],['interval','1441'],['warn_at','4'],['limit','-2'],['limit','oops']]) {
    error = null;
    save(k,v);
    assert.match(error,/Invalid value/);
  }
  assert.equal(c.peakConfig().limit,4.5);
  c.setPrefs(p=>{ p.energy.peak_limit_entity = full.month_max; });
  assert.equal(c.peakConfig().limit,full.month_max);
  const other = card();
  other.queue = other.toast = () => {};
  assert.equal(other.importPrefs(c.backupText()),true);
  assert.equal(other.peakConfig().limit,full.month_max);
  assert.equal(other.peakConfig().warn,0.725);
  assert.equal(other.peakConfig().interval,30);
  c.setPrefs(p=>{ delete p.energy.peak_limit_entity; });
  for (const k of ['limit','warn_at','interval']) save(k,'');
  assert.equal(c.peakConfig().limit,10);
  assert.equal(c.peakConfig().warn,0.65);
  assert.equal(c.peakConfig().interval,20);
});

test('#42: existing clock updates only the countdown and skips unchanged text', () => {
  const c = card();
  c.ui.page = 'energy';
  c.applyKiosk = () => {};
  let writes = 0, value = '';
  const node = {get textContent(){return value;},set textContent(v){value = v; writes++;}};
  c.$ = s => s === '.peak-left' ? node : {};
  c.peakLeft = () => '8 min';
  c.queue = () => assert.fail('no render');
  c.tick();
  c.tick();
  assert.equal(writes,1);
  assert.equal(value,'8 min');
});

test('#42: a broken reference cannot produce a reassuring status or invented deadline', () => {
  const c = card({peak:{current:full.current,forecast:'broken',interval_end:'input_number.end',limit:10}});
  assert.doesNotMatch(c.peakTile(),/peak-ok/);
  assert.match(text(c.peakTile()),/Interval ends in —/);
  assert.doesNotMatch(card({entities:peakSensors('unknown',2)}).peakTile(),/peak-ok/);
  assert.equal(card({peak:false,prefs:{peak_current:full.current}}).peakTile(),'');
  assert.equal(card({peak:{current:'light.kitchen'}}).peakTile(),'');
});

test('#42: distinguish an invalid current reference from a forecast-only setup', () => {
  const c = card({entities:peakSensors(1,2),peak:{...full,current:'light.invalid'}});
  assert.doesNotMatch(c.peakTile(),/peak-ok/);
  assert.match(text(c.peakTile()),/Current interval —/);
  c.row(full.forecast).state = '11';
  assert.match(c.peakTile(),/peak-alert/);
  c.row(full.forecast).state = '2';
  delete c.config.energy_page.peak.current;
  assert.match(c.peakTile(),/peak-ok/);
  assert.doesNotMatch(text(c.peakTile()),/Current interval/);
});

test('#42: a decimal warning threshold includes its exact boundary', () => {
  const c = card({entities:peakSensors(0,0.7),peak:{...full,warn_at:0.07}});
  assert.match(c.peakTile(),/peak-warn/);
  c.row(full.forecast).state = '0.699';
  assert.match(c.peakTile(),/peak-ok/);
});

test('#42: localized peak inputs round-trip in every card language', () => {
  const c = card();
  for (const language of loadCard().run('langCodes()')) {
    c.config.language = language;
    c.applyLang();
    assert.equal(c.lang,language);
    for (const [k,v] of [['interval',1440],['warn_at',0.725],['limit',1234.56],['limit',1e-13]]) {
      const key = 'peak_' + k;
      c.setPrefs(p=>{p.energy[key] = v;});
      const [,value] = c.peakSettingsHTML().match(new RegExp('data-peak-field="' + k + '"[^>]* value="([^"]*)"'));
      c.setPrefs(p=>{delete p.energy[key];});
      c.savePeakField({dataset:{peakField:k},value,removeAttribute(){},setAttribute(){assert.fail(language+' '+value);}});
      assert.equal(c.prefs().energy[key],v,language+' '+k);
    }
  }
});

test('#42: live settings updates keep the focused input and refresh the device list', () => {
  const c = card();
  let lists = 0, bodies = 0;
  c.renderDevList = () => lists++;
  c.setHTML = selector => { if (selector === '#settings-body') bodies++; };
  const field = {matches:s=>s.split(',').map(x=>x.trim()).includes('[data-peak-field]')};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '#settings-body' ? {contains:el=>el === field} : $(sel);
  c.shadowRoot.activeElement = field;
  c.renderSettings([],[]);
  assert.equal(lists,1);
  assert.equal(bodies,0);
  c.shadowRoot.activeElement = null;
  c.renderSettings([],[]);
  assert.equal(bodies,1);
});

test('closed power peak pickers only read the selected meter and keep the open list intact', () => {
  const c = card({prefs:{peak_current:'sensor.peak_current'}});
  const read = c.peakW.bind(c), calls = [];
  c.peakW = id => { calls.push(id); return read(id); };

  assert.match(c.peakSettingsHTML(),/sensor\.peak_current · 4\.2 kW/);
  assert.deepEqual(calls.splice(0),['sensor.peak_current']);

  c.row('sensor.peak_current').state = '5.5';
  assert.match(c.peakSettingsHTML(),/sensor\.peak_current · 5\.5 kW/);
  assert.deepEqual(calls.splice(0),['sensor.peak_current']);

  const open = c.pickOptions('peak','current');
  assert.match(open.options.find(([id])=>id === open.value)[1],/5\.5 kW/);
  assert.equal(calls.length,4);
  assert.ok(open.options.some(([id])=>id === 'sensor.peak_forecast'));
});

test('closed power peak pickers preserve the defaults and missing selections', () => {
  const c = card({prefs:{peak_forecast:'sensor.missing'}});
  c.peakW = () => assert.fail('There is no selected power meter to read');
  const html = c.peakSettingsHTML();
  assert.match(html,/YAML: sensor\.peak_current/);
  assert.match(html,/sensor\.missing · /);
});
