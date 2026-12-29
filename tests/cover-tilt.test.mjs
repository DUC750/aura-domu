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

test('the drawn slats follow the reported tilt, on the tile and in the popup', () => {
  for (const [tilt, t] of [[0, '0'], [50, '45'], [100, '90']]) {
    const card = blind(255, {current_tilt_position:tilt});
    for (const html of [tile(card), popup(card).visual]) {
      assert.match(html, new RegExp(`class="blind-slats turn" style="--t:${t}">(<i></i>)+</div>`), String(tilt));
      assert.match(html, /class="blind-shutter[^"]* turn"/);
    }
  }
});

test('a changed tilt turns the slats once, from the old angle to the new one', () => {
  const card = blind(255, {current_tilt_position:0});
  tile(card);
  card.row('cover.venetian').attrs.current_tilt_position = 50;
  const html = tile(card);
  assert.match(html, /class="blind-slats turn" data-tt0="\d+" style="--t:45;--tfrom:0;--tms:\d+ms"/);
  assert.equal(tile(card), html, 'the same turn, not a new one');
});

test('without tilt the drawing stays as it was', () => {
  for (const card of [blind(15, {current_tilt_position:51}), blind(255, {current_tilt_position:null})]) {
    assert.match(tile(card), /<div class="blind-slats"><\/div>/);
    assert.doesNotMatch(tile(card) + popup(card).visual, /slats turn|shutter[^"]* turn/);
  }
});

test('the tile opens the popup of the blind', () => {
  const html = tile(blind(15));
  assert.match(html, /<button class="label blind-open" data-act="details" data-id="cover.venetian"/);
  assert.match(html, /<button class="blind-open" data-act="details"[^>]*tabindex="-1" aria-hidden="true">/);
});

test('the popup names the position once: as the caption when there are slats, else in the list', () => {
  const both = blind(255, {current_tilt_position:51}), plain = blind(15);
  assert.match(popup(both).controls, /class="blind-tilt"><span>[^<]+<\/span><b>40%<\/b><\/div>/);
  assert.doesNotMatch(popup(both).info || '', /40%/);
  assert.match(popup(plain).info, /40%/);
});

test('tilt_range: 180 turns the slats through a half circle: horizontal at 50, closed the other way at 100', () => {
  for (const [tilt, angle] of [[0, '0'], [25, '45'], [50, '90'], [75, '135'], [100, '180']]) {
    const card = blind(255, {current_tilt_position:tilt});
    card.config = {rooms:[{id:'living', name:'Living room', covers:[{entity:'cover.venetian', tilt_range:180}]}]};
    for (const html of [tile(card), popup(card).visual]) assert.match(html, new RegExp(`slats turn" style="--t:${angle}"`), String(tilt));
  }
});

test('the drawing follows the open and closed positions and the angles that Home Assistant reports', () => {
  const both = {open_tilt_position:50, closed_tilt_positions:[0, 100]};
  for (const [attrs, tilt, angle] of [
    [both, 0, '0'], [both, 50, '90'], [both, 100, '180'],
    [{open_tilt_position:0, closed_tilt_positions:[100]}, 0, '90'], [{open_tilt_position:0, closed_tilt_positions:[100]}, 100, '180'],
    [{...both, tilt_start_angle:-90, tilt_end_angle:90}, 25, '45'], [{open_tilt_position:100, closed_tilt_positions:[0], tilt_start_angle:-60, tilt_end_angle:0}, 0, '30'],
  ]) assert.match(tile(blind(255, {current_tilt_position:tilt, ...attrs})), new RegExp(`slats turn" style="--t:${angle}"`), JSON.stringify([attrs, tilt]));
});

// the round menu of the room
const ring = (features, attrs = {}, cover = {}) => {
  const card = blind(features, attrs);
  card.config = {room_menu:true, rooms:[{id:'living', name:'Living room', covers:[{entity:'cover.venetian', ...cover}]}]};
  return {card, options:card.ringOptions('blinds', card.ringRoom('living'))};
};

test('the round menu has one button for the slats, a blind without tilt keeps its four buttons', () => {
  assert.equal(ring(255, {current_tilt_position:0}).options.map(o => o.key).join(), 'open,half,slats,close,stop');
  assert.equal(ring(15).options.map(o => o.key).join(), 'open,half,close,stop');
});

test('the slats button moves to the open and the closed position that Home Assistant reports, or tilt_range sets', () => {
  const both = {open_tilt_position:50, closed_tilt_positions:[0, 100]}, turned = {open_tilt_position:0, closed_tilt_positions:[100]};
  for (const [cover, tilt, on, sent, attrs] of [[{}, 0, false, 50, both], [{}, 100, false, 50, both], [{}, 51, true, 0, both], [{}, 100, false, 0, turned], [{}, 0, true, 100, turned], [{}, 0, false, 100], [{}, 100, true, 0], [{tilt_range:180}, 0, false, 50], [{tilt_range:180}, 100, false, 50], [{tilt_range:180}, 50, true, 0]]) {
    const {card, options} = ring(255, {current_tilt_position:tilt, ...attrs}, cover), slats = options.find(o => o.key === 'slats');
    assert.equal(slats.on, on, JSON.stringify([cover, tilt, attrs]));
    slats.run();
    assert.equal(JSON.stringify(card.calls), JSON.stringify([['cover', 'set_cover_tilt_position', {entity_id:['cover.venetian'], tilt_position:sent}]]));
  }
});

test('the percentage follows the finger while a slider is moved, without a command', () => {
  const card = blind(255, {current_tilt_position:0}), b = {textContent:'0%'}, set = {};
  const slider = tilt => ({value:'45', dataset:tilt ? {tilt:'set'} : {}, style:{setProperty:(k, v) => { set[k] = v; }},
    closest:s => s === '.blind-tilt' && tilt ? {querySelector:() => b} : s === '.has-slider' && !tilt ? {previousElementSibling:{querySelector:() => b}} : null});
  card.coverSliderMoves(slider(true));
  assert.equal(b.textContent, '45%'); assert.equal(set['--pos'], '45');
  b.textContent = '80%'; card.coverSliderMoves(slider(false)); assert.equal(b.textContent, '45%');
  card.coverSliderMoves({value:'10', dataset:{}, style:{setProperty() {}}, closest:() => ({previousElementSibling:null})});
});

test('the name of a blind can be tapped: `.label` turns taps off for plain captions, so the button turns them on again', async () => {
  const css = await (await import('node:fs/promises')).readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(tile(blind(255, {current_tilt_position:0})), /<button class="label blind-open" data-act="details"/);
  assert.match(css, /\n\.label\{[^}]*pointer-events:none/);
  assert.match(css, /\.blind-open\.label\{pointer-events:auto/);
});
