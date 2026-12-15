// #32: nagłówek sekcji okien w Ochronie zależy od device_class czujników (same okna, same drzwi, oba)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const render = classes => {
  const entities = classes.map((dc,i)=>({id:`binary_sensor.s${i}`,state:'off',attrs:{device_class:dc}}));
  const card = cardWith(makeHass({entities}),{security_page:{windows:entities.map(e=>e.id)},language:'en'});
  const html = {};
  card.secHero = () => 'large';
  card.$ = () => ({});
  card.setHTML = (key,value) => { html[key] = value; };
  card.renderSecurity();
  return Object.values(html).join('');
};

test('heading distinguishes windows, doors, mixed groups and generic opening sensors', () => {
  assert.match(render(['window','window']), />Windows</);
  assert.match(render(['door','garage_door']), /Doors</);
  assert.doesNotMatch(render(['door','garage_door']), /Doors and windows/);
  assert.match(render(['door','window']), /Doors and windows</);
  assert.match(render(['opening']), />Sensors</);
  assert.doesNotMatch(render(['opening']), /Windows/);
});
