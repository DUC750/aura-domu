// #468: Aarlo gives mains-powered cameras a battery sensor with a placeholder 0%; the camera says battery_tech: NotSupported
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const camera = (n, tech, extra = {}) => [
  {id:`camera.${n}`, name:n, device:n, area:'yard', state:'idle', attrs:{wired:true, charging:true, ...(tech !== undefined && {battery_tech:tech}), ...extra}},
  {id:`sensor.${n}_battery`, name:`${n} battery`, device:n, area:'yard', state:'0', attrs:{device_class:'battery', unit_of_measurement:'%'}},
  {id:`binary_sensor.${n}_motion`, name:`${n} motion`, device:n, area:'yard', state:'off', attrs:{device_class:'motion'}},
];
const setup = (entities, config = {}) => {
  const names = [...new Set(entities.map(e=>e.device))];
  const c = cardWith(makeHass({language:'en', areas:[{id:'yard', name:'Yard'}], devices:names.map(id=>({id, name:id})), entities}), config);
  c.queue = () => {};
  return c;
};
const low = c => plain(c.lowBatteries(c.getModel().rows).map(r=>r.id));
const all = c => plain(c.allBatteries(c.getModel().rows).map(r=>r.id));

test('a camera without a battery is left out of the count, the list, the notices and the Security tab', () => {
  const c = setup(camera('pantilt', 'NotSupported')), rows = c.getModel().rows;
  assert.deepEqual(all(c), []); assert.deepEqual(low(c), []);
  c.overview(rows, c.getModel().rooms);
  assert.equal(c.snapshot.chips.some(([, , act]) => act === 'battery-list'), false);
  c.setPrefs(p=>{ p.ui.notices = {...p.ui.notices, battery:true}; });
  assert.equal(c.noticeList(rows).some(n => /batter/i.test(n.title)), false);
  assert.deepEqual(plain(c.securityBatteries(c.securityConfig())), []);
  assert.equal(c.deviceBatteryRow('camera.pantilt'), null);
  assert.equal(c.hasBatteryDevice('binary_sensor.pantilt_motion'), false);
});

test('a rechargeable camera at 0% still warns, also when it is plugged in, and so does one that says nothing', () => {
  const c = setup([...camera('pro', 'Rechargeable'), ...camera('other', undefined), ...camera('pantilt', 'Not Supported')]);
  assert.deepEqual(low(c).sort(), ['sensor.other_battery', 'sensor.pro_battery']);
  assert.deepEqual(all(c).sort(), ['sensor.other_battery', 'sensor.pro_battery']);
  assert.equal(c.deviceBatteryRow('camera.pro').id, 'sensor.pro_battery');
});

test('the information may come later, after the camera connects', () => {
  const c = setup(camera('pantilt', undefined)), h = c._hass, cam = h.states['camera.pantilt'];
  assert.deepEqual(low(c), ['sensor.pantilt_battery']);
  c.hass = {...h, states:{...h.states, 'camera.pantilt':{...cam, attributes:{...cam.attributes, battery_tech:'NotSupported'}}}};
  assert.deepEqual(low(c), []);
});

test('a battery listed by hand in YAML stays', () => {
  const c = setup(camera('pantilt', 'NotSupported'), {security_page:{batteries:[{entity:'sensor.pantilt_battery'}]}});
  assert.deepEqual(low(c), ['sensor.pantilt_battery']);
});
