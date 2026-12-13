import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup(hidden = []) {
  const {AuraDomu, storage, location, run} = loadCard();
  run("window.history = {pushState(_, title, url) { location.hash = url.startsWith('#') ? url : ''; }}");
  storage.set('aura-domu:tabs', JSON.stringify(Object.fromEntries(hidden.map(key=>[key,true]))));
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({
    areas:[{id:'den', name:'Den'}, {id:'hall', name:'Hall'}],
    entities:[{id:'light.den', area:'den', state:'on'}, {id:'light.hall', area:'hall', state:'off'}],
  });
  c.applyLang();
  const node = {
    dataset:{}, style:{setProperty(){}, removeProperty(){}}, parentElement:{},
    setAttribute(){}, removeAttribute(){}, toggleAttribute(){},
    classList:{toggle(){}, remove(){}, add(){}},
    querySelector:()=>node, querySelectorAll:()=>[], insertBefore(){},
  };
  c.root = c.shadowRoot = node;
  c.queue = c.tick = c.renderRing = c.renderStage = c.revealTab = c.fitHome = c.fitArt = c.playSectionEnter = c.scrollToCard = () => {};
  const html = {};
  c.setHTML = (key, value) => { html[key] = value; };
  c.render();
  return {c, html, location};
}

for (const hidden of [false,true]) {
  test('#180: Home tiles open rooms with the Rooms tab ' + (hidden ? 'hidden' : 'visible'), () => {
    const {c, html, location} = setup(hidden ? ['rooms'] : []);
    assert.match(html['#home-rooms-sec'], /data-room="den"/);
    c.click({target:{closest:sel=>sel === 'button' ? {dataset:{room:'den'}} : null}});
    assert.equal(c.ui.page, 'room');
    assert.equal(c.ui.area, 'den');
    assert.equal(location.hash, '#pokoje/den');
    assert.match(html['#room-body'], /light\.den/);
    c.navigate('room','hall');
    assert.match(html['#room-body'], /light\.hall/);
    c.navigate('home');
    assert.equal(c.ui.page, 'home');
    assert.equal(c.tabVisible('rooms'), !hidden);
  });
}

test('#180: direct room links and history still work without exposing hidden tabs', () => {
  const {c, location} = setup(['rooms','climate']);
  location.hash = '#pokoje/den';
  c.onPop();
  assert.equal(c.ui.page, 'room');
  assert.equal(c.ui.area, 'den');
  location.hash = '';
  c.onPop();
  assert.equal(c.ui.page, 'home');
  for (const page of ['rooms','climate']) {
    c.navigate(page);
    assert.equal(c.ui.page, 'home');
  }
});

test('#180: a missing room falls back to the overview or Home', () => {
  for (const hidden of [false,true]) {
    const {c} = setup(hidden ? ['rooms'] : []);
    c.navigate('room','missing');
    assert.equal(c.ui.page, hidden ? 'home' : 'rooms');
    assert.equal(c.ui.area, '');
  }
});
