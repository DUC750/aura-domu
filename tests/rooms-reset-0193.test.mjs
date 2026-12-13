// 0.19.3: świeżo dodany (pusty) obszar HA na liście pokoi w oknie urządzenia; „Zeruj naliczanie” nie zwija ustawień kosztów
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hass = () => makeHass({language:'en', areas:[{id:'living', name:'Living room'}, {id:'van', name:'Van'}],
  entities:[{id:'light.lamp', name:'Lamp', state:'on', area:'living'}, {id:'sensor.van_water', name:'Van water', state:'40', attrs:{unit_of_measurement:'%'}, area:'living'}]});

test('an empty HA area is offered in the room picker and shows once a device is moved there', () => {
  const c = cardWith(hass(), {});
  c.queue = () => {}; c.toast = () => {};
  assert.ok(!c.getModel().roomsCfg.some(r=>r.id === 'van'), 'empty area is not shown as a room');
  const p = c.pickOptions('room','sensor.van_water');
  assert.ok(p.options.some(([v])=>v === 'van'), 'empty area is in the picker');
  c.picking = {kind:'room', id:'sensor.van_water'}; c.closePicker = () => {};
  c.choosePicked('van');
  c.model = null;
  const van = c.getModel().roomsCfg.find(r=>r.id === 'van');
  assert.ok(van, 'the room appears');
  assert.ok(JSON.stringify(van).includes('sensor.van_water'));
  assert.equal(c.pickOptions('room','sensor.van_water').value, 'van');
});

test('own YAML rooms keep the picker to the configured rooms', () => {
  const c = cardWith(hass(), {rooms:[{id:'living', name:'Living room', lights:['light.lamp']}]});
  assert.ok(!c.pickOptions('room','sensor.van_water').options.some(([v])=>v === 'van'));
});

test('energy cost settings stay open after re-render (reset needs a second tap)', () => {
  const {readFileSync} = process.getBuiltinModule('node:fs');
  const code = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(code, /const costOpen = Boolean\(this\.\$\('#energy-cost-settings details'\)\?\.open\)/);
  assert.match(code, /<details class="tile wide-tile"\$\{costOpen \? ' open' : ''\}>/);
});

test('room pictograms for office, kids, balcony, boiler room, attic and gym', async () => {
  const {loadCard} = await import('./harness.mjs');
  const {run} = loadCard();
  const pick = name => run(`roomTileArt(${JSON.stringify(name)},'rooms')`);
  assert.deepEqual(['Biuro','Gabinet','Office','Pokój dziecka','Kids room','Balkon','Taras','Kotłownia','Strych','Poddasze','Siłownia','Gym'].map(pick),
    ['office','office','office','kids','kids','balcony','balcony','boiler','attic','attic','gym','gym']);
  assert.equal(pick('Salon'), 'rooms');
  for (const k of ['office','kids','balcony','boiler','attic','gym','entry']) assert.equal(run(`Array.isArray(roomArt.${k})`), true);
});
