import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('#283 External speaker button in media popup keeps a top gap below the Player box', () => {
  assert.match(src, /\.media-player \.mini\[data-cmd=configure_audio\]\{margin-top:14px\}/);
});
