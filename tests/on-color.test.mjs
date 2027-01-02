// Settings → This screen: optional green for sockets and switches that are on
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = storage => {
  const c = cardWith(makeHass({areas:[{id:'salon', name:'Salon'}], entities:[
    {id:'switch.pump', name:'Pump', state:'on', area:'salon'},
    {id:'switch.lamp', name:'Ceiling lamp', state:'on', area:'salon'},
    {id:'light.sofa', name:'Sofa', state:'on', area:'salon'},
  ]}), {}, {storage});
  c.queue = c.toast = c.wake = c.applyKiosk = c.applyPageHeroSize = c.observeTop = () => {};
  c.root = {dataset:{}, style:{setProperty(){},removeProperty(){}}, removeAttribute(name){ delete this.dataset[name.slice(5).replace(/-(.)/g,(_,x)=>x.toUpperCase())]; }};
  return c;
};

test('only sockets and switches are marked, a switch used as a light is not', () => {
  const c = setup(new Map()), tile = id => c.entityTile(c.row(id));
  assert.match(tile('switch.pump'), /data-on="true" data-switch/);
  assert.doesNotMatch(tile('light.sofa'), /data-switch/);
  assert.equal(c.isLight(c.row('switch.lamp')), true);
  assert.doesNotMatch(tile('switch.lamp'), /data-switch/);
});

test('Aura is the default; green is kept on this screen and goes away with the reset', () => {
  const storage = new Map(), c = setup(storage);
  c.applyScreen();
  assert.equal(c.root.dataset.onColor, undefined);
  const choose = mode => { c.click({target:{closest:sel=>sel === 'button' ? {dataset:{act:'on-color',mode}} : null}}); c.applyScreen(); };
  choose('green');
  assert.equal(storage.get('aura-domu:on-color'), 'green');
  assert.equal(c.root.dataset.onColor, 'green');
  choose('aura');
  assert.equal(c.root.dataset.onColor, undefined);
  storage.set('aura-domu:on-color','pink');
  assert.equal(c.onColor(), 'aura');
  c.resetScreen();
  assert.equal(storage.has('aura-domu:on-color'), false);
});
