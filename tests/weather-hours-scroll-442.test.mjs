import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup() {
  const card = cardWith(makeHass({language:'en',entities:[]}));
  card.shadowRoot = {activeElement:null};
  const strip = () => ({scrollLeft:0, dataset:{}, matches:()=>false, focus() { card.shadowRoot.activeElement = this; }});
  const dom = {hours:strip()};
  const body = {
    contains:el=>el === dom.hours, querySelector:s=>s === '.hours' ? dom.hours : null, querySelectorAll:()=>[],
    set innerHTML(html) { dom.hours = html.includes('hours') ? strip() : null; card.shadowRoot.activeElement = null; },
  };
  card.$ = () => body;
  return {card,dom};
}

test('Hourly forecast keeps its scroll position and focus when the weather updates', () => {
  const {card,dom} = setup();
  dom.hours.scrollLeft = 300;
  dom.hours.focus();
  const before = dom.hours;
  card.setHTML('#weather-body','hours, 55 %');
  assert.notEqual(dom.hours,before);
  assert.equal(dom.hours.scrollLeft,300);
  assert.equal(card.shadowRoot.activeElement,dom.hours);
});

test('Hourly forecast does not take the focus, and may disappear', () => {
  const {card,dom} = setup();
  dom.hours.scrollLeft = 300;
  card.setHTML('#weather-body','hours, 55 %');
  assert.equal(card.shadowRoot.activeElement,null);
  dom.hours.focus();
  card.setHTML('#weather-body','no forecast');
  assert.equal(dom.hours,null);
});
