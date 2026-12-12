import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('removing the weather entity releases late handles and ignores queued forecasts', async () => {
  const id = 'weather.home';
  const h = makeHass({entities:[{id,state:'sunny',attrs:{supported_features:1}}]});
  let send, resolve, closed = 0;
  h.connection = {subscribeMessage(cb) {
    send = cb;
    return new Promise(done=>{ resolve=done; });
  }};
  const c = cardWith(h);
  c.subscribeForecast(c.row(id));
  c.hass = {...h,states:{}};
  resolve(()=>closed++);
  await new Promise(done=>setImmediate(done));
  assert.equal(closed,1);
  send({forecast:[{datetime:'2026-12-12T12:00:00Z',temperature:8}]});
  assert.ok(!c.forecast?.daily?.length);
  c.hass = h;
  c.subscribeForecast(c.row(id));
  send({forecast:[{datetime:'2026-12-12T12:00:00Z',temperature:10}]});
  assert.equal(c.forecast.daily[0].temperature,10);
  resolve(()=>closed++);
  c.unsubscribeForecast();
  await new Promise(done=>setImmediate(done));
  assert.equal(closed,2);
});

test('a failed daily forecast does not leave the hourly subscription on the old connection', async () => {
  const id = 'weather.home';
  const h = makeHass({entities:[{id,state:'cloudy',attrs:{supported_features:3}}]});
  let closed = 0;
  h.connection = {subscribeMessage:(_,msg)=>msg.forecast_type === 'daily'
    ? Promise.reject(Error('offline')) : Promise.resolve(()=>closed++)};
  const c = cardWith(h);
  c.subscribeForecast(c.row(id));
  await new Promise(done=>setImmediate(done));
  c.loadEnergyPrefs = () => {};
  c.hass = {...h,connection:null};
  await new Promise(done=>setImmediate(done));
  assert.equal(closed,1);
  assert.equal(c.fcUnsubs.length,0);
});
