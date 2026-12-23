// #372: washer, dryer, dishwasher, coffee machine and robot vacuum each have their own small icon
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

const KINDS = {washer:'washer', dryer:'dryer', dishwasher:'dishwasher', coffee:'coffeemaker', vacuum:'vacuum'};

test('every appliance has its own icon with an accent line', () => {
  const {run} = loadCard();
  const drawn = Object.entries(KINDS).map(([type, glyph]) => {
    assert.equal(run(`deviceGlyph[${JSON.stringify(type)}]`), glyph, type);
    const svg = run(`icon(${JSON.stringify(glyph)})`);
    assert.equal((svg.match(/<path/g) || []).length, 2, type);
    assert.match(svg, /stroke:var\(--hot\)/, type);
    return svg;
  });
  assert.equal(new Set(drawn).size, drawn.length);
});

test('other icons stay as they were, one line in one colour', () => {
  const {run} = loadCard();
  for (const key of ['wash', 'coffee', 'fire', 'fan', 'no-such-icon', 'constructor'])
    assert.doesNotMatch(run(`icon(${JSON.stringify(key)})`), /--hot/, key);
});
