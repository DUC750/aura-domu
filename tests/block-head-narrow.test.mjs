// Section headers on a phone: a title with a button beside it (Home comfort, Security) does not push the page wider than the screen
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('a section header may break into two lines on a phone', () => {
  const css = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(css, /\n@media\(max-width:600px\)\{\.block-head\{flex-wrap:wrap\}\}/);
});
