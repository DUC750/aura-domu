// #426: on a very narrow card the − and + buttons go under the dial.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('#426: narrow card stacks the dial above the buttons', async () => {
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /\.card-body:has\(> \.climate-row\)\{container-type:inline-size\}/);
  assert.match(src, /@container \(max-width:128px\)\{\.climate-row\{display:grid/);
});
