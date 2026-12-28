// #426: the climate gauge (- / dial / +) must shrink to the card width on narrow screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('#426: climate gauge row can shrink without clipping the + button', async () => {
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const dial = src.match(/\.dial\{[^}]*\}/)?.[0] || '';
  assert.match(dial, /aspect-ratio:118\/100/);
  assert.match(dial, /flex:0 1 auto/);
  assert.match(dial, /min-width:0/);
  assert.doesNotMatch(dial, /flex:none/);
  assert.doesNotMatch(src, /\.dial\{[^}]*height:(?:72|88|116)px/);
  assert.match(src, /\.climate-row\{[^}]*min-width:0/);
  assert.match(src, /\.dial \.mid\{[^}]*inset:31% 0 auto/);
  assert.match(src, /\.dial\{width:84px;height:auto;margin:0\}/);
});
