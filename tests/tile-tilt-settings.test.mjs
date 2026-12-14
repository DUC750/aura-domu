// Pod myszką: kafelki w Ustawieniach się nie przechylają (wysokie kafelki uciekały spod kursora), duże kafelki przechylają się słabiej.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tileAt = (width, height, inSettings) => {
  const props = {};
  return {props, getBoundingClientRect: () => ({left:0, top:0, width, height}), style:{setProperty:(k, v) => { props[k] = v; }, removeProperty:k => { delete props[k]; }},
    closest: sel => sel === '#settings' ? (inSettings ? {} : null) : null};
};
const move = (c, tile, x, y) => c.lightTile({pointerType:'mouse', clientX:x, clientY:y, target:{closest:sel => sel === '.tile' ? tile : null}});

test('Ustawienia: kafelek pod myszką świeci, ale się nie przechyla', () => {
  const c = cardWith(makeHass({language:'pl'}), {});
  const tile = tileAt(700, 1400, true);
  move(c, tile, 0, 0);
  assert.equal(tile.props['--light-x'], '0%');
  assert.equal(tile.props['--tilt-x'], undefined);
  assert.equal(tile.props['--tilt-y'], undefined);
  const {run} = loadCard();
  assert.match(run('AURA_CSS'), /#settings \.tile:hover\{transform:translateY\(-1px\)\}/);
});

test('mały kafelek przechyla się jak dotąd, duży dużo słabiej', () => {
  const c = cardWith(makeHass({language:'pl'}), {});
  const small = tileAt(200, 200, false);
  move(c, small, 0, 0);
  assert.equal(small.props['--tilt-x'], '2.0deg');
  assert.equal(small.props['--tilt-y'], '-2.0deg');
  c.resetTileLight();
  const big = tileAt(960, 480, false);
  move(c, big, 0, 0);
  assert.equal(big.props['--tilt-x'], '0.5deg');
  assert.equal(big.props['--tilt-y'], '-0.5deg');
});
