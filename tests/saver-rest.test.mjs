// The screensaver follows the Animations setting: endless motion drained the battery of a wall tablet
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

const setup = (mode, on = true) => {
  const k = loadCard(), c = new k.AuraDomu(), attrs = new Set(), timers = [];
  c.config = {}; c.animMode = () => mode; c.saverOn = on; c.setIdle = v => { c.stopped = v; };
  const el = {toggleAttribute:(name, v) => { v ? attrs.add(name) : attrs.delete(name); }};
  c.$ = () => el;
  k.run('globalThis').setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; };
  k.run('globalThis').clearTimeout = () => {};
  return {k, c, attrs, timers};
};

test('stop without a touch: the screensaver moves first and rests after the same time', () => {
  const {c, attrs, timers} = setup('idle');
  c.restSaver();
  assert.equal(attrs.has('data-still'), false);
  assert.equal(timers.at(-1)[1], 120000);
  timers.at(-1)[0]();
  assert.equal(attrs.has('data-still'), true);
  assert.equal(c.stopped, true);
  c.saverOn = false; c.restSaver();
  assert.equal(attrs.has('data-still'), false, 'the next time it moves again');
});

test('always moves without an end, off is still at once', () => {
  const always = setup('on'); always.c.restSaver();
  assert.equal(always.attrs.size, 0); assert.equal(always.timers.length, 0);
  const off = setup('off'); off.c.restSaver();
  assert.equal(off.attrs.has('data-still'), true); assert.equal(off.timers.length, 0);
  assert.match(off.k.run('AURA_CSS'), /\.saver\[data-still\] :not\(\.saver-hint\)\{animation-play-state:paused!important\}/);
});
