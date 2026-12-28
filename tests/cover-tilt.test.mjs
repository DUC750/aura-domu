// Venetian blinds: slats (tilt) next to the position on the Blinds page and in the popup
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const blind = (features, attrs = {}, device_class = 'blind') => {
  const card = cardWith(makeHass({
    areas:[{id:'living', name:'Living room'}],
    entities:[{id:'cover.venetian', name:'Venetian', state:'open', area:'living', platform:'mqtt',
      attrs:{device_class, supported_features:features, current_position:40, ...attrs}}],
  }));
  card.calls = [];
  card.call = async (...args) => { card.calls.push(args.slice(1,4)); return true; };
  return card;
};
const tile = card => card.blindTile({entity:'cover.venetian'});
const popup = card => card.deviceParts(card.row('cover.venetian'));

test('a cover with a tilt position gets a second slider with its own value, on the tile and in the popup', () => {
  const card = blind(255, {current_tilt_position:51});
  for (const html of [tile(card), popup(card).controls]) {
    assert.match(html, /class="cover-pos"[^>]*value="40"/);
    assert.match(html, /class="blind-tilt"><span>[^<]+<\/span><b>51%<\/b><input class="cover-pos"[^>]*value="51" style="--pos:51"[^>]*data-tilt="set"/);
  }
});

test('covers without tilt, or without supported_features, stay as they were', () => {
  for (const features of [15, 3, undefined]) {
    const card = blind(features, {current_tilt_position:51});
    assert.doesNotMatch(tile(card), /blind-tilt|data-tilt/, String(features));
    assert.doesNotMatch(popup(card).controls, /blind-tilt|data-tilt/, String(features));
  }
});

test('tilt without a position: open and close only, and no percentage', () => {
  const html = tile(blind(15 | 16 | 32));
  assert.match(html, /data-cmd="open_cover_tilt"/);
  assert.match(html, /data-cmd="close_cover_tilt"/);
  assert.doesNotMatch(html, /data-tilt="set"/);
  assert.doesNotMatch(html.slice(html.indexOf('blind-tilt')), /<b>/);
});

test('an unknown tilt position shows the slider in the middle without a percentage', () => {
  const html = tile(blind(255, {current_tilt_position:null}));
  assert.match(html, /value="50"[^>]*data-tilt="set"/);
  assert.doesNotMatch(html.slice(html.indexOf('blind-tilt')), /<b>/);
});

test('the slat slider calls the tilt service, the position slider keeps its own', () => {
  const card = blind(255, {current_tilt_position:0});
  card.coverPos('cover.venetian', 50, true);
  card.coverPos('cover.venetian', 30);
  assert.deepEqual(JSON.parse(JSON.stringify(card.calls)), [
    ['cover','set_cover_tilt_position',{entity_id:'cover.venetian',tilt_position:50}],
    ['cover','set_cover_position',{entity_id:'cover.venetian',position:30}],
  ]);
});

test('a gate that reports tilt gets no slat control and no tilt command', () => {
  const card = blind(255, {current_tilt_position:51}, 'gate');
  assert.doesNotMatch(tile(card) + popup(card).controls, /blind-tilt/);
  card.coverPos('cover.venetian', 50, true);
  assert.equal(card.calls.length, 0);
});

test('keyboard focus stays on the slat slider when the tile is drawn again', () => {
  const card = blind(255, {current_tilt_position:51});
  const el = tilt => ({dataset:{id:'cover.venetian', ...(tilt ? {tilt:'set'} : {})}, matches:() => false, focus() { focused = this; }});
  let focused = null;
  const old = el(true), next = [el(false), el(true)];
  const box = {contains:() => true, querySelector:() => null, querySelectorAll:() => next, innerHTML:''};
  card.$ = () => box;
  card.holdsPress = () => false;
  card.captureScrollPositions = () => [];
  card.restoreScrollPositions = () => {};
  Object.defineProperty(card, 'shadowRoot', {value:{activeElement:old}, configurable:true});
  card.signatures = {};
  card.setHTML('#covers', '<new>');
  assert.equal(focused, next[1]);
});
