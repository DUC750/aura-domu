import test from 'node:test';
import assert from 'node:assert/strict';
import {languages} from '../scripts/i18n.mjs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const binId = 'binary_sensor.roomba_bin_full';
const roomba = {type:'vacuum', name:'Roomba', entity:'vacuum.roomba', battery:'sensor.roomba_battery', bin_full:binId};
const secondVacuum = {type:'vacuum', name:'Roborock', entity:'vacuum.roborock'};
const config = {rooms:[{id:'landing', name:'Landing', devices:[roomba,secondVacuum]}]};

function setup(language) {
  const hass = makeHass({language,entities:[
    {id:roomba.entity, platform:'roomba', state:'docked', attrs:{status:'Charging', supported_features:8192 + 16}},
    {id:roomba.battery, state:'100', attrs:{unit_of_measurement:'%'}},
    {id:binId, state:'off'},
    {id:secondVacuum.entity, platform:'roborock', state:'cleaning', attrs:{
      status:'Edge <cleaning> & mop', battery_level:67, fan_speed:'Turbo', supported_features:4 + 16,
    }},
  ]});
  const card = cardWith(hass, config);
  let html;
  card.ui.area = 'landing';
  card.setHTML = (selector,value) => { if (selector === '#room-body') html = value; };
  function render() {
    card.renderRoom(card.getModel().rooms);
    return html.match(/<article class="tile[^"]*">[\s\S]*?<\/article>/g);
  }
  function update(id, change) {
    const current = card._hass;
    card.hass = {...current, states:{...current.states,[id]:{...current.states[id],...change}}};
  }
  return {card,render,update};
}

test('localizes known status attributes while keeping the main state, battery and controls', () => {
  for (const [language,docked,statusLabel,translations] of [
    ['pl','W stacji','Stan',['Ładowanie','Sprząta','Wraca','Błąd']],
    ['de','In der Ladestation','Status',['Lädt','Reinigt','Kehrt zurück','Fehler']],
    ['en','Docked','Status',['Charging','Cleaning','Returning','Error']],
  ]) {
    const {card,render,update} = setup(language);
    for (const [index,status] of ['Charging',' CLEANING ','Returning','Error'].entries()) {
      update(roomba.entity,{attributes:{...card._hass.states[roomba.entity].attributes,status}});
      const [html] = render();
      assert.ok(html.includes(`<span>${statusLabel}</span><b>${translations[index]}</b>`));
      assert.ok(html.includes(`<span class="big-value">${docked}</span>`));
      assert.match(html, /<b>100\s*%<\/b>/);
      assert.match(html, /data-cmd="start" data-id="vacuum\.roomba"\s*>/);
      assert.match(html, /data-cmd="return_to_base" data-id="vacuum\.roomba" disabled/);
    }
    update(roomba.entity,{attributes:{...card._hass.states[roomba.entity].attributes,status:'docked'}});
    assert.ok(!render()[0].includes(`<span>${statusLabel}</span>`));
  }
});

test('preserves unknown status text and supports legacy vacuum cards without bin_full', () => {
  const {card,render,update} = setup('en');
  update(binId,{state:'on'});
  const [roombaHTML,legacy] = render();
  assert.match(roombaHTML, /<small class="warn">Dustbin full<\/small>/);
  assert.match(legacy, /<span>Status<\/span><b>Edge &lt;cleaning&gt; &amp; mop<\/b>/);
  assert.match(legacy, /<span class="big-value">Cleaning<\/span>/);
  assert.match(legacy, /<span>Suction<\/span><b>Turbo<\/b>/);
  assert.match(legacy, /data-cmd="pause" data-id="vacuum\.roborock"\s*>/);
  assert.match(legacy, /data-cmd="return_to_base" data-id="vacuum\.roborock"\s*>/);
  assert.doesNotMatch(legacy, /class="warn"/);

  update(secondVacuum.entity,{attributes:{...card._hass.states[secondVacuum.entity].attributes,status:'constructor'}});
  assert.match(render()[1], /<span>Status<\/span><b>constructor<\/b>/);
});

test('shows the translated bin warning only when the mapped binary sensor is on', () => {
  const {card,render,update} = setup('de');
  for (const state of ['off','on','off','unknown','unavailable']) {
    update(binId,{state});
    const [html] = render();
    if (state === 'on') assert.match(html, /<small class="warn">Staubbehälter voll<\/small>/);
    else assert.doesNotMatch(html, /class="warn"/, state);
  }
  const hass = card._hass;
  const states = {...hass.states};
  delete states[binId];
  card.hass = {...hass,states};
  assert.doesNotMatch(render()[0], /class="warn"/);
});

test('every external dictionary supplies the vacuum status and full-bin translations', () => {
  for (const [language,{strings}] of Object.entries(languages())) {
    for (const key of ['Ładowanie','Sprząta','Wraca','Błąd','W stacji','Bezczynne','Wstrzymane','Kosz pełny']) {
      assert.ok(strings[key]?.trim(), `${language}: ${key}`);
    }
  }
});
