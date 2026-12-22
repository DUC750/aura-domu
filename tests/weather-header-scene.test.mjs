import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';

const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const scene = (cond, night = false, o = '{}') => loadCard().run(`weatherHeroScene(${JSON.stringify(cond)}, ${night}, ${o})`);

test('Weather header: drawn like the other header pictures (solid sun, shaded cloud, station, barometer, thermometer)', () => {
  const svg = scene('partlycloudy');
  assert.match(svg, /class="wx-scene illustration weather-scene"/);
  assert.match(svg, /class="wx-rays"/);
  assert.match(svg, /class="wx-shade"/);
  assert.match(svg, /class="vane"/);
  assert.match(svg, /class="wx-ticks"/);
  assert.match(svg, /class="wx-mercury"/);
  assert.doesNotMatch(svg, /class="tree"|class="window"/, 'no stick trees or toy house');
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('Weather header: follows the weather and day or night', () => {
  for (const [cond, night, re] of [['clear-night',true,/class="wx-moon"/],['clear-night',true,/class="star"/],['rainy',false,/wx-drop/],['snowy',false,/wx-snow/],['hail',false,/wx-hail/],
    ['lightning-rainy',false,/wx-bolt/],['fog',false,/wx-fog/],['windy',false,/wx-gust/],['cloudy',false,/wx-edge/],['exceptional',false,/wx-rays/]]) {
    const svg = scene(cond, night);
    assert.match(svg, re, cond);
    assert.doesNotMatch(svg, /NaN|undefined/, cond);
  }
  assert.doesNotMatch(scene('sunny'), /wx-edge/, 'no big cloud in a clear sky');
  assert.doesNotMatch(scene('cloudy'), /wx-rays|wx-moon/);
});

test('Weather header: the thermometer has a scale in °C or °F and shows the real temperature', () => {
  const top = o => Number(scene('sunny', false, o).match(/class="wx-mercury" d="M548 ([\d.]+)V/)[1]);
  assert.ok(top('{temp:30}') < top('{temp:5}'), 'warmer = higher');
  assert.equal(top('{temp:90}'), top('{temp:40}'));
  const mark = o => Number(scene('sunny', false, o).match(/class="wx-mark" d="M531 ([\d.]+)l/)[1]);
  for (const o of ['{temp:7.1}', '{temp:-60}', `{temp:45,unit:'°F'}`]) assert.equal(mark(o), top(o), 'the triangle points at the top of the column');
  assert.doesNotMatch(scene('sunny', false, '{}'), /wx-mark/, 'no reading, no triangle');
  assert.equal(top('{temp:-60}'), top('{temp:-20}'));
  assert.equal(top(`{temp:50,unit:'°F'}`), top('{temp:10}'), 'middle of both scales');
  const c = scene('sunny', false, `{temp:7.1,unit:'°C'}`), fh = scene('sunny', false, `{temp:45,unit:'°F'}`);
  assert.match(c, />40<\/text>.*>20<\/text>.*>0<\/text>.*>°C<\/text>/s);
  assert.match(fh, />100<\/text>.*>75<\/text>.*>50<\/text>.*>25<\/text>.*>°F<\/text>/s);
  assert.match(src, /weatherHeroScene\(cond,night,\{temp:a\.temperature == null \? NaN : Number\(a\.temperature\),unit,wind:a\.wind_bearing == null/);
});

test('Weather header: the dial is a wind compass with degrees, and a barometer without a wind direction', () => {
  const south = scene('sunny', false, '{wind:172.9}');
  assert.match(south, /class="wx-wind" style="transform:rotate\(352\.9deg\)/, 'points where the wind blows to, like the Wind tile');
  assert.match(south, />173°<\/text>/);
  assert.match(south, />N<\/text>.*>E<\/text>.*>S<\/text>.*>W<\/text>/s, 'Polish names are whole words: N E S W on the dial');
  assert.match(scene('sunny', false, '{wind:359.8}'), />0°<\/text>/);
  const needle = o => scene('sunny', false, o).match(/class="wx-needle" d="([^"]+)"/)[1];
  assert.doesNotMatch(south, /wx-needle/);
  assert.notEqual(needle('{hpa:980}'), needle('{hpa:1030}'));
  assert.equal(needle('{hpa:700}'), needle('{hpa:960}'));
  assert.equal(needle('{wind:NaN,hpa:NaN}'), needle('{hpa:1010}'), 'nothing known: needle in the middle');
  assert.match(src, /hpa:a\.pressure == null \? NaN : Number\(a\.pressure\) \* \(PRESSURE_HPA\[a\.pressure_unit\] \|\| 1\)/);
});

test('Weather header: only the Weather tab uses it; the Horizon screensaver keeps its landscape', () => {
  assert.match(src, /<div class="weather-hero illustrated-hero sizeable-hero" data-scene="weather" data-night="\$\{night\}">/);
  assert.match(src, /weatherScene\(cond,night,tempC\)/);
  assert.match(loadCard().run(`weatherScene('cloudy', false, 5)`), /class="tree"/);
});
