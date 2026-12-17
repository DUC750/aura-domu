import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup(nested) {
  const {AuraDomu, run} = loadCard();
  const card = new AuraDomu();
  const hass = makeHass({entities:[
    {id:'sensor.grid', name:'Grid', state:'100', attrs:{device_class:'power', unit_of_measurement:'W'}},
    {id:'light.kitchen', name:'Kitchen'},
    {id:'light.hall', name:'Hall'},
  ]});
  card.config = {energy_page:{grid_power:'sensor.grid'}};
  card._hass = hass;
  card.applyLang();
  card.setPrefs(p => {
    p.entities['light.kitchen'] = {name:'Kitchen lamp'};
    p.entities['light.hall'] = {name:'Hall lamp'};
  });

  const scroller = nested ? {} : run('document.scrollingElement = {}');
  if (nested) card.getRootNode = () => ({host:scroller});
  const settingsHeight = 1200, rowHeight = 60, clientHeight = 500;
  let listHTML = '', height = settingsHeight, top = 0, replacements = 0;
  Object.defineProperties(scroller, {
    clientHeight: {value:clientHeight},
    scrollHeight: {get:() => height},
    scrollTop: {get:() => top, set:value => { top = Math.min(value, height - clientHeight); }},
  });
  const resize = next => {
    height = next;
    scroller.scrollTop = top;
  };
  const settings = {set innerHTML(value) {
    assert.match(value, /id="dev-list" class="dev-list"><\/div>/);
    replacements++;
    listHTML = '';
    resize(settingsHeight);
  }};
  const devices = {set innerHTML(value) {
    listHTML = value;
    resize(settingsHeight + rowHeight * (value.match(/class="dev-row"/g)?.length || 0));
  }};
  card.$ = sel => ({'#settings-body':settings, '#dev-list':devices})[sel] || null;
  card.renderPageScene = () => {};
  const render = () => {
    const model = card.getModel();
    card.renderSettings(model.rooms, model.rows);
  };
  card.queue = render;
  render();
  return {
    card, scroller, render,
    maxScroll: () => height - clientHeight,
    replacements: () => replacements,
    deviceList: () => listHTML,
    updatePower: value => {
      const state = {...hass.states['sensor.grid'], state:String(value)};
      card.hass = {...hass, states:{...hass.states, 'sensor.grid':state}};
      render();
    },
  };
}

for (const nested of [false, true]) {
  test(`Settings preserves scroll on repeated state updates in ${nested ? 'a shadow host' : 'the document'}`, () => {
    const {scroller, maxScroll, updatePower, render, replacements} = setup(nested);
    const bottom = maxScroll();
    scroller.scrollTop = bottom;
    for (const watts of [150, 200, 250]) {
      updatePower(watts);
      assert.equal(scroller.scrollTop, bottom);
    }
    assert.equal(replacements(), 4, 'each differing power reading replaces the settings body');

    // The user scrolls up slightly, still within the range that is temporarily removed.
    scroller.scrollTop = bottom - 30;
    updatePower(300);
    assert.equal(scroller.scrollTop, bottom - 30);
    render();
    assert.equal(replacements(), 5, 'identical HTML leaves the settings body in place');
    assert.equal(scroller.scrollTop, bottom - 30);
  });
}

test('Settings restores at most the new scroll range when the device list shrinks', () => {
  const {card, scroller, maxScroll, updatePower, deviceList} = setup(false);
  const bottom = maxScroll();
  assert.match(deviceList(), /Kitchen lamp/);
  assert.match(deviceList(), /Hall lamp/);
  scroller.scrollTop = bottom;

  card.devQuery = 'kitchen';
  updatePower(150);
  assert.match(deviceList(), /Kitchen lamp/);
  assert.doesNotMatch(deviceList(), /Hall lamp/);
  assert.ok(maxScroll() < bottom);
  assert.equal(scroller.scrollTop, maxScroll());
});
