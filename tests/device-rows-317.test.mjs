import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const config = {rooms:[{id:'laundry',name:'Laundry',devices:[
  {type:'washer',name:'Washer',status:'sensor.washer',phase:'sensor.washer_phase',remaining:'sensor.washer_remaining',
    rows:[{entity:'sensor.washer_phase',label:'Program & cycle'}]},
  {type:'dryer',name:'Dryer',status:'sensor.dryer',water_full:'binary_sensor.dryer_tank',
    rows:[{entity:'sensor.dryer_phase'},{entity:'sensor.dryer_detail',label:'Detail'}]},
]}]};

function setup(language,formatState) {
  const hass = makeHass({language,entities:[
    {id:'sensor.washer',state:'idle'},
    {id:'sensor.washer_phase',state:'not_running',attrs:{device_class:'enum'}},
    {id:'sensor.washer_remaining',state:'15',attrs:{unit_of_measurement:'min'}},
    {id:'sensor.dryer',state:'run'},
    {id:'sensor.dryer_phase',name:'Dryer phase',state:'drying',attrs:{device_class:'enum'}},
    {id:'sensor.dryer_detail',state:'vendor_cooldown',attrs:{device_class:'enum'}},
    {id:'binary_sensor.dryer_tank',state:'off'},
  ]});
  if (formatState) hass.formatEntityState = st => {
    assert.equal(st,hass.states[st.entity_id]);
    assert.equal(st.attributes.device_class,'enum');
    return formatState(st.state);
  };
  return cardWith(hass, config);
}

function roomHTML(card) {
  let html;
  card.setHTML = (selector,value) => { if (selector === '#room-body') html = value; };
  card.ui.area = 'laundry';
  card.renderRoom(card.getModel().rooms);
  return html;
}

test('washer and dryer rows use the HA language and optional YAML labels', () => {
  for (const [language,washer,dryer] of [['de','Läuft nicht','Trocknet'],['en','Not running','Drying']]) {
    const card = setup(language,state=>({not_running:washer,drying:dryer})[state] ?? state);
    const html = roomHTML(card);
    assert.ok(html.includes(`<span>phase</span><b>${washer}</b>`));
    assert.ok(html.includes(`<span>Program &amp; cycle</span><b>${washer}</b>`));
    assert.ok(html.includes(`<span>Dryer phase</span><b>${dryer}</b>`));
    assert.match(html, /<span>Detail<\/span><b>vendor_cooldown<\/b>/);
    assert.match(html, /<b>15\s+min<\/b>/);
    assert.match(html, /<b>OK<\/b>/);
    const [room] = card.getModel().rooms;
    assert.ok(room.rows.some(row=>row.id === 'sensor.dryer_phase'));
    assert.ok(card.setupRoomRefs(room.cfg).includes('sensor.dryer_phase'));
  }
});

test('extra rows retain their previous state display without a usable HA translation', () => {
  for (const formatState of [undefined,state=>state,()=>undefined,()=>' ',()=>{ throw new Error('Formatter unavailable'); }]) {
    const html = roomHTML(setup('en',formatState));
    assert.match(html, /<span>phase<\/span><b>not_running<\/b>/);
    assert.match(html, /<span>Program &amp; cycle<\/span><b>not_running<\/b>/);
    assert.match(html, /<span>Dryer phase<\/span><b>drying<\/b>/);
  }
});
