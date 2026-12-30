// #469: the reminder time is saved once, after typing, and not after the first valid digit
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const make = () => { const c = cardWith(makeHass({entities:[]}), {}), saved = []; c.queue = () => {};
  const real = c.setPrefs.bind(c); c.setPrefs = f => { real(f); saved.push(c.uiPrefs().notice_bins_at); }; return {c, saved}; };
const wait = ms => new Promise(r => setTimeout(r, ms));

test('digits typed one after another are saved once with the whole time', async () => {
  const {c, saved} = make();
  for (const v of ['02:00', '20:00', '20:04', '20:45']) c.saveBinsTime(v, 30);
  assert.deepEqual(saved, []);
  await wait(80);
  assert.deepEqual(saved, ['20:45']);
});

test('leaving the field saves at once and not a second time later', async () => {
  const {c, saved} = make();
  c.saveBinsTime('20:45', 30);
  c.saveBinsTime('20:45');
  assert.deepEqual(saved, ['20:45']);
  await wait(80);
  assert.deepEqual(saved, ['20:45']);
});

test('an unfinished time is not saved and Settings are not redrawn under the field', async () => {
  const {c, saved} = make();
  c.saveBinsTime('20:45', 30); c.saveBinsTime('', 30);
  await wait(80);
  assert.deepEqual(saved, []);
  assert.match(readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8'), /const SETTINGS_TYPING = '[^\n]*\.bins-time'/);
});
