// Przenoszenie encji z `devices`: jeden pokój, jedno sterowanie, bez duplikatów i bez zmiany konfiguracji
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = x => JSON.parse(JSON.stringify(x ?? null));
function setup(config, entities, hass) {
  const sent = [];
  hass ||= makeHass({entities:[
    {id:'switch.ctl', name:'Ctl', state:'on'}, {id:'switch.drugi', name:'Drugi', state:'on'}, {id:'sensor.stan', name:'Stan', state:'run'},
    {id:'light.a', name:'A', state:'on'}, {id:'light.b', name:'B', state:'on'},
    {id:'fan.oczyszczacz', name:'Oczyszczacz', state:'on'}, {id:'sensor.filtr', name:'Filtr', state:'80'}]});
  hass.callService = async (d, s, data) => { sent.push([].concat(data.entity_id).sort().join()); };
  const card = cardWith(hass, config), empty = {v:1, entities:{}, rooms:{}, cameras:{}, energy:{}};
  for (const k of ['toast','queue','render','navigate']) card[k] = () => {};
  card.store = {user:{...empty, entities}, system:{...empty}, status:'local'};
  card.storeFor = card.localKey();
  card.prefsCache = null;
  card.invalidate();
  return {card, sent, room:id=>card.getModel().roomsCfg.find(r=>r.id === id), where:id=>card.getModel().rooms.filter(r=>r.rows.some(x=>x.id === id)).map(r=>r.id).join()};
}
const own = devices => ({rooms:[{id:'a', name:'A', lights:['light.a'], devices}, {id:'b', name:'B', lights:['light.b']}]});

test('przełącznik z devices ustawiony jako światło: steruje nim tylko pokój docelowy', async () => {
  for (const device of [
    {type:'printer', name:'D', status:'sensor.stan', switches:['switch.ctl', {entity:'switch.drugi', name:'Drugi'}]},
    {type:'printer', name:'D', status:'sensor.stan', power:'switch.ctl'},
    {type:'washer', name:'D', entity:'switch.ctl', status:'sensor.stan'},
  ]) {
    const config = own([device]), before = JSON.stringify(config);
    const {card, sent, where, room} = setup(config,{'switch.ctl':{kind:'light', room:'b'}});
    assert.equal(where('switch.ctl'), 'b');
    assert.equal(where('sensor.stan'), 'a');
    assert.ok(!JSON.stringify(room('a').devices).includes('switch.ctl'));
    await card.toggleRoom('a');
    await card.toggleRoom('b');
    await card.allOff();
    assert.deepEqual(sent, ['light.a','light.b,switch.ctl','light.a,light.b,switch.ctl']);
    assert.equal(JSON.stringify(config), before);
  }
});

test('pozostałe przełączniki karty zostają, a pusta karta znika', () => {
  const kept = setup(own([{type:'printer', name:'D', switches:['switch.ctl','switch.drugi']}]),{'switch.ctl':{kind:'light', room:'b'}});
  assert.deepEqual(plain(kept.room('a').devices[0].switches), [{entity:'switch.drugi'}]);
  const gone = setup(own([{type:'printer', name:'D', entity:'switch.ctl'}]),{'switch.ctl':{kind:'light', room:'b'}});
  assert.equal(gone.room('a').devices, undefined);
});

test('moving an extra device row removes only its reference from the original card', () => {
  const rows = [{entity:'sensor.filtr',label:'Filter'},{entity:'sensor.stan',label:'State'}];
  const config = own([{type:'printer',name:'D',rows}]), before = JSON.stringify(config);
  const {room,where} = setup(config,{'sensor.filtr':{room:'b'}});
  assert.deepEqual(plain(room('a').devices[0].rows),[{entity:'sensor.stan',label:'State'}]);
  assert.equal(where('sensor.filtr'),'b');
  assert.equal(where('sensor.stan'),'a');
  assert.equal(JSON.stringify(config),before);
});

test('oczyszczacz przenosi się jako cała karta, raz, i nie jest światłem (własne rooms)', async () => {
  const {card, sent, room, where} = setup(own([{type:'purifier', name:'Oczyszczacz', entity:'fan.oczyszczacz', filter:'sensor.filtr'}]),{'fan.oczyszczacz':{room:'b', name:'Nowa nazwa'}});
  assert.equal(room('a').devices, undefined);
  assert.deepEqual(plain(room('b').devices), [{type:'purifier', name:'Nowa nazwa', entity:'fan.oczyszczacz', filter:'sensor.filtr'}]);
  assert.deepEqual(plain(room('b').lights), ['light.b'].map(entity=>({entity})));
  assert.equal(where('fan.oczyszczacz'), 'b');
  assert.equal(card.placeNeeds(card.row('fan.oczyszczacz')), '');
  await card.toggleRoom('b');
  assert.deepEqual(sent, ['light.b']);
});

test('oczyszczacz w trybie automatycznym nie dubluje się w nowym pokoju', () => {
  const hass = makeHass({areas:[{id:'a', name:'A'}, {id:'b', name:'B'}], entities:[
    {id:'fan.air_purifier', name:'Air purifier', state:'on', area:'a'}, {id:'light.a', name:'A', state:'on', area:'a'}, {id:'light.b', name:'B', state:'on', area:'b'}]});
  const {room} = setup({},{'fan.air_purifier':{room:'b'}},hass);
  assert.equal(room('a').devices, undefined);
  assert.deepEqual(plain(room('b').devices.map(d=>[d.type,d.entity])), [['purifier','fan.air_purifier']]);
  assert.ok(!room('b').lights.some(i=>i.entity === 'fan.air_purifier'));
});

test('sam pokój dla przełącznika z karty: zostaje w karcie, nie jest światłem, karta prosi o kategorię', async () => {
  const {card, sent, where} = setup(own([{type:'printer', name:'D', status:'sensor.stan', switches:['switch.ctl']}]),{'switch.ctl':{room:'b'}});
  assert.equal(where('switch.ctl'), 'a');
  assert.equal(card.placeNeeds(card.row('switch.ctl')), 'kind');
  await card.allOff();
  assert.deepEqual(sent, ['light.a,light.b']);
});

test('encja w devices jednego pokoju i w lights drugiego (YAML): steruje nią tylko pokój z lights', async () => {
  const config = own([{type:'printer', name:'D', switches:['switch.ctl']}]);
  config.rooms[1].lights.push('switch.ctl');
  const {card, sent} = setup(config,{});
  await card.toggleRoom('a');
  await card.toggleRoom('b');
  assert.deepEqual(sent, ['light.a','light.b,switch.ctl']);
});
