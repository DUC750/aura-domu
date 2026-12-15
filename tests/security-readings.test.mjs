import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const render = (states, config, mode = 'large') => {
  const entities = Object.entries(states).map(([id,state])=>({id,state,...((config.windows || []).includes(id) ? {attrs:{device_class:'window'}} : {})}));
  const card = cardWith(makeHass({entities}),{security_page:config,language:'en'});
  const html = {};
  card.secHero = () => mode;
  card.$ = () => ({});
  card.setHTML = (key,value) => { html[key] = value; };
  card.renderSecurity();
  return html['#security-body'];
};

test('the illustration distinguishes open and closed windows from unknown and unavailable readings', () => {
  const config = {windows:['binary_sensor.a','binary_sensor.b']};
  const home = (a,b)=>render({'binary_sensor.a':a,'binary_sensor.b':b},config);
  assert.match(home('off','off'),/Windows closed/);
  const unavailable = home('unknown','unavailable');
  assert.match(unavailable,/Incomplete data/);
  assert.match(unavailable,/Unknown readings: 1/);
  assert.match(unavailable,/Unavailable readings: 1/);
  assert.doesNotMatch(unavailable,/Windows closed|All good/);
  assert.match(home('off','unknown'),/No window readings/);
  assert.match(home('on','unknown'),/Open: 1\/2/);
});

test('unknown, unavailable and absent locks or gates never confirm that entrances are locked', () => {
  const config = {locks:['lock.front','cover.gate'],guard:'select.guard'};
  const home = (front,gate)=>render({'lock.front':front,'cover.gate':gate,'select.guard':'Home'},config);
  assert.match(home('locked','closed'),/data-val="locks">.*Closed/);
  for (const gate of ['closing','unavailable','unknown']) {
    const html = home('locked',gate);
    assert.match(html,/Incomplete data/);
    assert.doesNotMatch(html,/>Locked<|All good/);
  }
  assert.match(home('unlocked','closed'),/Unlocked: 1/);
  assert.match(home('locked','open'),/data-val="locks">.*Open: 1/);
  assert.doesNotMatch(render({'lock.front':'locked'},config),/>Locked<|All good/);
});

test('hidden illustration shares the status and empty or missing safety sensors never report all good', () => {
  const config = {motion:['binary_sensor.motion'], leaks:['binary_sensor.water'], alarm:'alarm_control_panel.home'};
  const html = render({'binary_sensor.motion':'unknown','binary_sensor.water':'unavailable','alarm_control_panel.home':'disarmed'},config,'hidden');
  assert.match(html,/Incomplete data.*Unknown readings: 1.*Unavailable readings: 1/);
  assert.doesNotMatch(html,/All good/);
  assert.match(render({},{}),/No security sensors configured/);
});

test('Home does not show Locked if a configured entrance is absent', () => {
  const hass = makeHass({entities:[{id:'lock.front',state:'locked'}]});
  const card = cardWith(hass,{security_page:{locks:['lock.front','cover.gate']},language:'en',overview:['security']});
  const html = card.overview(card.getModel().rows,[]);
  assert.match(html,/Incomplete data/);
  assert.doesNotMatch(html,/<span class="value">Locked/);
});

test('Home includes missing configured window sensors in the assessment', () => {
  const hass = makeHass({entities:[{id:'binary_sensor.a',state:'off',attrs:{device_class:'window'}}]});
  const card = cardWith(hass,{security_page:{windows:['binary_sensor.a','binary_sensor.b']},language:'en',overview:['security']});
  const html = card.overview(card.getModel().rows,[]);
  assert.match(html,/No window readings/);
  assert.doesNotMatch(html,/Windows closed/);
});
