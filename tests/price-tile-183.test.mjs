// #183 pkt 2: kafelek „Cena prądu” pokazuje najniższą i najwyższą cenę dnia (z godziną), średnią i etykietę „Teraz”
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tz = 'Europe/Warsaw';
const iso = t => new Date(t).toISOString();
const energyHtml = (entities, energy_page) => {
  const hass = makeHass({entities}); hass.config.time_zone = tz;
  const c = cardWith(hass, {energy_page});
  const set = new Map();
  c.setHTML = (k, v) => set.set(k, v); c.$ = () => ({});
  c.renderEnergy(c.getModel().rows);
  return {c, html:[...set.values()].join('')};
};
const priceTile = html => html.match(/<article class="tile"><span class="label">[^]*?Cena prądu[^]*?<\/article>/)?.[0] || '';

test('#183: ceny godzinowe (Ostrom, słownik) dają najniższą, najwyższą z godziną i średnią + „Teraz”', () => {
  const c0 = cardWith(Object.assign(makeHass({entities:[]}), {}), {}); c0._hass.config.time_zone = tz;
  const d0 = c0.dayStart(0);
  const prices = Object.fromEntries(Array.from({length:24}, (_, i) => [iso(d0 + i * 3600e3), i === 3 ? 0.1 : i === 18 ? 0.5 : 0.3]));
  const {c, html} = energyHtml([{id:'sensor.ostrom_energy_spotpreis', name:'Spotpreis', state:'0.3', attrs:{unit_of_measurement:'EUR/kWh', prices}}], {el_rate:'sensor.ostrom_energy_spotpreis'});
  const tile = priceTile(html);
  assert.match(tile, /price-tile-now">Teraz</);
  assert.match(tile, new RegExp(`Najniższa cena</span><b>0,1 EUR/kWh · ${c.time(d0 + 3 * 3600e3)}</b>`));
  assert.match(tile, new RegExp(`Najwyższa cena</span><b>0,5 EUR/kWh · ${c.time(d0 + 18 * 3600e3)}</b>`));
  // średnia: (0,1 + 0,5 + 22 × 0,3) / 24 = 0,3
  assert.match(tile, /Średnia cena<\/span><b>0,3 EUR\/kWh<\/b>/);
});

test('#183: bez listy cen kafelek bierze min_price / max_price / average_price z atrybutów', () => {
  const low = '2026-12-13T16:00:00+01:00', high = '2026-12-14T07:00:00+01:00';
  const {c, html} = energyHtml([{id:'sensor.spot', name:'Spot', state:'0.3572', attrs:{unit_of_measurement:'EUR/kWh', min_price:0.3572, max_price:0.4778, average_price:0.4071, lowest_price_time:low, highest_price_time:high}}], {el_rate:'sensor.spot'});
  const tile = priceTile(html);
  assert.match(tile, new RegExp(`Najniższa cena</span><b>[^<]*0,3572[^<]* · ${c.when(Date.parse(low))}</b>`));
  assert.match(tile, new RegExp(`Najwyższa cena</span><b>[^<]*0,4778[^<]* · ${c.when(Date.parse(high))}</b>`));
  assert.match(tile, /Średnia cena<\/span><b>[^<]*0,407/);
  assert.match(tile, /price-tile-now/);
});

test('#183: stała cena bez danych dnia — kafelek jak dotąd, bez „Teraz” i bez nowych wierszy', () => {
  const {html} = energyHtml([{id:'sensor.rate', name:'Rate', state:'0.25', attrs:{unit_of_measurement:'EUR/kWh'}}], {el_rate:'sensor.rate'});
  const tile = priceTile(html);
  assert.match(tile, /Cena prądu/);
  assert.doesNotMatch(tile, /price-tile-now|Najniższa cena|Średnia cena/);
});
