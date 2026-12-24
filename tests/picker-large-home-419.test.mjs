// #419: in a home with thousands of entities the tile and chip pickers must still list the last names in the alphabet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const c = new (loadCard().AuraDomu)();
c._hass = makeHass({areas:[{id:'office', name:'Office'}], entities:[
  {id:'switch.unraid_server', name:'Unraid Server', area:'office', platform:'template', state:'off'},
  ...Array.from({length:3000}, (_, i) => ({id:`sensor.device_${i}`, name:`Device ${i}`, area:'office', state:'1'})),
]});
c.config = {}; c.applyLang();

for (const [kind, id] of [['tab_add', 'own1'], ['tab_add', 'home'], ['chip', 'sensor.device_1']]) {
  test(`${kind} on ${id}: the switch is on the list`, () => {
    const options = c.pickOptions(kind, id).options;
    assert.ok(options.some(([value]) => value === 'switch.unraid_server'));
    assert.ok(options.length >= 3000);
  });
}

test('no picker cuts its list at 1500 entities', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /slice\(0,\s*1500\)/);
});
