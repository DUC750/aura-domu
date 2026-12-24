// Blinds header: drawn in code at an angle (one projection), the same in both themes, with no picture file to load.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const from = src.indexOf('const coversScene = ');
const svg = Function(src.slice(from, src.indexOf('function illustrateTab(key)', from)) + ';return coversScene')();

test('the Blinds tab uses the drawing, not a header picture', () => {
  assert.match(src, /if \(key === 'covers'\) return coversScene;/);
  assert.doesNotMatch(src, /headerImage\('covers/);
});

test('three windows, valid numbers, every referenced id exists once', () => {
  assert.equal((svg.match(/<clipPath /g) || []).length, 3);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});

test('windows are seen at an angle: the near one is taller than the far one', () => {
  const heights = [...svg.matchAll(/<clipPath id="cvh-w\d"><path d="M([^"]+)Z"/g)].map(m => {
    const p = m[1].split('L').map(v => v.split(' ').map(Number));
    return { left: p[0][1] - p[3][1], right: p[1][1] - p[2][1], x: p[0][0] };
  });
  for (const h of heights) assert.ok(h.right > h.left);
  assert.ok(heights[0].right < heights[1].left + 5 && heights[1].right < heights[2].left + 5);
  assert.ok(heights[0].x < heights[1].x && heights[1].x < heights[2].x);
});

test('every class of the drawing has a colour in both themes', () => {
  const vars = block => [...block.matchAll(/(--cv-[a-z0-9]+):/g)].map(m => m[1]).sort();
  const light = /\n\.cv-scene\{([^}]+)\}/.exec(src)[1], dark = /\.aura\[data-theme=dark\] \.cv-scene\{([^}]+)\}/.exec(src)[1];
  assert.deepEqual(vars(light), vars(dark));
  for (const cls of new Set([...svg.matchAll(/class="(cv-[a-z]+)/g)].map(m => m[1]))) if (cls !== 'cv-scene') assert.match(src, new RegExp(`\\.${cls}[),{]`), cls);
});
