import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('#286 date and number formatters are created once per locale and options', () => {
  const made = src.match(/new Intl\.(DateTimeFormat|NumberFormat)\(/g) || [];
  // only the two start-up formatters before the cache helpers exist
  assert.equal(made.length, 2);
  assert.match(src, /const fmtCache = new Map\(\);/);
  assert.match(src, /binDate\(k,opts\) \{[^\n]*dtf\(loc\(\),\{\.\.\.opts,timeZone:'UTC'\}\)/);
  assert.doesNotMatch(src, /toLocaleDateString\(loc\(\)/);
});

test('#286 cached formatter gives the same text and keeps time zones apart', () => {
  const start = src.indexOf('const fmtCache'), end = src.indexOf('\n', src.indexOf('const dtf'));
  const {dtf, nf, fmtCache} = new Function(src.slice(start, end) + '\nreturn {dtf, nf, fmtCache};')();
  const at = Date.UTC(2026, 11, 17, 12);
  const a = dtf('pl-PL', {hour: '2-digit', timeZone: 'Europe/Warsaw'});
  assert.equal(dtf('pl-PL', {hour: '2-digit', timeZone: 'Europe/Warsaw'}), a);
  assert.notEqual(dtf('pl-PL', {hour: '2-digit', timeZone: 'UTC'}), a);
  assert.equal(a.format(at), new Intl.DateTimeFormat('pl-PL', {hour: '2-digit', timeZone: 'Europe/Warsaw'}).format(at));
  assert.equal(nf('de-DE', {maximumFractionDigits: 1}).format(1.25), '1,3');
  assert.equal(fmtCache.size, 3);
});
