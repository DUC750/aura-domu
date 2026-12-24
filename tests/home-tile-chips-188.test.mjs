// #188: dodatkowe chipy innych encji na kafelkach dodanych w „Dostosuj” (np. opóźnienie obok najbliższego odjazdu)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, withTileTools} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const setup = () => {
  const hass = makeHass({entities:[
    {id:'sensor.next_departure', name:'Nächste Abfahrt', state:'Um 20:13'},
    {id:'sensor.delay', name:'Verspätung', state:'14', attrs:{unit_of_measurement:'min'}},
    {id:'sensor.platform', name:'Gleis', state:'3'},
    {id:'sensor.offline', name:'Offline', state:'unavailable'},
    {id:'light.salon', name:'Lampa', state:'on'},
  ]});
  const c = withTileTools(cardWith(hass, {}));
  c.queue = () => {};
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.editTabTile('home', 'add', 'sensor.next_departure');
  return {c, hass, html};
};
const tile = c => c.customEntityTile('sensor.next_departure');

test('#188: chip z innej encji pod wartością dodanego kafelka; bez odczytu znika', () => {
  const {c} = setup();
  assert.doesNotMatch(tile(c), /tile-chips/);
  c.picking = {kind:'chip', id:'sensor.next_departure', selected:null};
  c.closePicker = () => {};
  c.choosePicked('sensor.delay');
  c.picking = {kind:'chip', id:'sensor.next_departure', selected:null};
  c.choosePicked('sensor.offline');
  assert.deepEqual(plain(c.prefs().entities['sensor.next_departure'].chips), [{e:'sensor.delay'}, {e:'sensor.offline'}]);
  const out = tile(c);
  assert.match(out, /<div class="chips tile-chips"><span class="state-chip" title="Verspätung">[\s\S]*14 min<\/span><\/div>/);
  assert.doesNotMatch(out, /Offline/);
  // już wybrane encje i sam kafelek nie są na liście wyboru
  const opts = c.pickOptions('chip', 'sensor.next_departure').options.map(([id]) => id);
  assert.ok(!opts.includes('sensor.delay') && !opts.includes('sensor.next_departure'));
  assert.ok(opts.includes('sensor.platform'));
});

test('#188: „ukryj przy 0” i „powyżej 0: + i kolor”, kolejność i usuwanie, najwyżej 3', () => {
  const {c, hass} = setup();
  c.editEntity('sensor.next_departure', o => { o.chips = [{e:'sensor.platform'}, {e:'sensor.delay'}]; });
  c.editing = {type:'entity', id:'sensor.next_departure'};
  c.editorAction('ed-chip-warn', '1');
  c.editorAction('ed-chip-zero', '1');
  assert.match(tile(c), /state-chip hot[^>]*>[\s\S]*\+14 min/);
  hass.states['sensor.delay'] = {...hass.states['sensor.delay'], state:'0'};
  c.invalidate?.();
  assert.doesNotMatch(tile(c), /Verspätung/);
  c.editorAction('ed-chip-up', '1');
  assert.deepEqual(plain(c.prefs().entities['sensor.next_departure'].chips).map(x => x.e), ['sensor.delay', 'sensor.platform']);
  c.editorAction('ed-chip-del', '0');
  c.editorAction('ed-chip-del', '0');
  assert.equal(c.prefs().entities['sensor.next_departure']?.chips, undefined);
  for (const id of ['sensor.delay', 'sensor.platform', 'sensor.offline', 'light.salon']) { c.picking = {kind:'chip', id:'sensor.next_departure', selected:null}; c.closePicker = () => {}; c.choosePicked(id); }
  assert.equal(c.prefs().entities['sensor.next_departure'].chips.length, 3);
});

test('#188: zły zapis chipów jest odrzucany; okno urządzenia ma sekcję chipów tylko dla dodanych kafelków', () => {
  const {c, html} = setup();
  c.editEntity('sensor.next_departure', o => { o.chips = [{e:'not an id'}]; });
  assert.equal(c.prefs().entities['sensor.next_departure']?.chips, undefined);
  c.editEntity('sensor.next_departure', o => { o.chips = [{e:'sensor.delay', warn:'yes'}]; });
  assert.equal(c.prefs().entities['sensor.next_departure']?.chips, undefined);
  const dlg = {open:true, close(){}};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dlg : $(sel);
  c.editing = {type:'entity', id:'sensor.next_departure'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /data-pick="chip" data-id="sensor\.next_departure"/);
  c.editing = {type:'entity', id:'light.salon'};
  c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /data-pick="chip"/);
});

test('#188: „Dostosuj” Domu: dodany kafelek ma przycisk „Chipy” obok strzałek i „Usuń”', () => {
  const {c} = setup();
  const {visible} = c.resolveTabGroup('home', [], {includeAdd:true});
  const item = visible.find(x => x.key === 'ent:sensor.next_departure');
  const out = c.wrapEditableTile('home', item, 0, 1, [item.key]);
  assert.match(out, /data-act="edit" data-id="sensor\.next_departure"[^>]*>[\s\S]*Chipy/);
  assert.match(out, /data-act="tile-pick" data-tab="home" data-val="ent:sensor\.next_departure"/);
  // wbudowane kafelki nie dostają przycisku
  const own = c.wrapEditableTile('home', {key:'lights', label:'Światła', html:'<article class="tile"></article>', on:true}, 0, 1, ['lights']);
  assert.doesNotMatch(own, /Chipy/);
});
