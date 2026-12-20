import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('Ustawienia → Zakładki w menu: siatka i wiersze mieszczą .toggle na wąskich ekranach', () => {
  assert.match(src, /@media\(max-width:700px\)\{\.tab-toggles\{grid-template-columns:minmax\(0,1fr\)\}\}/);
  assert.match(src, /#settings \.tile :is\(\.card-list,\.tab-toggles\) \.f1-row\{min-width:0;box-sizing:border-box\}/);
  assert.match(src, /#settings \.tile :is\(\.card-list,\.tab-toggles\) \.f1-row :is\(b,small\)\{overflow-wrap:anywhere\}/);
  assert.match(src, /#settings \.tile :is\(\.tab-toggles,\.card-list\) \.f1-row\{gap:6px;padding:9px 10px\}/);
  assert.match(src, /#settings \.tile :is\(\.tab-toggles,\.card-list\) \.f1-row :is\(\.round,\.toggle\)\{width:32px;height:32px;font-size:12px\}/);
});
