import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// kreska przed datą ma kolor (--signal) tylko na Pulpicie; w nagłówkach zakładek była niewidoczna i odsuwała podpis od liczby pod nim
test('kreska przed podpisem jest tylko na Pulpicie, podpisy nagłówków zakładek stoją równo z liczbą', () => {
  const src = readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8');
  assert.equal(src.split('.date::before{').length - 1,2);
  assert.equal(src.split('.stage .date::before{').length - 1,2);
});
