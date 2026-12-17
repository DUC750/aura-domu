import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('Home stage keeps the orb in the first row when forecast or notices span two columns', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  const rule = /\.stage:is\(\[data-forecast\],\[data-notices\]\) \.orb-zone\{grid-column:2;grid-row:1\}/g;
  assert.equal((css.match(rule) || []).length, 2);
});

test('Home notice text does not size the stage grid column', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  const stageWithSlot = '.stage:is([data-forecast],[data-notices])';
  for (const [prefix, limit] of [['', 360], ['.aura[data-short] ', 330], ['.aura[data-mini] ', 285]]) {
    assert.ok(css.includes(`${prefix}.stage[data-notices]{--stage-slot-width:min(32%,${limit}px)}`));
    const rule = css.split(`${prefix}${stageWithSlot}{grid-template-columns:`).slice(1)[0].split('}')[0];
    assert.match(rule, / var\(--stage-slot-width,auto\) /);
  }
  assert.match(css, /\.stage-notices\{[^}]*width:100%;[^}]*min-width:0/);
});
