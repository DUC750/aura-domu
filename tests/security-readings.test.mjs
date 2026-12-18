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

test('Security distinguishes duplicate sensor labels without changing unique or custom labels', () => {
  const hass = makeHass({
    language:'de',
    areas:[{id:'basement',name:'Heizungskeller'},{id:'office',name:'Studio'}],
    devices:[
      {id:'heater',area:'basement',name:'Shelly Flood Heizung'},
      {id:'washer',area:'basement',name:'Shelly Flood Waschmaschine'},
      {id:'motion_a',area:'basement',name:'Hue Kellertür'},
      {id:'motion_b',area:'basement',name:'Hue Treppe'},
    ],
    entities:[
      {id:'binary_sensor.heater',device:'heater',name:'Überflutung',state:'on',attrs:{device_class:'moisture'}},
      {id:'binary_sensor.washer',device:'washer',name:'Überflutung',state:'unavailable',attrs:{device_class:'moisture'}},
      {id:'binary_sensor.office',area:'office',name:'Überflutung',state:'off',attrs:{device_class:'moisture'}},
      {id:'binary_sensor.motion_a',device:'motion_a',name:'Bewegung',state:'on',attrs:{device_class:'motion'}},
      {id:'binary_sensor.motion_b',device:'motion_b',name:'Bewegung',state:'off',attrs:{device_class:'motion'}},
    ],
  });
  const card = cardWith(hass,{});
  const html = {};
  card.$ = () => ({});
  card.setHTML = (key,value) => { html[key] = value; };
  card.renderSecurity();
  const names = () => [...Object.values(html).join('').matchAll(/class="entity-name">([^<]+)</g)].map(match=>match[1]);
  assert.ok(names().some(name=>name.includes('Shelly Flood Heizung')));
  assert.ok(names().some(name=>name.includes('Shelly Flood Waschmaschine')));
  assert.ok(names().some(name=>name.includes('Hue Kellertür')));
  assert.ok(names().some(name=>name.includes('Hue Treppe')));
  assert.ok(names().includes('Überflutung · Studio'));

  card.config = {security_page:{motion:[{entity:'binary_sensor.motion_a',name:'Treppe unten'},'binary_sensor.motion_b']}};
  card.invalidate();
  card.renderSecurity();
  assert.ok(names().includes('Treppe unten'));
});

test('Security and room view also disambiguate duplicate window, smoke and room sensor labels', () => {
  const hass = makeHass({
    language:'de',
    areas:[{id:'living',name:'Wohnzimmer'}],
    devices:[
      {id:'win_l',area:'living',name:'Fenster Links'},
      {id:'win_r',area:'living',name:'Fenster Rechts'},
      {id:'smoke_1',area:'living',name:'Rauchmelder Sofa'},
      {id:'smoke_2',area:'living',name:'Rauchmelder Esstisch'},
    ],
    entities:[
      {id:'binary_sensor.win_l',device:'win_l',name:'Fenster',state:'on',attrs:{device_class:'window'}},
      {id:'binary_sensor.win_r',device:'win_r',name:'Fenster',state:'off',attrs:{device_class:'window'}},
      {id:'binary_sensor.smoke_1',device:'smoke_1',name:'Rauch',state:'off',attrs:{device_class:'smoke'}},
      {id:'binary_sensor.smoke_2',device:'smoke_2',name:'Rauch',state:'off',attrs:{device_class:'smoke'}},
    ],
  });
  const card = cardWith(hass,{});
  const html = {};
  card.$ = () => ({});
  card.setHTML = (key,value) => { html[key] = value; };
  card.renderSecurity();
  const secNames = [...Object.values(html).join('').matchAll(/class="entity-name">([^<]+)</g)].map(m=>m[1]);
  assert.ok(secNames.some(n=>n.includes('Fenster Links')));
  assert.ok(secNames.some(n=>n.includes('Fenster Rechts')));
  assert.ok(secNames.some(n=>n.includes('Rauchmelder Sofa')));
  assert.ok(secNames.some(n=>n.includes('Rauchmelder Esstisch')));

  const room = card.getModel().rooms.find(r=>r.id === 'living');
  const roomSensors = card.roomTileSections(room).find(s=>s.id === 'sensors').items.map(i=>i.name);
  assert.ok(roomSensors.some(n=>n.includes('Fenster Links')));
  assert.ok(roomSensors.some(n=>n.includes('Fenster Rechts')));
  assert.ok(roomSensors.some(n=>n.includes('Rauchmelder Sofa')));
  assert.ok(roomSensors.some(n=>n.includes('Rauchmelder Esstisch')));
});
