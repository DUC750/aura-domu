// Heat pump drawing (tile and Heating tab header): the fan turns around its hub and stays inside its ring,
// the three blades are identical and 120° apart, and the air / warmth lines animate while the heat pump runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const svgOf = name => { const i = src.indexOf(`const ${name} = \``); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('`;', i)); };
const tile = svgOf('heatPumpArt'), scene = svgOf('heatPumpScene');

// points of a blade path "M x y c dx1 dy1 dx2 dy2 dx dy ... Z" (relative cubics only, as drawn here)
function bladePoints(d) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number);
  let [x, y] = n.splice(0, 2); const pts = [[x, y]];
  while (n.length >= 6) {
    const [a, b, c, e, f, g] = n.splice(0, 6), p0 = [x, y], p1 = [x + a, y + b], p2 = [x + c, y + e], p3 = [x + f, y + g];
    for (let i = 1; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      pts.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]);
    }
    [x, y] = p3;
  }
  return pts;
}

for (const [label, svg, cls, hub, ring] of [['tile', tile, 'fan', [72, 86], 33], ['header', scene, 'hp-fan', [212, 222], 52]]) {
  test(`${label}: fan group is centred on the hub and carries a box the size of its ring`, () => {
    assert.match(svg, new RegExp(`<g transform="translate\\(${hub[0]} ${hub[1]}\\)"><g class="${cls}"><circle class="fan-box" r="${ring}"/>`));
    assert.match(svg, new RegExp(`<circle (?:class="hp-ring" )?cx="${hub[0]}" cy="${hub[1]}" r="${ring}" opacity="[.\\d]+"/>`), 'inner ring drawn with the same radius');
  });

  test(`${label}: three identical blades 120° apart, all inside the ring`, () => {
    const group = svg.slice(svg.indexOf(`<g class="${cls}">`));
    const blades = [...group.matchAll(/<path class="tint" d="([^"]+)"( transform="rotate\((\d+)\)")?\/>/g)];
    assert.equal(blades.length, 3);
    assert.equal(new Set(blades.map(m => m[1])).size, 1, 'same blade shape');
    assert.deepEqual(blades.map(m => Number(m[3] || 0)), [0, 120, 240]);
    // rotation keeps the distance to the hub, so the reach of one blade is the reach of all three
    const reach = Math.max(...bladePoints(blades[0][1]).map(([x, y]) => Math.hypot(x, y)));
    assert.ok(reach < ring, `blade reaches ${reach.toFixed(1)}, ring is ${ring}`);
  });
}

test('air lines flow into the unit (tile and header), warmth rises above the radiator (header)', () => {
  assert.equal((tile.match(/class="hp-air"/g) || []).length, 3);
  assert.equal((scene.match(/class="hp-air"/g) || []).length, 3);
  assert.equal((scene.match(/class="hp-heat"/g) || []).length, 3);
  assert.match(tile, /<g class="hp-airs">/); assert.match(scene, /<g class="hp-airs">/); assert.match(scene, /<g class="hp-heats">/);
  assert.match(tile, /viewBox="-46 0 246 210"/, 'tile widened for the air lines');
  assert.match(src, /:is\(#heating,#climate\)\[data-hp=on\] \.hp-scene \.hp-air,\.boiler\.heating \.hp-art \.hp-air\{stroke:var\(--aqua\);/);
  assert.match(src, /:is\(#heating,#climate\)\[data-hp=on\] \.hp-scene \.hp-heat\{stroke:var\(--hot\)\}/);
  assert.match(src, /:is\(#heating,#climate\)\[data-hp=idle\] \.hp-scene \.hp-heats\{opacity:0\}/, 'no warmth in standby');
});

test('lightweight: one animation per group, a few cycles only, fully off when Aura is still or animations are off', () => {
  // one animation on the group (stroke-dashoffset is inherited by the lines), not one per line
  assert.doesNotMatch(src, /\.hp-air[^s{]*\{[^}]*animation:/);
  assert.doesNotMatch(src, /\.hp-heat[^s{]*\{[^}]*animation:/);
  // finite: plays after opening the tab or when the heat pump starts, then holds the running colour
  assert.match(src, /\.hp-airs\{animation:hp-air 1\.6s linear 4\}/);
  assert.match(src, /\.hp-heats\{animation:hp-rise 2\.4s ease-in-out 3\}/);
  assert.match(src, /\.aura:is\(\[data-still\],\[data-anim-off\]\) :is\(\.hp-scene,\.hp-art\) :is\(\.hp-airs,\.hp-heats\)\{animation:none!important\}/);
  assert.match(src, /\.aura:is\(\[data-still\],\[data-anim-off\]\) :is\(\.hp-scene,\.hp-art\) \.hp-air\{stroke-dasharray:none!important\}/);
});

test('tile fan gets the accent fill while heating, a light fill in standby', () => {
  assert.match(src, /\.hp-art \.tint\{fill:currentColor;fill-opacity:\.065\}\.boiler\.heating \.hp-art \.tint\{color:var\(--accent\);fill-opacity:\.2\}/);
  assert.match(src, /\.hp-scene \.fan-box,\.hp-art \.fan-box\{fill:none;stroke:none\}/);
});
