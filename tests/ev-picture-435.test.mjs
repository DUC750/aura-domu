// #435: an own picture on the car card, chosen in Settings
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const soc = (id, name) => ({id:`sensor.${id}_soc`, name:`${name} battery`, state:'64', attrs:{device_class:'battery', unit_of_measurement:'%'}});
const KEY = 'ev_charge:sensor.car_soc', PIC = '/local/ex30.png';
const setup = (ev = [{name:'Car', soc:'sensor.car_soc', card:true}, {name:'Van', soc:'sensor.van_soc', card:true}]) => {
  const c = cardWith(makeHass({language:'en', entities:[soc('car', 'Car'), soc('van', 'Van')]}), {language:'en', energy_page:{ev}});
  c.queue = () => {};
  const set = (key, val) => { c.setEvImage(key, val); c.invalidate(); };
  return {c, set};
};
const hrefs = c => [...c.evCards().matchAll(/<image class="([^"]+)" href="([^"]{1,40})/g)].map(m => [m[1], m[2]]);

test('each car has its own picture; Default brings the drawing back', () => {
  const {c, set} = setup();
  assert.ok(hrefs(c).every(([cls, href]) => cls === 'ev-car' && href.startsWith('data:image/webp')));
  set(KEY, PIC);
  assert.deepEqual(hrefs(c)[0], ['ev-car own', PIC]);
  assert.equal(hrefs(c)[1][0], 'ev-car', 'the other car stays as it was');
  assert.match(c.evPictureSettings(), /data-act="ev-pic-reset" data-id="ev_charge:sensor\.car_soc"/);
  set(KEY, '');
  assert.equal(hrefs(c)[0][0], 'ev-car');
  assert.equal(c.prefs().energy[KEY], undefined);
});

test('Settings win over YAML; the charging sensors of the car stay', () => {
  const {c, set} = setup([{name:'Car', soc:'sensor.car_soc', card:true, image:'/local/yaml.png'}]);
  assert.equal(hrefs(c)[0][1], '/local/yaml.png');
  c.setPrefs(p => { p.energy[KEY] = {charge_period:'monthly'}; }); c.invalidate();
  set(KEY, PIC);
  assert.equal(hrefs(c)[0][1], PIC);
  set(KEY, '');
  assert.equal(hrefs(c)[0][1], '/local/yaml.png');
  assert.equal(c.prefs().energy[KEY].charge_period, 'monthly');
});

test('a car shown as a small tile gets the full card once a picture is chosen', () => {
  const {c, set} = setup([{name:'Car', soc:'sensor.car_soc'}]);
  const before = c.evCards();
  set(KEY, PIC);
  assert.equal(hrefs(c)[0][1], PIC);
  set(KEY, '');
  assert.equal(c.evCards(), before);
});

test('only pictures from the www folder are kept, also after loading a backup', () => {
  const {c, set} = setup(), {run} = loadCard();
  for (const bad of ['javascript:alert(1)', 'https://example.com/a.png', '/local/../secret.png', '/local/a.txt', '/local/"onload=x.png']) {
    set(KEY, bad);
    assert.equal(c.prefs().energy[KEY], undefined, bad);
    assert.equal(run(`normPrefs({energy:{'${KEY}':{image:${JSON.stringify(bad)}}}}).energy['${KEY}']`), undefined, bad);
  }
  assert.equal(run(`normPrefs({energy:{'${KEY}':{image:'${PIC}'}}}).energy['${KEY}'].image`), PIC);
  c.setEvImage('ev_charge:sensor.unknown', PIC);
  assert.equal(c.prefs().energy['ev_charge:sensor.unknown'], undefined);
});

test('no Settings block without a car or with ev: false', () => {
  assert.equal(setup(false).c.evPictureSettings(), '');
  assert.equal(setup([{name:'Charger', power:'sensor.car_soc'}]).c.evPictureSettings(), '');
});

test('an own picture has no wheel rims of the drawing and stays visible in the dark theme', () => {
  const {c, set} = setup();
  assert.match(c.evCards().split('ev-scene')[1], /class="rim"/);
  set(KEY, PIC);
  assert.doesNotMatch(c.evCards().split('ev-scene')[1], /class="rim"/);
  assert.match(fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8'), /\[data-theme=dark\] \.ev-scene \.ev-car\.own\{mix-blend-mode:normal\}/);
});

test('a YAML picture may be a local path or a full address, not //host', () => {
  const picture = image => hrefs(setup([{name:'Car', soc:'sensor.car_soc', card:true, image}]).c)[0];
  assert.deepEqual(picture(PIC), ['ev-car own', PIC]);
  assert.deepEqual(picture('https://example.com/x.png'), ['ev-car own', 'https://example.com/x.png']);
  for (const image of ['//example.com/x.png', 'javascript:alert(1)', 5]) assert.equal(picture(image)[0], 'ev-car');
});
