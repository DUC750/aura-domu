import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('Weather: the wind compass sits in the label row, not over the big value (overlapped "14.8 km/h" on phones)', () => {
  assert.match(src, /<span class="label\$\{extra \? ' with-extra' : ''\}">\$\{icon\(g\)\}\$\{escapeHTML\(T\(title\)\)\}\$\{extra\}<\/span><div class="card-body">/);
  assert.doesNotMatch(src, /\.compass\{[^}]*position:absolute/);
  assert.match(src, /\.label \.compass\{flex:none;[^}]*margin:-6px 0 -6px auto;/);
  assert.match(src, /@media\(max-width:730px\)\{\.label \.compass\{width:34px;height:34px;/);
});
