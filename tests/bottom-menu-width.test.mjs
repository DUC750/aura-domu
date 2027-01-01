// the bottom menu on a phone was as wide as the screen and started 10 px from the left, so "More" was cut off on the right
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the bottom menu does not take the full width that the top menu has on a phone', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8');
  const rule = src.match(/\.aura\[data-nav=bottom\] \.nav\{[^}]*\}/)?.[0] || '';
  assert.match(rule,/position:fixed/); assert.match(rule,/left:max\(10px/); assert.match(rule,/right:max\(10px/);
  assert.match(rule,/width:auto/); assert.match(rule,/margin:0/);
});

test('the strip of rooms does not hide behind the bottom menu', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8');
  assert.ok(src.indexOf('.aura[data-nav=bottom] .room-strip{position:static}') > src.indexOf('.room-strip{position:sticky'));
});
