import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('#293 Settings header follows the "Picture at top" size like the other tabs', () => {
  assert.doesNotMatch(src, /key === 'settings' \? ' compact'/);
  assert.doesNotMatch(src, /\.page-scene\.compact/);
  assert.match(src, /illustrated-hero page-scene sizeable-hero" data-scene="\$\{key\}"/);
});
