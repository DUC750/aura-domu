import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8');

test('#446 an added wide tile keeps the full row in every grid that takes added tiles',()=>{
  const rule = source.match(/:is\(([^)]*)\) > \.wide-tile\{grid-column:1 \/ -1\}/);
  assert.ok(rule,'full-row rule for wide tiles');
  const wide = rule[1].split(',').map(x=>x.trim().slice(1));
  const grids = [...source.matchAll(/^.*tabGridItems\(.*$|^ *\].*includeAdd:true.*$/gm)]
    .filter(([line])=>line.includes('includeAdd:true')).map(([line])=>line.match(/'([^']+)',\{includeAdd:true/)?.[1]);
  assert.ok(grids.includes('rooms') && grids.includes('wx-stats') && grids.includes('f1-grid'));
  for (const grid of grids) assert.ok(grid?.split(' ').some(name=>wide.includes(name)),`no full row in "${grid}"`);
});
