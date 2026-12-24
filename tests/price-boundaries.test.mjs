import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

for (const [zone,now,begin,end] of [
 ['UTC','2026-03-29T12:00','2026-03-29T00:00','2026-03-30T00:00'],
 ['Europe/Berlin','2026-03-29T12:00','2026-03-28T23:00','2026-03-29T22:00'],
 ['Europe/Berlin','2026-03-29T21:30','2026-03-28T23:00','2026-03-29T22:00'],
 ['Europe/Berlin','2026-03-28T22:30','2026-03-27T23:00','2026-03-28T23:00'],
 ['Europe/Berlin','2026-10-24T22:30','2026-10-24T22:00','2026-10-25T23:00'],
 ['Europe/Berlin','2026-10-25T12:00','2026-10-24T22:00','2026-10-25T23:00'],
 ['America/New_York','2026-03-08T12:00','2026-03-08T05:00','2026-03-09T04:00'],
 ['America/New_York','2026-11-01T04:30','2026-11-01T04:00','2026-11-02T05:00'],
 ['Asia/Kolkata','2026-03-29T12:00','2026-03-28T18:30','2026-03-29T18:30'],
 ['Asia/Kathmandu','2026-03-29T12:00','2026-03-28T18:15','2026-03-29T18:15']]) test(zone+' '+now,ctx=>{
  ctx.mock.method(Date,'now',()=>Date.parse(now+'Z'));
  const {AuraDomu}=loadCard(), c=new AuraDomu();
  c._hass={config:{time_zone:zone}};
  const t=Date.parse(begin+'Z'),e=Date.parse(end+'Z'),a=c.dayStart(),b=c.dayStart(1);
  const hours=c.priceHours([{t:t-86400000,e:e+86400000,v:1}],0);
  assert.equal(a,t);
  assert.equal(b,e);
  assert.equal(hours.length,(e-t)/3600000);
  assert.equal(hours.at(-1).e,c.priceHours([{t,e:e+86400000,v:1}],1)[0].t);
  const iso=n=>new Date(n).toISOString();
  const prices=[{start:iso(t-3600000),end:iso(t),value:-50},
    {start:iso(t),end:iso(t+3600000),value:2},
    {start:iso(t+3600000),end:iso(e),value:4},
    {start:iso(e),end:iso(e+3600000),value:100}];
  c.priceFormat=()=>v=>v;
  const stats=c.priceDayStats({attrs:{prices}});
  assert.equal(stats.min,2);
  assert.equal(stats.max,4);
  assert.equal(stats.avg,4-2/hours.length);
});

for (const [date, duration, expected] of [
  ['2026-10-04', 23.5, 576 / 47],
  ['2026-04-05', 24.5, 625 / 49],
]) test('Lord Howe: weight the last half hour on ' + date, ctx => {
  ctx.mock.method(Date, 'now', () => Date.parse(date + 'T09:00Z'));
  const {AuraDomu} = loadCard(), c = new AuraDomu();
  c._hass = {config: {time_zone: 'Australia/Lord_Howe'}};
  const hour = 3600000, start = c.dayStart(), end = c.dayStart(1);
  assert.equal((end - start) / hour, duration);
  // Prices 1..n. The last price applies for only one of the day's 47 or 49 half hours.
  const prices = Array.from({length: Math.ceil(duration)}, (_, i) => ({
    start: new Date(start + i * hour).toISOString(),
    end: new Date(Math.min(end, start + (i + 1) * hour)).toISOString(),
    value: i + 1,
  }));
  c.priceFormat = () => v => v;
  const stats = c.priceDayStats({attrs: {prices}});
  assert.equal(stats.min, 1);
  assert.equal(stats.max, prices.length);
  assert.equal(stats.avg, expected);
  // Missing hours must not dilute the average of the remaining prices.
  const sparse = c.priceDayStats({attrs: {prices: [prices[0], prices.at(-1)]}});
  assert.equal(sparse.avg, (2 + prices.length) / 3);
});
