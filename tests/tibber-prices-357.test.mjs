import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#357: tibber_prices outlook_hours zasila wykres i statystyki, a el_level/el_trend/el_outlook pokazują się na kafelku Cena prądu', t => {
  const now = new Date('2026-03-29T01:30:00Z');
  t.mock.method(Date,'now',()=>now.getTime());
  const h0 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  const outlook_hours = [0, 1, 2, 3].map(i => {
    const start = new Date(h0.getTime() + i * 3600e3).toISOString();
    const end = new Date(h0.getTime() + (i + 1) * 3600e3).toISOString();
    return {start, end, price_mean: 20 + i * 5, level: i === 0 ? 'cheap' : 'normal'};
  });

  const hass = makeHass({
    language: 'en',
    entities: [
      {
        id: 'sensor.home_current_electricity_price',
        name: 'Current electricity price',
        state: '25.4',
        attrs: {unit_of_measurement: 'ct/kWh', outlook_hours},
      },
      {
        id: 'sensor.home_next_electricity_price',
        name: 'Next electricity price',
        state: '22.0',
        attrs: {unit_of_measurement: 'ct/kWh'},
      },
      {
        id: 'sensor.home_current_price_level',
        name: 'Current price level',
        state: 'cheap',
        attrs: {},
      },
      {
        id: 'sensor.home_current_price_trend',
        name: 'Current price trend',
        state: 'falling',
        attrs: {},
      },
      {
        id: 'sensor.home_price_outlook_3h',
        name: 'Price outlook 3h',
        state: 'strongly_rising',
        attrs: {next_3h_avg: 31.2},
      },
    ],
  });

  hass.config = {...hass.config, time_zone:'UTC'};
  const c = cardWith(hass, {
    energy_page: {
      el_price: 'sensor.home_current_electricity_price',
      el_next: 'sensor.home_next_electricity_price',
      el_level: 'sensor.home_current_price_level',
      el_trend: 'sensor.home_current_price_trend',
      el_outlook: 'sensor.home_price_outlook_3h',
    },
  });

  const slots = c.priceSlots(c.row('sensor.home_current_electricity_price'));
  assert.equal(slots.length, 4);
  assert.equal(slots[0].v, 20);
  assert.equal(slots[3].v, 35);

  const stats = c.priceDayStats(c.row('sensor.home_current_electricity_price'));
  assert.ok(stats);
  assert.match(stats.min, /20/);
  assert.match(stats.max, /35/);

  let energyHtml = '';
  c.$ = () => ({hidden:false});
  c.setHTML = (sel, html) => { if (sel === '#energy-body') energyHtml = html; };
  c.renderEnergy(c.getModel().rows);

  assert.match(energyHtml, /class="price-level cheap">Cheap<\/span>/);
  assert.match(energyHtml, /<span>Trend<\/span><b>↘ Falling<\/b>/);
  assert.match(energyHtml, /<span>Next hours<\/span><b>31\.2 ct\/kWh · ↗ Rising fast<\/b>/);
});
