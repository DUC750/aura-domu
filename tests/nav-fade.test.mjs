import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('górny pasek: częściowo widoczne zakładki nie są ukrywane (bez dziur przy krawędziach)', () => {
  assert.doesNotMatch(src, /data-clipped/);
  assert.doesNotMatch(src, /observeNavLabels/);
});

test('górny pasek: szersze wygaszenie tylko po stronie ze schowanymi zakładkami', () => {
  assert.match(src, /\.nav\{--nav-fade-l:10px;--nav-fade-r:10px;/);
  assert.match(src, /mask-image:linear-gradient\(90deg,transparent 0,#000 var\(--nav-fade-l\),#000 calc\(100% - var\(--nav-fade-r\)\),transparent 100%\)/);
  assert.match(src, /\.top\[data-scroll-left\] \.nav\{--nav-fade-l:56px\}/);
  assert.match(src, /\.top\[data-scroll-right\] \.nav\{--nav-fade-r:56px\}/);
});

test('górny pasek: tło i wgłębienie rysuje .nav-rail, więc maska nie wygasza krawędzi wgłębienia', () => {
  assert.match(src, /<div class="nav-rail"><nav class="nav"/);
  assert.match(src, /<\/nav><\/div><button class="nav-arrow right"/);
  assert.match(src, /\.nav-rail\{display:flex;flex:0 1 auto;min-width:0;border-radius:999px;background:var\(--low\);box-shadow:var\(--sunken-sm\)\}/);
  assert.match(src, /\.aura:not\(\[data-nav=bottom\]\) \.nav-rail>\.nav\{[^}]*background:none;box-shadow:none\}/);
  assert.match(src, /\.aura\[data-nav=bottom\] \.nav-rail\{display:contents\}/);
  assert.match(src, /\.aura\[data-nav=side\] \.nav-rail\{display:contents\}/);
  assert.match(src, /\.top > :not\(\.nav\):not\(\.nav-rail\)\{display:none\}/);
});
