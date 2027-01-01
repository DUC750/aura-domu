import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// the bottom menu covers the lowest 76 px (10 px gap + 66 px) above the safe area and has a higher z-index than the voice window
test('with the bottom menu the voice assistant window stands above the menu and never runs off the top', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const rule = src.match(/^\.aura\[data-nav=bottom\] \.voice-pop\{([^}]*)\}$/m)?.[1];
  assert.ok(rule, 'the voice window has its own place with the bottom menu');
  const bottom = Number(rule.match(/bottom:calc\((\d+)px \+ env\(safe-area-inset-bottom,0px\)\)/)?.[1]);
  assert.ok(bottom > 76, 'above the menu');
  const room = Number(rule.match(/max-height:calc\(\(100vh - var\(--header-height,0px\)\) \/ var\(--aura-zoom,1\) - (\d+)px - env\(safe-area-inset-bottom,0px\)\)/)?.[1]);
  assert.ok(room >= bottom, 'the height ends below the top of the screen');
  assert.match(src, /^\.aura\[data-nav=bottom\] \.voice-pop \.vp-reply\{min-height:0\}$/m, 'a long answer shrinks and scrolls');
  // the top and side menu keep the old place
  assert.match(src, /^\.voice-pop\{position:fixed;left:50%;bottom:calc\(22px \+/m);
});

test('with the bottom menu a short message ("Saved", "Tap again…") stands above the menu', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const bottom = Number(src.match(/^\.aura\[data-nav=bottom\] \.toast\{bottom:calc\((\d+)px \+ env\(safe-area-inset-bottom,0px\)\)\}$/m)?.[1]);
  assert.ok(bottom > 76, 'above the menu');
  // the top and side menu keep the old place
  assert.match(src, /^\.toast\{position:fixed;bottom:20px;/m);
});

test('while customising, a short message stands above the bar with Cancel and Done', () => {
  const c = cardWith(makeHass({language:'en', entities:[]})), toast = {style:{}}, slot = {offsetHeight:132}, $ = c.$.bind(c);
  c.$ = s => s === '.toast' ? toast : s === '#draft-slot' ? slot : $(s);
  c.toast('Saved');
  assert.equal(toast.style.translate,'0 -140px');
  slot.offsetHeight = 0;
  c.toast('Saved');
  assert.equal(toast.style.translate,'');
  clearTimeout(c.toastTimer);
});

test('on phones the header after scrolling is exactly as wide as the page', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const [,page,header] = src.match(/^  \.aura\{padding-inline:(\d+)px\}\.aura\[data-nav=top\]\[data-stuck\] \.top\{margin-inline:-(\d+)px/m);
  assert.equal(header,page);
});
