// Sport tab, dark theme: the match card showed the light pitch drawing, because the
// F1 car rule (invert colours of .f1-art images) also inverted the dark scene drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('dark theme inverts only the F1/EV car photo, never the dark scene drawings', () => {
  const rules = [...src.matchAll(/\.aura\[data-theme=dark\] \.f1-art img[^{]*\{[^}]*invert[^}]*\}/g)].map(m=>m[0]);
  assert.ok(rules.length >= 1);
  for (const rule of rules) assert.match(rule, /img:not\(\.scene-img\)/);
});

test('the football match card uses the shared scene drawing with its dark version', () => {
  assert.match(src, /<div class="f1-art fb-art">\$\{sceneImg\(sportSceneKey\(this\.sportKey\(row\)\)\)\}/);
  assert.match(src, /const sportSceneKey = key => key === 'soccer' \? 'football'/);
  assert.match(src, /const SCENE_IMG_DARK = \{[\s\S]*?\n  football:headerImage\('football-dark\.webp'\)/);
});
