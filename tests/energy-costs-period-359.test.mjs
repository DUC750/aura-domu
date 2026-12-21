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

// #359 (dalej): okres co miesiąc i własny przycisk „Wyczyść daty” (Wyczyść w kalendarzu iOS nie czyści pola)
test('#359: billing period repeats every month and dates can be cleared', () => {
  const hass = makeHass({language:'en', entities:[{id:'sensor.grid_kwh', name:'Grid', state:'100', attrs:{unit_of_measurement:'kWh'}}]});
  hass.config.currency = 'BGN';
  const c = cardWith(hass, {energy_page:{}});
  c.queue = c.toast = () => {};
  c.$ = () => null;
  let settingsHtml = '';
  c.setHTML = (sel, html) => { if (sel === '#energy-cost-settings') settingsHtml = html; };
  const form = obj => ({has:k => Object.hasOwn(obj, k), get:k => obj[k]});
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const now = new Date(), today = ymd(now);
  // okres sprzed trzech miesięcy: 15 – 14 następnego miesiąca
  const s = ymd(new Date(now.getFullYear(), now.getMonth() - 3, 15)), e = ymd(new Date(now.getFullYear(), now.getMonth() - 2, 14));
  c.saveEnergyCostConfig(form({price:'0.25', bill_start:s, bill_end:e, bill_repeat:'on'}));
  const cfg = c.energyCostConfig();
  assert.equal(cfg.bill_repeat, true);
  assert.ok(cfg.bill_start <= today && today <= cfg.bill_end, `${cfg.bill_start}..${cfg.bill_end} covers ${today}`);
  assert.match(cfg.bill_start, /-15$/);
  assert.match(cfg.bill_end, /-14$/);
  // formularz pokazuje zapisane daty, a nie przesunięte
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(settingsHtml, new RegExp(`name="bill_start" type="date" value="${s}"`));
  assert.match(settingsHtml, /name="bill_repeat" checked/);
  assert.match(settingsHtml, /data-act="cost-bill-clear"/);
  // zapis bez zaznaczenia wyłącza powtarzanie; inny zapis (tylko cena) go nie rusza
  c.saveEnergyCostConfig(form({price:'0.25', bill_start:s, bill_end:e}));
  assert.equal(c.energyCostConfig().bill_start, s);
  assert.equal(c.energyCostConfig().bill_repeat, false);
  // tylko początek + co miesiąc: koniec to dzień przed tym samym dniem następnego miesiąca
  c.saveEnergyCostConfig(form({bill_start:s, bill_end:'', bill_repeat:'on'}));
  c.saveEnergyCostConfig(form({price:'0.3'}));
  const open = c.energyCostConfig();
  assert.equal(open.bill_repeat, true);
  assert.ok(open.bill_start <= today && today <= open.bill_end);
  assert.match(open.bill_end, /-14$/);
  // „Wyczyść daty” wraca do miesiąca kalendarzowego
  c.click({preventDefault(){}, stopPropagation(){}, target:{closest:sel => sel === 'button' ? {dataset:{act:'cost-bill-clear'}, closest:() => null} : null}});
  const cleared = c.energyCostConfig();
  assert.equal(cleared.bill_start, '');
  assert.equal(cleared.bill_end, '');
  assert.equal(cleared.bill_repeat, false);
  c.renderEnergyCosts(c.config.energy_page);
  assert.doesNotMatch(settingsHtml, /data-act="cost-bill-clear"/);
});

test('#359: monthly roll keeps the day and fits short months', async () => {
  const {readFileSync} = await import('node:fs');
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const code = src.match(/const billYmd[^]*?\n};\n/)[0];
  const billRoll = new Function(`${code}; return billRoll;`)();
  assert.deepEqual(billRoll('2026-01-31','2026-02-27','2026-03-05'), {start:'2026-02-28', end:'2026-03-27'});
  assert.deepEqual(billRoll('2026-01-15','2026-02-14','2026-02-10'), {start:'2026-01-15', end:'2026-02-14'});
  assert.deepEqual(billRoll('2026-11-15','','2026-12-21'), {start:'2026-12-15', end:'2027-01-14'});
  assert.deepEqual(billRoll('2026-12-01','2026-12-31','2027-02-10'), {start:'2027-02-01', end:'2027-02-28'});
});
