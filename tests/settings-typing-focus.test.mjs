import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// A friend's report (2026-12-21): typing in Settings → Devices in Aura, the screen "blinked" and the cursor jumped away.
// A live value elsewhere in the house redrew all of Settings and the search field lost focus.
const hass = () => makeHass({entities:[{id:'sensor.power',state:'512',attrs:{unit_of_measurement:'W',device_class:'power'}}]});

// fake focused element: answers `matches` for one part of a selector list, like a real <input type="search">
const field = (part, inside = true) => ({part, inside, matches:s=>s.split(',').map(x=>x.trim()).includes(part)});

function setup(focused) {
  const c = cardWith(hass(), {});
  let bodies = 0, lists = 0;
  c.renderDevList = () => lists++;
  c.setHTML = selector => { if (selector === '#settings-body') bodies++; };
  const $ = c.$.bind(c);
  c.$ = sel => sel === '#settings-body' ? {contains:el=>!!el?.inside} : $(sel);
  c.shadowRoot.activeElement = focused;
  return {c, counts:() => ({bodies, lists})};
}

for (const part of ['input[type="search"]', 'input[type="text"]', 'input:not([type])', 'textarea', 'input[type="number"]']) {
  test(`Settings are not redrawn while a ${part} in Settings has focus; the device list still refreshes`, () => {
    const {c, counts} = setup(field(part));
    c.renderSettings([], []);
    assert.deepEqual(counts(), {bodies:0, lists:1});
    assert.equal(c.peakSettingsPending, true);
  });
}

test('after leaving the field, Settings are redrawn with the new values', () => {
  const {c, counts} = setup(field('input[type="search"]'));
  c.renderSettings([], []);
  assert.equal(counts().bodies, 0);
  let queued = 0;
  c.queue = () => queued++;
  // focusout handler from the card (same condition as in connectedCallback)
  const handler = ev => { if (c.peakSettingsPending && ev.target.matches?.('textarea, input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="email"], input[type="url"], [data-peak-field]')) { c.peakSettingsPending = false; c.queue(); } };
  handler({target:field('input[type="search"]')});
  assert.equal(queued, 1);
  c.shadowRoot.activeElement = null;
  c.renderSettings([], []);
  assert.equal(counts().bodies, 1);
});

test('checkboxes, sliders and buttons do not hold back the redraw', () => {
  for (const part of ['input[type="checkbox"]', 'input[type="range"]', 'button']) {
    const {c, counts} = setup(field(part));
    c.renderSettings([], []);
    assert.equal(counts().bodies, 1, part);
  }
});

test('a focused text field outside Settings does not hold back the Settings redraw', () => {
  const {c, counts} = setup(field('input[type="search"]', false));
  c.renderSettings([], []);
  assert.equal(counts().bodies, 1);
});

test('the card source holds the selector list and the focusout handler uses it', async () => {
  const {readFileSync} = await import('node:fs');
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /const SETTINGS_TYPING = 'textarea, input:not\(\[type\]\), input\[type="text"\], input\[type="search"\], input\[type="number"\], input\[type="email"\], input\[type="url"\], \[data-peak-field\], \.bins-time';/);
  assert.match(src, /this\.peakSettingsPending && ev\.target\.matches\?\.\(SETTINGS_TYPING\)\) \{ this\.peakSettingsPending = false; this\.queue\(\); \}/);
});
