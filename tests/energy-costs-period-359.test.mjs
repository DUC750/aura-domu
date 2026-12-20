import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#359: wybór dat początku i końca okresu rozliczeniowego w kosztach energii', async () => {
  const calls = [];
  const hass = makeHass({
    language: 'en',
    entities: [{id:'sensor.grid_kwh', name:'Grid', state:'100', attrs:{unit_of_measurement:'kWh'}}],
  });
  hass.config.currency = 'BGN';
  hass.callWS = async msg => {
    calls.push(msg);
    if (msg.type === 'recorder/get_statistics_metadata') {
      return [{statistic_id:'sensor.grid_kwh', statistics_unit_of_measurement:'kWh'}];
    }
    if (msg.type === 'recorder/statistic_during_period') {
      return {change: msg.fixed_period ? 150 : 10};
    }
    return null;
  };

  const c = cardWith(hass, {energy_page:{}});
  c.queue = c.toast = () => {};
  c.$ = () => null;
  let settingsHtml = '', resultsHtml = '';
  c.setHTML = (sel, html) => {
    if (sel === '#energy-cost-settings') settingsHtml = html;
    if (sel === '#energy-cost-results') resultsHtml = html;
  };

  const form = (obj) => ({
    has: k => Object.hasOwn(obj, k),
    get: k => obj[k],
  });

  // Błędna kolejność dat nie zapisuje się
  c.saveEnergyCostConfig(form({price:'0.25', currency:'BGN', grid:'sensor.grid_kwh', bill_start:'2026-12-15', bill_end:'2026-12-10'}));
  assert.equal(c.energyCostConfig().bill_start, '');

  // Poprawny zakres 5 dni (2026-12-10 .. 2026-12-14)
  c.saveEnergyCostConfig(form({price:'0.25', currency:'BGN', grid:'sensor.grid_kwh', bill_start:'2026-12-10', bill_end:'2026-12-14'}));
  assert.equal(c.energyCostConfig().bill_start, '2026-12-10');
  assert.equal(c.energyCostConfig().bill_end, '2026-12-14');

  const plan = c.energyCostPlan(c.config.energy_page);
  await c.loadEnergyCosts(plan);

  const monthCall = calls.find(m => m.type === 'recorder/statistic_during_period' && m.fixed_period?.end_time && new Date(m.fixed_period.end_time) - new Date(m.fixed_period.start_time) > 2 * 864e5);
  assert.ok(monthCall, 'oczekiwano zapytania fixed_period dla okresu rozliczeniowego');

  const summary = c.energyCostSummary(plan, c.config.energy_page);
  // 150 kWh * 0.25 = 37.50 BGN; 5 dni -> średnia 7.50 BGN/dzień
  assert.equal(summary.month.value, 37.5);
  assert.equal(summary.mean.value, 7.5);

  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, /name="bill_start" type="date" value="2026-12-10"/);
  assert.match(settingsHtml, /name="bill_end" type="date" value="2026-12-14"/);
  assert.match(resultsHtml, /Billing period: 2026-12-10 – 2026-12-14/);
  assert.match(resultsHtml, /Electricity cost in period/);
});

test('koszty energii: przycisk „Z panelu Energia HA” pozostaje aktywny przy włączonym panelu Energia HA', () => {
  const hass = makeHass({
    language: 'en',
    entities: [
      {id:'sensor.grid_kwh', name:'Grid kWh', state:'100', attrs:{unit_of_measurement:'kWh', state_class:'total_increasing', device_class:'energy'}},
      {id:'sensor.home_kwh', name:'Home kWh', state:'200', attrs:{unit_of_measurement:'kWh', state_class:'total_increasing', device_class:'energy'}},
    ],
  });
  const c = cardWith(hass, {energy_page:{}});
  c.queue = c.toast = () => {};
  c.$ = () => null;
  c.energyPrefs = {
    energy_sources: [{type:'grid', flow_from:[{stat_energy_from:'sensor.grid_kwh', number_energy_price:0.3}], flow_to:[]}],
  };
  let settingsHtml = '';
  c.setHTML = (sel, html) => { if (sel === '#energy-cost-settings') settingsHtml = html; };

  // Domyślnie: aktywny jest „From the HA Energy dashboard”, a nie „None”
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="" aria-pressed="true"/);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="none" aria-pressed="false"/);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="home" data-val="" aria-pressed="true"/);

  // Po wybraniu „None” aktywny jest „None”
  c.setCostStat('grid', 'none');
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="none" aria-pressed="true"/);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="" aria-pressed="false"/);

  // Po kliknięciu z powrotem „From the HA Energy dashboard” znów jest aktywny
  c.click({preventDefault(){}, stopPropagation(){}, target:{closest: sel => sel === 'button' ? {dataset:{act:'cost-stat', key:'grid', val:''}, closest:()=>null} : null}});
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="" aria-pressed="true"/);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="none" aria-pressed="false"/);

  // Zapis formularza zachowuje wybór „From the HA Energy dashboard” (null) i „None” ('')
  c.setCostStat('home', 'none');
  c.saveEnergyCostConfig({has: k => k === 'price', get: k => k === 'price' ? '0.35' : ''});
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="grid" data-val="" aria-pressed="true"/);
  assert.match(settingsHtml, /data-act="cost-stat" data-key="home" data-val="none" aria-pressed="true"/);
});
