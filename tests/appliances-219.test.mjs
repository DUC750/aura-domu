import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const devicesIn = (card, room) => plain(card.getModel().roomsCfg.find(r=>r.id === room)?.devices || []);

test('#219: wybór programu piekarnika, gdy nazwa encji to „Programm” bez klucza tłumaczenia', () => {
  const hass = makeHass({
    language:'de',
    areas:[{id:'kuche', name:'Küche'}],
    devices:[{id:'ov', area:'kuche', name:'KKT Kolbe Backofen', manufacturer:'KKT Kolbe', model:'EB8015ED'}],
    entities:[
      {id:'sensor.kkt_kolbe_backofen_status', device:'ov', platform:'kkt_kolbe', name:'Status', state:'standby'},
      {id:'select.kkt_kolbe_backofen_programm', device:'ov', platform:'kkt_kolbe', name:'Programm', state:'Heißluft', attrs:{options:['Heißluft','Grill','Pizza']}},
      {id:'button.kkt_kolbe_backofen_start', device:'ov', platform:'kkt_kolbe', name:'Start', state:'unknown'},
    ],
  });
  const oven = devicesIn(cardWith(hass), 'kuche').find(d=>d.type === 'oven');
  assert.ok(oven, 'piekarnik wykryty');
  assert.equal(oven.program, 'select.kkt_kolbe_backofen_programm');
});

test('#219: pralka pokazuje „Czas trwania”, kuweta dalej „Czas wizyty”', () => {
  const hass = makeHass({
    language:'en',
    areas:[{id:'laundry', name:'Laundry'}],
    entities:[
      {id:'sensor.washer_status', area:'laundry', state:'run'},
      {id:'sensor.washer_duration', area:'laundry', state:'95', attrs:{unit_of_measurement:'min'}},
      {id:'sensor.litter_status', area:'laundry', state:'idle'},
      {id:'sensor.litter_visit', area:'laundry', state:'3', attrs:{unit_of_measurement:'min'}},
    ],
  });
  const c = cardWith(hass);
  const washer = c.deviceCard({type:'washer', name:'Washer', status:'sensor.washer_status', duration:'sensor.washer_duration'});
  assert.match(washer, /<span>Duration<\/span>/);
  assert.doesNotMatch(washer, /Visit length/);
  const litter = c.deviceCard({type:'litter_box', name:'Litter box', status:'sensor.litter_status', duration:'sensor.litter_visit'});
  assert.match(litter, /<span>Visit length<\/span>/);
});

test('#219: robot sprzątający ze stacją myjącą (Dreame) nie jest pralką', () => {
  const hass = makeHass({
    language:'en',
    areas:[{id:'hall', name:'Hall'}],
    devices:[{id:'dr', area:'hall', name:'Dreame L10s Ultra Gen 3', manufacturer:'Dreametech', model:'dreame.vacuum.r2394'}],
    entities:[
      {id:'vacuum.dreame_l10s_ultra', device:'dr', platform:'dreame_vacuum', state:'docked'},
      {id:'sensor.dreame_l10s_ultra_status', device:'dr', platform:'dreame_vacuum', name:'Status', state:'charging_completed'},
      {id:'sensor.dreame_l10s_ultra_self_wash_base_status', device:'dr', platform:'dreame_vacuum', name:'Self-wash base status', state:'washing'},
      {id:'select.dreame_l10s_ultra_washing_mode', device:'dr', platform:'dreame_vacuum', name:'Washing mode', state:'deep', attrs:{options:['light','standard','deep']}},
      {id:'sensor.dreame_l10s_ultra_main_brush_time_left', device:'dr', platform:'dreame_vacuum', name:'Main brush time left', state:'300', attrs:{unit_of_measurement:'h'}},
    ],
  });
  const list = devicesIn(cardWith(hass), 'hall');
  assert.ok(!list.some(d=>['washer','dryer','dishwasher'].includes(d.type)), JSON.stringify(list));
  assert.ok(list.some(d=>d.type === 'vacuum'));
});
