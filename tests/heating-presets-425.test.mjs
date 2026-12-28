// #425: heating tiles must build their mode buttons from the entity's current attributes,
// even after a climate entity loses its preset modes or its capability flags.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const trv = (id, attrs = {}) => ({id, name:id, state:'heat', attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const card = (semineuAttrs) => cardWith(makeHass({entities:[
  trv('climate.main', {hvac_action:'heating'}),
  trv('climate.semineu', semineuAttrs),
]}), {heating_page:{source:'climate.main', rooms:[{name:'Living', climate:'climate.semineu'}]}});
function body(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return html['#heating-body'];
}
function update(c, id, attrs) {
  const old = c._hass.states[id];
  const next = {...old.attributes, ...attrs};
  for (const key of Object.keys(attrs)) if (attrs[key] === undefined) delete next[key];
  c.hass = {...c._hass, states:{...c._hass.states, [id]: {...old, attributes:next}}};
}

test('#425: heating tile drops old preset buttons when the climate entity loses preset_modes', () => {
  const oldPresets = {preset_modes:['on','comfort','boost','away','display'], preset_mode:'comfort', supported_features:17};
  const c = card(oldPresets), before = body(c);
  assert.match(before, /class="modes preset-modes"/);
  for (const pm of ['on','comfort','boost','away','display']) assert.match(before, new RegExp(`data-val="${pm}"`));
  const model = c.getModel();
  update(c, 'climate.semineu', {preset_modes:undefined, preset_mode:undefined});
  assert.notEqual(c.getModel(), model, 'preset mode changes rebuild the model');
  const after = body(c);
  assert.doesNotMatch(after, /preset-modes/);
  for (const pm of ['comfort','boost','away','display']) assert.doesNotMatch(after, new RegExp(`data-val="${pm}"`));
  assert.match(after, /data-act="hvac" data-val="off"/);
  assert.match(after, /data-act="hvac" data-val="heat"/);
});

test('#425: heating tile reads live attributes and ignores presets an entity no longer supports', () => {
  const c = card({preset_modes:['comfort','boost','away'], supported_features:17});
  assert.match(body(c), /preset-modes/);
  // the entity loses preset capability (supported_features: 0) while old attribute names linger
  c._hass = {...c._hass, states:{...c._hass.states, 'climate.semineu':{...c._hass.states['climate.semineu'], attributes:{...c._hass.states['climate.semineu'].attributes, supported_features:0}}}};
  assert.doesNotMatch(body(c), /preset-modes/);
  // legacy entities without a supported_features attribute keep showing their presets
  const legacy = card({preset_modes:['comfort','boost','away']});
  assert.match(body(legacy), /preset-modes/);
});
