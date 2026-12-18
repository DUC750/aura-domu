// #236: InPost Air found without configuration, European air quality index (EAQI) understood,
// plain entity IDs in `air_quality.entities` keep working
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const P = 'sensor.parcel_locker_mys05bapp_';
const locker = ({pl = 'GOOD', eu = 'VERY_POOR', prefix = P, device = 'locker1', pm25 = '15.13'} = {}) => [
  {id:`${prefix}pm_2_5`, name:'Parcel locker PM2.5', state:pm25, attrs:{unit_of_measurement:'µg/m³', device_class:'pm25', state_class:'measurement'}, platform:'inpost_air', device},
  {id:`${prefix}pm_10`, name:'Parcel locker PM10', state:'19.83', attrs:{unit_of_measurement:'µg/m³', device_class:'pm10'}, platform:'inpost_air', device},
  {id:`${prefix}pm_1`, name:'Parcel locker PM1', state:'3.05', attrs:{unit_of_measurement:'µg/m³', device_class:'pm1'}, platform:'inpost_air', device},
  {id:`${prefix}polish_air_quality_index`, name:'Parcel locker Polish air quality index', state:pl, attrs:{icon:'mdi:air-filter'}, platform:'inpost_air', device},
  {id:`${prefix}european_air_quality_index`, name:'Parcel locker European air quality index', state:eu, attrs:{icon:'mdi:air-filter'}, platform:'inpost_air', device},
];
const card = (entities, config = {}) => cardWith(makeHass({entities}), config);
const keys = a => a.rows.map(r => r.key);
const index = a => a.rows.find(r => r.key === 'aqi')?.row.id;

test('#236: InPost Air is detected without configuration and named as the source', () => {
  const c = card(locker());
  const a = c.airSummary();
  assert.ok(a, 'air quality block expected');
  assert.deepEqual([...keys(a)], ['aqi', 'pm25', 'pm10', 'pm1']);
  assert.match(c.airCard(a,false), /InPost Air/);
});

test('#236: two parcel lockers are two stations, rows come from one of them only', () => {
  const c = card([...locker(), ...locker({prefix:'sensor.parcel_locker_kat01_', device:'locker2', pm25:'unavailable'})]);
  const a = c.airSummary();
  assert.ok(a.rows.every(r => r.row.id.startsWith(P)));
});

test('#236: European index words map to their own scale, Polish ones stay as they were', () => {
  const level = (id, state, attrs = {}) => {
    const c = card([{id, name:'Index', state, attrs, platform:'inpost_air', device:'d'}]);
    return c.airLevel({key:'aqi', row:c.row(id), platform:'inpost_air'});
  };
  const eu = `${P}european_air_quality_index`, pl = `${P}polish_air_quality_index`;
  assert.equal(level(eu, 'GOOD'), 0);
  assert.equal(level(eu, 'FAIR'), 1);
  assert.equal(level(eu, 'MODERATE'), 2);
  assert.equal(level(eu, 'POOR'), 3);
  assert.equal(level(eu, 'VERY_POOR'), 4);
  assert.equal(level(eu, 'extremely poor'), 5);
  assert.equal(level(pl, 'VERY_GOOD'), 0);
  assert.equal(level(pl, 'GOOD'), 1);
  assert.equal(level(pl, 'Very bad'), 5);
  // European words recognised by the entity's options, without "european" in the ID
  assert.equal(level('sensor.station_aqi', 'good', {options:['good', 'fair', 'moderate', 'poor', 'very_poor', 'extremely_poor']}), 0);
});

test('#236: only the European index listed, the level follows it instead of the dust readings', () => {
  const c = card(locker(), {air_quality:{entities:[`${P}pm_2_5`, `${P}european_air_quality_index`]}});
  const a = c.airSummary();
  assert.equal(index(a), `${P}european_air_quality_index`);
  assert.equal(a.level, 4);
});

test('#236: with two indexes, the one the card understands wins', () => {
  const a = card(locker({pl:'NO_INDEX', eu:'POOR'})).airSummary();
  assert.equal(index(a), `${P}european_air_quality_index`);
  assert.equal(a.level, 3);
  const b = card(locker({pl:'BAD', eu:'NO_INDEX'})).airSummary();
  assert.equal(index(b), `${P}polish_air_quality_index`);
  assert.equal(b.level, 4);
});

test('#236: plain entity IDs in air_quality.entities work like {entity, type}', () => {
  const ids = [`${P}pm_2_5`, `${P}pm_10`, `${P}pm_1`, `${P}polish_air_quality_index`];
  for (const cfg of [{entities:ids}, ids, {entities:[{entity:`${P}pm_2_5`, type:'pm25'}, {entity:`${P}pm_10`, type:'pm10'}, {entity:`${P}pm_1`, type:'pm1'}, {entity:`${P}polish_air_quality_index`, type:'aqi'}]}]) {
    const a = card(locker(), {air_quality:cfg}).airSummary();
    assert.deepEqual([...keys(a)], ['aqi', 'pm25', 'pm10', 'pm1']);
    assert.equal(a.level, 1);
  }
});
