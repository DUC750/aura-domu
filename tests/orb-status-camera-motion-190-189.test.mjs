import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('Czujnik stanu kuli (#190 cz. 1): OK / WARNING / ERROR zmieniają kolor, podpis i szczegóły po stuknięciu', () => {
  const h = makeHass({
    entities:[
      {id:'light.salon', name:'Lampa', state:'on'},
      {id:'sensor.home_status', name:'Stan domu', state:'OK', attrs:{message:'Wszystko w normie', details:'Brak błędów w systemie'}},
    ],
  });
  const c = cardWith(h);
  c.queue = () => {};

  // bez wyboru w Ustawieniach nic się nie zmienia
  c.overview(c.getModel().rows, c.getModel().rooms);
  assert.equal(c.snapshot.orbStatus, null);

  // wybór czujnika w Ustawieniach (ui.orb_status_entity, bez YAML)
  c.setPrefs(q=>{ q.ui.orb_status_entity = 'sensor.home_status'; });
  c.overview(c.getModel().rows, c.getModel().rooms);
  assert.equal(c.snapshot.hue, 152);
  assert.equal(c.snapshot.mood, 'calm');
  assert.equal(c.snapshot.caption, 'Wszystko w normie');
  assert.equal(c.snapshot.orbStatus.text, 'Brak błędów w systemie');

  // WARNING
  h.states['sensor.home_status'] = {entity_id:'sensor.home_status', state:'WARNING', attributes:{friendly_name:'Stan domu'}};
  c.model = null;
  c.overview(c.getModel().rows, c.getModel().rooms);
  assert.equal(c.snapshot.hue, 38);
  assert.equal(c.snapshot.mood, 'active');

  // ERROR + kliknięcie kuli
  h.states['sensor.home_status'] = {entity_id:'sensor.home_status', state:'ERROR', attributes:{friendly_name:'Stan domu', summary:'Awaria pieca'}};
  c.model = null;
  c.overview(c.getModel().rows, c.getModel().rooms);
  assert.equal(c.snapshot.hue, 6);
  assert.equal(c.snapshot.mood, 'alert');
  assert.equal(c.snapshot.caption, 'Awaria pieca');

  let shown = null;
  c.showEvent = e => { shown = e; };
  const orbBtn = {dataset:{act:'orb'}, closest: sel => sel === 'button' ? orbBtn : null};
  c.click({target:orbBtn, preventDefault(){}, stopPropagation(){}});
  assert.equal(shown.title, 'Stan domu');
  assert.equal(shown.text, 'Awaria pieca');
  assert.equal(shown.kind, 'alert');
});

test('Dzisiejszy ruch z kamer (#189 pkt 2): wykrywanie źródeł, lista zdarzeń z godziną i tryb Dostosuj', () => {
  const now = Date.now();
  const h = makeHass({
    areas:[{id:'ogrod', name:'Ogród'}],
    entities:[
      {id:'camera.ogrod', name:'Kamera ogród', area:'ogrod', state:'idle', attrs:{entity_picture:'/local/cam.jpg'}},
      {id:'binary_sensor.ogrod_ruch', name:'Ogród ruch', area:'ogrod', state:'on', attrs:{device_class:'motion'}},
    ],
  });
  const c = cardWith(h, {rooms:[{id:'ogrod', name:'Ogród', cameras:['camera.ogrod']}]});
  c.queue = () => {};

  const sources = c.cameraMotionSources();
  assert.equal(sources.length, 1);
  assert.equal(sources[0].sensorId, 'binary_sensor.ogrod_ruch');
  assert.equal(sources[0].cameraId, 'camera.ogrod');

  // brak ruchu (cache puste)
  c.camMotionData = {key:'', day:c.dayKey(now), connection:h.connection, at:now, events:[]};
  const emptyHtml = c.renderCameraMotionToday(sources);
  assert.match(emptyHtml, /Dziś bez wykrytego ruchu/);

  // zdarzenie z historią
  c.camMotionData = {key:'', day:c.dayKey(now), connection:h.connection, at:now, events:[{at:now - 600e3, ...sources[0]}]};
  const html = c.renderCameraMotionToday(sources);
  assert.match(html, /Kamera ogród/);
  assert.match(html, /cam\.jpg/);
  assert.match(html, /Ruch/);

  // sekcja w Ochronie i tryb Dostosuj (sec-toggle)
  const out = {};
  c.setHTML = (k, v) => { out[k] = v; };
  c.ui.page = 'security';
  c.renderSecurity();
  assert.match(out['#security-body'] + out['#security-rest'], /data-sec="motion_today"/);
  const secBtn = (act, val) => ({dataset:{act, val}, closest: sel => sel === 'button' ? {dataset:{act, val}} : null});
  c.click({target:secBtn('sec-toggle', 'motion_today'), preventDefault(){}, stopPropagation(){}});
  c.renderSecurity();
  assert.doesNotMatch(out['#security-body'] + out['#security-rest'], /data-sec="motion_today"/);
});
