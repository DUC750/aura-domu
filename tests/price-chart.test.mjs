// 0.18.8 (Henny): wykres dynamicznych cen prądu na zakładce Energia – formaty integracji, strefa czasowa, bez fikcyjnych danych.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tz = 'Europe/Warsaw';
const card = (entities, prefs) => {
  const hass = makeHass({entities}); hass.config.time_zone = tz;
  const c = cardWith(hass, {});
  if (prefs) c.setPrefs(prefs);
  return c;
};
const slotsFrom = (start, n, mins, f) => Array.from({length:n}, (_, i) => ({t:start + i * mins * 60e3, e:start + (i + 1) * mins * 60e3, v:f(i)}));
const iso = t => new Date(t).toISOString();

test('Nord Pool: raw_today i raw_tomorrow (15 min, ceny ujemne), wykres z „Teraz”, min i maks', () => {
  const c0 = card([]); const d0 = c0.dayStart(0), d1 = c0.dayStart(1);
  assert.equal(new Intl.DateTimeFormat('en-GB', {timeZone:tz, hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(d0), '00:00');
  const raw = (d, n) => slotsFrom(d, n, 15, i => (i % 40) / 100 - 0.05).map(s => ({start:iso(s.t), end:iso(s.e), value:s.v}));
  const c = card([{id:'sensor.nordpool_kwh_pl_pln', name:'Nord Pool', state:'0.21', attrs:{unit_of_measurement:'PLN/kWh', currency:'PLN', raw_today:raw(d0, 96), raw_tomorrow:raw(d1, 96), tomorrow_valid:true}}]);
  const slots = c.priceSlots(c.row('sensor.nordpool_kwh_pl_pln'));
  assert.equal(slots.length, 192);
  assert.equal(slots[1].t - slots[0].t, 15 * 60e3);
  const html = c.priceChart();
  assert.match(html, /class="price-now-line"/);
  assert.match(html, /price-bar[^"]*" style="top:/, 'ceny ujemne: słupek pod linią zera');
  assert.match(html, /data-act="price-day" data-val="1"/, 'przełącznik Dzisiaj / Jutro');
  assert.equal((html.match(/class="price-col"/g) || []).length, 24, '15 min uśrednione do 24 godzin');
  assert.match(html, /price-bar cheap/); assert.match(html, /price-bar dear/);
  assert.match(html, /Najniższa cena/); assert.match(html, /Najwyższa cena/);
  c.priceDay = 1;
  const t = c.priceChart();
  assert.doesNotMatch(t, /price-now-line/, 'jutro bez linii „Teraz”');
  assert.match(t, /data-val="1" aria-pressed="true"/);
});

test('Octopus Energy: zdarzenie bieżącego dnia + bliźniacze next_day_rates, 30 min, jednostka jak na Domu (p/kWh)', () => {
  const c0 = card([]); const d0 = c0.dayStart(0), d1 = c0.dayStart(1);
  const rates = d => slotsFrom(d, 48, 30, i => 0.2 + (i % 12) / 100).map(s => ({start:iso(s.t), end:iso(s.e), value_inc_vat:s.v, is_capped:false}));
  const c = card([
    {id:'event.octopus_energy_electricity_1_2_current_day_rates', name:'Current day rates', state:iso(d0), attrs:{rates:rates(d0), min_rate:0.2}},
    {id:'event.octopus_energy_electricity_1_2_next_day_rates', name:'Next day rates', state:iso(d0), attrs:{rates:rates(d1)}},
    {id:'sensor.octopus_energy_electricity_1_2_current_rate', name:'Rate', state:'0.25', attrs:{unit_of_measurement:'GBP/kWh'}},
  ]);
  const src = c.priceSource();
  assert.equal(src.id, 'event.octopus_energy_electricity_1_2_current_day_rates');
  assert.equal(c.priceSlots(src).length, 96);
  assert.match(c.priceChart(), /p\/kWh/);
});

test('Energi Data Service: {hour, price}; lista liczb today bez czasów rozłożona od północy w strefie HA', () => {
  const c0 = card([]); const d0 = c0.dayStart(0);
  const c = card([
    {id:'sensor.energi_data_service', name:'EDS', state:'1.1', attrs:{unit_of_measurement:'DKK/kWh', raw_today:slotsFrom(d0, 24, 60, i => 1 + i / 10).map(s => ({hour:iso(s.t), price:s.v})), raw_tomorrow:[]}},
    {id:'sensor.prices_plain', name:'Plain', state:'1', attrs:{unit_of_measurement:'EUR/kWh', today:Array.from({length:24}, (_, i) => i / 10), tomorrow:[], tomorrow_valid:false}},
  ]);
  const eds = c.priceSlots(c.row('sensor.energi_data_service'));
  assert.equal(eds.length, 24); assert.equal(eds[0].e - eds[0].t, 3600e3);
  const plain = c.priceSlots(c.row('sensor.prices_plain'));
  assert.equal(plain[0].t, d0); assert.equal(plain.length, 24);
});

test('bez cen na jutro: tylko dziś i komunikat, bez wymyślonych danych; bez encji brak wykresu', () => {
  const c0 = card([]); const d0 = c0.dayStart(0);
  const c = card([{id:'sensor.nordpool', name:'NP', state:'0.3', attrs:{unit_of_measurement:'EUR/kWh', raw_today:slotsFrom(d0, 24, 60, i => i / 100).map(s => ({start:iso(s.t), end:iso(s.e), value:s.v})), raw_tomorrow:[], tomorrow_valid:false}}]);
  const html = c.priceChart();
  assert.doesNotMatch(html, /data-act="price-day"/);
  assert.match(html, /Ceny na jutro jeszcze niedostępne/);
  assert.equal((html.match(/class="price-col"/g) || []).length, 24);
  assert.equal(card([{id:'sensor.house_power', name:'P', state:'5', attrs:{unit_of_measurement:'W', device_class:'power'}}]).priceChart(), '');
});

test('Ustawienia: wybór encji i ukrycie wykresu', () => {
  const c0 = card([]); const d0 = c0.dayStart(0);
  const raw = slotsFrom(d0, 24, 60, i => i / 100).map(s => ({start:iso(s.t), end:iso(s.e), value:s.v}));
  const ents = [{id:'sensor.a_price', name:'A', state:'1', attrs:{unit_of_measurement:'EUR/kWh', raw_today:raw}}, {id:'sensor.b_price', name:'B', state:'1', attrs:{unit_of_measurement:'EUR/kWh', raw_today:raw}}];
  const c = card(ents);
  const p = c.pickOptions('price');
  assert.deepEqual(JSON.parse(JSON.stringify(p.options.map(([v]) => v))), ['', 'sensor.a_price', 'sensor.b_price', 'off']);
  c.picking = {kind:'price', id:''}; c.closePicker = () => {};
  c.choosePicked('sensor.b_price');
  assert.equal(c.priceSource().id, 'sensor.b_price');
  c.picking = {kind:'price', id:''};
  c.choosePicked('off');
  assert.equal(c.priceChart(), '');
});

test('stała cena (taryfa bez zmian): bez kolorów i bez powtórzonych min. i maks.', () => {
  const c0 = card([]); const d0 = c0.dayStart(0);
  const c = card([{id:'sensor.flat_price', name:'F', state:'0.2885', attrs:{unit_of_measurement:'GBP/kWh', raw_today:slotsFrom(d0, 48, 30, () => 0.2885).map(s => ({start:iso(s.t), end:iso(s.e), value:s.v}))}}]);
  const html = c.priceChart();
  assert.doesNotMatch(html, /Najniższa cena/);
  assert.doesNotMatch(html, /price-bar (cheap|dear)/);
  assert.match(html, /28,85 p\/kWh/);
});

test('#183 Ostrom: prices jako słownik {czas ISO: cena}, przedziały godzinowe', () => {
  const c0 = card([]); const d0 = c0.dayStart(0);
  const prices = Object.fromEntries(slotsFrom(d0, 24, 60, i => 0.3 + i / 100).map(s => [iso(s.t), Number(s.v.toFixed(4))]));
  prices['zepsuty'] = 0.5; prices[iso(d0 + 24 * 3600e3)] = 'brak';
  const c = card([{id:'sensor.ostrom_energy_spotpreis', name:'Ostrom Spotpreis', state:'0.3572', attrs:{unit_of_measurement:'€/kWh', average_price:0.41, prices}}]);
  const slots = c.priceSlots(c.row('sensor.ostrom_energy_spotpreis'));
  assert.equal(slots.length, 24);
  assert.equal(slots[0].t, d0);
  assert.equal(slots[23].e - slots[23].t, 3600e3);
  assert.equal(slots[5].v, 0.35);
  assert.match(c.priceChart(), /class="price-col"/);
});
