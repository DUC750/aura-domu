// #430: the house in the energy flow has its own text, so the name of the Home tab stays as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';

const dir = new URL('../i18n/', import.meta.url);
const strings = Object.fromEntries(readdirSync(dir).filter(f => /^[a-z]{2}\.json$/.test(f)).map(f => [f.slice(0, 2), JSON.parse(readFileSync(new URL(f, dir), 'utf8')).strings]));

test('#430: every language has a word for the house, and the Home tab keeps its name', () => {
  for (const [lang, s] of Object.entries(strings)) assert.ok(s['Dom jako budynek'], lang);
  assert.equal(strings.es['Dom jako budynek'], 'Hogar');
  assert.equal(strings.es.Dom, 'Inicio');
});

test('#430: the technical text never shows up in Polish or English', () => {
  const {run} = loadCard();
  run(`setLang('pl')`); assert.equal(run('houseText()'), 'Dom');
  run(`setLang('en')`); assert.equal(run('houseText()'), 'Home');
});
