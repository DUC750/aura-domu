// The drawing on a room page uses the same grey line as the header pictures, not the green accent.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const rule = selector => src.split('\n').find(line => line.startsWith(selector + '{')) || '';

test('room page drawing: grey line in both themes', () => {
  const art = rule('.room-banner .tile-art');
  assert.match(art, /color:var\(--art-line\)/);
  assert.doesNotMatch(art, /--aqua/);
  assert.match(src, /--aqua:#4f8a78;--art-line:#4d505a;/);
  assert.match(src, /--wash:#412e2c;--aqua:#a1c6b8;--art-line:#c3c7d1;/);
});

test('room page drawing: the line stays thin', () => {
  const width = Number(/stroke-width:([\d.]+)/.exec(rule('.room-banner .tile-art'))?.[1]);
  const px = width * 184 / 148;
  assert.ok(px > 1.25 && px < 1.7, `${px} px`);
  assert.match(rule('.room-banner .architect'), /stroke-width:\.8/);
});
