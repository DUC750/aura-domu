// the first start on a phone: the menu is at the bottom; everybody who already uses Aura keeps theirs
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

const start = ({phone = true, width = 390, height = 844, saved = {}, config = {}} = {}) => {
  const env = loadCard();
  env.run(`globalThis.screen = {width:${width},height:${height}}; globalThis.matchMedia = q => ({matches:${phone} && q.includes('coarse'),addEventListener(){},removeEventListener(){}})`);
  for (const [k,v] of Object.entries(saved)) env.storage.set(`aura-domu:${k}`,v);
  const make = () => { const c = new env.AuraDomu(); c.config = config; return c; };
  return {...env,make,c:make()};
};

test('a new phone starts with the bottom menu, also turned sideways', () => {
  assert.equal(start().c.navMode(),'bottom');
  assert.equal(start({width:844,height:390}).c.navMode(),'bottom');
});

test('tablets and computers start with the top menu', () => {
  assert.equal(start({width:820,height:1180}).c.navMode(),'top');
  assert.equal(start({phone:false,width:1920,height:1080}).c.navMode(),'top');
  assert.equal(start({phone:false}).c.navMode(),'top','a narrow window with a mouse');
});

test('a phone that already used Aura keeps the top menu, now and later', () => {
  const {c,make,storage} = start({saved:{'theme-resolved':'light'}});
  assert.equal(c.navMode(),'top');
  assert.equal(make().navMode(),'top');
  assert.equal(storage.has('aura-domu:nav'),false);
});

test('the first answer stays after Aura stored other things; own choice and YAML go first', () => {
  const {make,storage} = start();
  storage.set('aura-domu:theme-resolved','dark');
  assert.equal(make().navMode(),'bottom');
  storage.set('aura-domu:nav','top');
  assert.equal(make().navMode(),'top');
  assert.equal(start({config:{nav:'top'}}).c.navMode(),'top');
  assert.equal(start({config:{nav:'side'}}).c.navMode(),'side');
});

test('without storage the menu stays at the top', () => {
  const env = loadCard();
  env.run("localStorage.getItem = () => { throw Error('blocked'); }");
  assert.equal(new env.AuraDomu().navMode(),'top');
});
