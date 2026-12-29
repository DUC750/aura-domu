// Choice of the open slat position, mdi: icons on device tiles (#454), and a room with devices Aura has no tile for
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const venetian = (attrs, rooms) => cardWith(makeHass({
  areas:[{id:'living', name:'Living room'}],
  entities:[{id:'cover.v', name:'Venetian', state:'open', area:'living', attrs:{device_class:'blind', supported_features:255, current_position:40, ...attrs}}],
}), rooms ? {rooms} : {});
const angle = c => c.blindTile({entity:'cover.v'}).match(/slats turn" style="--t:([\d.]+)"/)?.[1];
const pick = (c, id, field, v) => c.setPrefs(p => { p.entities[id] = {[field]:v}; });

test('the open slat position chosen in the device window goes before Home Assistant and YAML', () => {
  const auto = venetian({current_tilt_position:100});
  assert.equal(angle(auto), '90');
  pick(auto, 'cover.v', 'tilt_open', 50);
  assert.equal(angle(auto), '180');
  const yaml = venetian({current_tilt_position:100}, [{id:'living', name:'Living room', covers:[{entity:'cover.v', tilt_range:180}]}]);
  assert.equal(angle(yaml), '180');
  pick(yaml, 'cover.v', 'tilt_open', 100);
  assert.equal(angle(yaml), '90');
});

test('only 50 and 100 are saved as the open slat position', () => {
  for (const [v, kept] of [[50, true], [100, true], [30, false], ['50', false], [null, false]]) {
    const c = venetian({current_tilt_position:0});
    pick(c, 'cover.v', 'tilt_open', v);
    c.prefStore = null; c.model = null;
    assert.equal(c.prefs().entities['cover.v']?.tilt_open === v, kept, String(v));
  }
});

const sensor = config => cardWith(makeHass({areas:[{id:'hall', name:'Hall'}], entities:[{id:'sensor.parcel', name:'Parcel', state:'2', area:'hall'}]}), config || {});
const truck = /<ha-icon icon="mdi:truck-delivery"><\/ha-icon>/;

test('a sensor draws its mdi: icon from YAML, an unknown icon is left out', () => {
  const c = sensor(), tile = icon => c.entityTile(c.row('sensor.parcel'), {entity:'sensor.parcel', icon});
  assert.match(tile('mdi:truck-delivery'), truck);
  for (const bad of ['mdi:"><img src=x>', 'javascript:x', 5, undefined]) assert.doesNotMatch(tile(bad), /ha-icon|<img/, String(bad));
});

test('an mdi: icon chosen in the device window shows on the tile, the added tile and in the popup, and goes before YAML', () => {
  const c = sensor();
  pick(c, 'sensor.parcel', 'icon', 'mdi:truck-delivery');
  assert.match(c.entityTile(c.row('sensor.parcel'), {entity:'sensor.parcel', icon:'mdi:home'}), truck);
  assert.match(c.customEntityTile('sensor.parcel'), truck);
  assert.match(c.popHead('mdi:truck-delivery', '', 'Parcel', ''), truck);
});

test('the icon picker offers mdi: icons and keeps one that is not on its list', () => {
  const c = sensor(), values = () => c.pickOptions('devicon', 'sensor.parcel').options.map(([v]) => v);
  assert.ok(values().includes('mdi:sofa'));
  assert.ok(!values().includes('mdi:abacus'));
  pick(c, 'sensor.parcel', 'icon', 'mdi:abacus');
  assert.equal(values().filter(v => v === 'mdi:abacus').length, 1);
  assert.match(c.pickButton('devicon', 'x', 'sensor.parcel'), /mdi:abacus/);
});

test('a typed mdi: name that is not on the list is saved, anything else is not', () => {
  const c = sensor(), choose = v => { c.closePicker = () => {}; c.picking = {kind:'devicon', id:'sensor.parcel'}; c.choosePicked(v); return c.prefs().entities['sensor.parcel']?.icon; };
  assert.equal(choose('mdi:abacus'), 'mdi:abacus');
  assert.equal(choose('mdi:"><b>'), 'mdi:abacus');
  assert.equal(choose(''), undefined);
});

test('a room with phones only is not called empty', () => {
  const c = cardWith(makeHass({language:'en', areas:[{id:'phones', name:'Mobile Devices'}],
    entities:[{id:'device_tracker.pixel', state:'home', area:'phones', platform:'mobile_app'}, {id:'sensor.pixel_ip', state:'x', area:'phones', category:'diagnostic'}]}),
    {language:'en', rooms:[{id:'phones', name:'Mobile Devices'}, {id:'none', name:'Empty'}]});
  const [phones, none] = c.getModel().rooms;
  assert.equal(c.roomStatus(phones).text, '1 entity');
  assert.equal(c.roomStatus(none).text, 'Ready for the first device');
});
