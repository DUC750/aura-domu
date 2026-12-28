// Screenshots: the check for a ready header picture also knows the live heating picture (an SVG while it heats)
import test from 'node:test';
import assert from 'node:assert/strict';
import {headerPicturesReady} from '../scripts/header-pictures.mjs';

async function ready(elements, broken = false) {
  const old = {document: globalThis.document, Image: globalThis.Image};
  globalThis.document = {querySelectorAll: () => elements};
  globalThis.Image = class { localName = 'img'; isConnected = false; async decode() { if (broken) throw new Error('404'); } };
  try { return await headerPicturesReady(true, 1); } finally { Object.assign(globalThis, old); }
}
const live = (visible, cls = '.heat-live') => ({
  localName: 'svg', matches: s => s.split(', ').includes(cls), getClientRects: () => visible ? [{}] : [],
  querySelector: () => ({href: {baseVal: 'header.webp'}}),
});

test('the live heating picture counts as the header picture', async () => {
  assert.equal(await ready([live(true)]), '');
  assert.equal(await ready([live(true, '.scene-live')]), '');
});
test('no visible picture, or a live picture that does not load, is still a problem', async () => {
  assert.equal(await ready([live(false)]), 'no header picture on the page');
  assert.equal(await ready([live(true)], true), 'header picture could not be decoded');
});
