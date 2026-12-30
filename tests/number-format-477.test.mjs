// #477: numbers follow the number format of the Home Assistant profile
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('the format of the profile wins over the language, "language" keeps the language of Aura', () => {
  const {run} = loadCard();
  run('setLang')('en');
  const show = f => { run('setNumberFormat')(f); return run('format')(1234.5, 'W'); };
  const plain = s => s.replace(/[\u00a0\u202f]/g, ' ');
  assert.equal(plain(show(undefined)), '1,234.5 W');
  assert.equal(plain(show('decimal_comma')), '1.234,5 W');
  assert.equal(plain(show('space_comma')), '1 234,5 W');
  assert.equal(plain(show('quote_decimal')).replace('’', "'"), "1'234.5 W");
  assert.equal(plain(show('none')), '1234.5 W');
  assert.equal(plain(show('language')), '1,234.5 W');
  assert.equal(plain(show('something_new')), '1,234.5 W');
  run('setNumberFormat')('decimal_comma');
  assert.equal(run('decSep')(), ',');
  run('setLang')('pl');
  run('setNumberFormat')('comma_decimal');
  assert.equal(plain(run('format')(21.6, '°C')).replace(' ', ''), '21.6°C');
});
