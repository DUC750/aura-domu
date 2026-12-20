import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';

const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('Weather header: line-art scene like the other tab headers (station, panel with the temperature, dashed links, ground lines)', () => {
  const {run} = loadCard();
  const svg = run(`weatherHeroScene('partlycloudy', false, {label:'7.1°'})`);
  assert.match(svg, /class="wx-scene illustration weather-scene"/);
  assert.match(svg, /preserveAspectRatio="xMaxYMax meet"/);
  assert.match(svg, /class="sun-core"/);
  assert.match(svg, /class="cloud-depth"/);
  assert.match(svg, /class="dash"/);
  assert.match(svg, /class="vane"/);
  assert.match(svg, /<text class="screen-text"[^>]*>7\.1°<\/text>/);
  assert.doesNotMatch(svg, /class="tree"|class="window"/, 'no stick trees or toy house');
});

test('Weather header: follows the weather (night, rain, snow, storm, fog, wind) and escapes the label', () => {
  const {run} = loadCard();
  const has = (cond, night, re) => assert.match(run(`weatherHeroScene(${JSON.stringify(cond)}, ${night}, {})`), re, cond);
  has('clear-night', true, /class="moon"/);
  has('clear-night', true, /class="star"/);
  has('rainy', false, /class="drop"/);
  has('snowy', false, /class="flake"/);
  has('lightning-rainy', false, /class="bolt"/);
  has('fog', false, /class="fogline"/);
  has('windy', false, /class="gust"/);
  assert.doesNotMatch(run(`weatherHeroScene('sunny', false, {})`), /class="cloud /);
  assert.match(run(`weatherHeroScene('cloudy', false, {label:'<b>x'})`), /&lt;b&gt;x/);
  assert.match(run(`weatherHeroScene('cloudy', false, {})`), /screen-text-line/, 'no label: a small icon on the screen');
});

test('Weather header: the Weather tab uses it with the illustrated-hero look; the Horizon screensaver keeps its landscape', () => {
  assert.match(src, /<div class="weather-hero illustrated-hero sizeable-hero" data-scene="weather" data-night="\$\{night\}">/);
  assert.match(src, /\$\{weatherHeroScene\(cond,night,\{label:deg\(a\.temperature\)\}\)\}/);
  assert.match(src, /weatherScene\(cond,night,tempC\)/);
  const {run} = loadCard();
  assert.match(run(`weatherScene('cloudy', false, 5)`), /class="tree"/);
});
