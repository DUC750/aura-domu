// #504: the times under a live chart need more room with the 12-hour clock
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#504: longer times are thinned out earlier; old charts stay as they are', () => {
  const c = cardWith(makeHass({language:'en', entities:[]})), H = 36e5, end = Date.UTC(2027,0,1,12);
  const fit = (hours,h12,step = 5) => { c.hour12 = () => h12; return c.historyPlot({points:[1,2,3],start:end - hours * H,end,step},false,'W').match(/class="history-times([^"]*)"/)[1].trim(); };
  assert.equal(fit(3,true),'fit-180');
  assert.equal(fit(3,false),'fit-120');
  assert.equal(fit(1,true),'fit-120');
  assert.equal(fit(24,true,null),'');
});

test('#507: a 24-hour chart keeps two times on a narrow phone, with both clocks', () => {
  const c = cardWith(makeHass({language:'en', entities:[]})), H = 36e5, end = Date.UTC(2027,0,1,12);
  const fit = (hours,h12,step) => { c.hour12 = () => h12; return c.historyPlot({points:[1,2,3],start:end - hours * H,end,step},false,'W').match(/class="history-times([^"]*)"/)[1].trim(); };
  for (const h12 of [true,false]) assert.equal(fit(24,h12,60),'');
  assert.equal(fit(1,false,5),'');
  // four times in an hour with minutes and "pm" still need the room
  assert.equal(fit(1,true,5),'fit-120');
});
