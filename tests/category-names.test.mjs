import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const settings = (language, tabNames) => {
  const hass = makeHass({
    language,
    areas:[{id:'salon', name:'Salon'}],
    entities:[
      {id:'light.salon', name:'Lampa', area:'salon', state:'off'},
      {id:'climate.salon', name:'Termostat', area:'salon', state:'heat', attrs:{current_temperature:21, temperature:22}},
      {id:'sensor.boiler', name:'Kocioł', state:'heating'},
    ],
  });
  const c = cardWith(hass, {rooms:[{id:'salon', name:'Salon', lights:['light.salon']}], heating_page:{source:'climate.salon', status:'sensor.boiler'}});
  c.queue = () => {};
  if (tabNames) { const base = c.uiPrefs.bind(c); c.uiPrefs = () => ({...base(), tab_names:tabNames}); }
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  const m = c.getModel();
  c.renderSettings(m.rooms, m.rows);
  return html['#settings-body'];
};
const heads = out => Object.fromEntries([...out.matchAll(/<h2 class="settings-sec-head" id="set-sec-([^"]+)">(?:<svg[\s\S]*?<\/svg>|<[^>]*>)*([^<]*)<\/h2>/g)].map(([, k, t]) => [k, t.trim()]));

test('Settings: section names unchanged without own tab names', () => {
  const out = settings('en');
  assert.equal(heads(out).heating, 'Heating');
  assert.equal(heads(out).energy, 'Energy');
  assert.match(out, /id="set-sec-heating">[\s\S]*?Heating<\/h2>/);
});

test('Settings: renamed Heating / Energy tab renames its Settings section', () => {
  const out = settings('en', {heating:'HVAC', energy:'Power <b>'});
  assert.equal(heads(out).heating, 'HVAC');
  assert.match(out, /id="set-sec-heating">[\s\S]*?HVAC<\/h2>/);
  assert.match(out, /id="set-sec-energy">[\s\S]*?Power &lt;b&gt;<\/h2>/, 'escaped');
  assert.equal(heads(out).home, 'Home', 'other sections keep their names');
  assert.equal(heads(out).appearance, 'Menu and appearance');
});

test('Settings: an own name of an unrelated tab does not touch the sections', () => {
  const out = settings('en', {climate:'Comfy', rooms:'Zimmer'});
  assert.equal(heads(out).heating, 'Heating');
  assert.equal(heads(out).home, 'Home');
});

const ac = (id, state, extra = {}) => ({id, name:id, state, attrs:{hvac_modes:['off','heat','cool','dry','fan_only'], current_temperature:21, temperature:22, ...extra}});
const titleFor = entities => {
  const c = cardWith(makeHass({language:'en', entities}), {});
  return c.climateTitle(entities.map(e => ({entity:e.id})));
};

test('Climate heading: air conditioners all heating -> "Ogrzewanie", otherwise unchanged', () => {
  assert.equal(titleFor([ac('climate.a', 'cool')]), 'Klimatyzacja');
  assert.equal(titleFor([ac('climate.a', 'off')]), 'Klimatyzacja');
  assert.equal(titleFor([ac('climate.a', 'heat')]), 'Ogrzewanie');
  assert.equal(titleFor([ac('climate.a', 'heat'), ac('climate.b', 'off')]), 'Ogrzewanie', 'units that are off do not count');
  assert.equal(titleFor([ac('climate.a', 'heat'), ac('climate.b', 'cool')]), 'Klimatyzacja');
  assert.equal(titleFor([ac('climate.a', 'heat_cool')]), 'Klimatyzacja');
  assert.equal(titleFor([ac('climate.a', 'unavailable')]), 'Klimatyzacja');
  const trv = {id:'climate.t', name:'t', state:'heat', attrs:{hvac_modes:['off','heat'], current_temperature:20, temperature:21}};
  assert.equal(titleFor([trv]), 'Ogrzewanie');
  assert.equal(titleFor([trv, ac('climate.a', 'cool')]), 'Ogrzewanie i klimatyzacja', 'mixed rooms unchanged');
});
