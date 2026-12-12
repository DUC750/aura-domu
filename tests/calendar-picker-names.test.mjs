import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function calendarFixture() {
  const names = ['PostNL','DHL','DPD','GLS','UPS','Budbee','Trunkrs','GOFO Express','Dragonfly','Cainiao','Parcel Aggregator','Afvalwijzer','Workday Sensor','Family','Office','Holidays'];
  const devices = names.map((name,i)=>({name,id:'dev'+i}));
  const entities = names.map((name,i)=>({id:'calendar.c'+i,device:'dev'+i,platform:i===11?'waste':i===12?'workday':'demo',name:i<11?name+' Bezorgingen':i<13?name+' Kalender':name}));
  const hass = makeHass({devices,entities});
  entities.forEach(({id},i)=>{ hass.entities[id].original_name = i<11?'Bezorgingen':i<13?'Kalender':names[i]; });
  return hass;
}

for (const key of ['calendars','bins_calendar']) {
  test(key + ': show full HA names without changing stored selections', () => {
    const hass = calendarFixture(), c = cardWith(hass);
    const ui = {calendars:['calendar.c1','calendar.c11'],bins_calendar:'calendar.c12'};
    c.uiPrefs = () => ui;
    const before = structuredClone(ui), p = c.pickOptions('ui',key);
    assert.equal(p.max,key === 'calendars' ? 30 : 10);
    assert.deepEqual([...p.selected],[ui[key]].flat());
    assert.equal(p.options.length,16);
    assert.equal(new Set(p.options.map(([,name])=>name)).size,16);
    for (const [id,name] of p.options) assert.equal(name,hass.states[id].attributes.friendly_name);
    assert.equal(c.labelFor(c.row('calendar.c0')),'Bezorgingen');
    assert.deepEqual(ui,before);
  });

  test(key + ': distinguish devices, integrations and identical calendars', () => {
    const hass = calendarFixture();
    for (const i of [0,1,2,3,4,5]) hass.states['calendar.c'+i].attributes.friendly_name = 'Schedule';
    hass.devices.dev0.name_by_user = 'Front desk';
    for (const i of [2,3,4,5]) delete hass.entities['calendar.c'+i].device_id;
    hass.entities['calendar.c2'].platform = 'caldav';
    hass.entities['calendar.c3'].platform = 'google';
    delete hass.states['calendar.c6'].attributes.friendly_name;
    hass.states['calendar.c7'].attributes.friendly_name = ' ';
    delete hass.entities['calendar.c7'].original_name;
    hass.states['calendar.c8'].attributes.friendly_name = null;
    delete hass.entities['calendar.c8'];
    hass.states['calendar.c9'].attributes.friendly_name = 'Schedule · demo · calendar.c4';
    for (const i of [10,11]) {
      hass.states['calendar.c'+i].attributes.friendly_name = 'Calendar';
      hass.devices['dev'+i].name = i === 10 ? 'A' : 'B';
    }
    const c = cardWith(hass), options = c.pickOptions('ui',key).options;
    const names = Object.fromEntries(options);
    assert.equal(new Set(Object.values(names)).size,16);
    assert.equal(names['calendar.c10'],'Calendar · A');
    assert.equal(names['calendar.c11'],'Calendar · B');
    assert.match(names['calendar.c0'],/Front desk/);
    assert.match(names['calendar.c1'],/DHL/);
    assert.match(names['calendar.c2'],/caldav/);
    assert.match(names['calendar.c3'],/google/);
    for (const i of [4,5]) assert.ok(names['calendar.c'+i].includes('calendar.c'+i));
    assert.equal(names['calendar.c6'],'Trunkrs Bezorgingen');
    assert.equal(names['calendar.c7'],'GOFO Express');
    assert.equal(names['calendar.c8'],'calendar.c8');
  });

  test(key + ': keep custom names, escape markup and save IDs only', () => {
    const c = cardWith(calendarFixture(),{language:'de',labels:{de:{'DHL Bezorgingen':'Pakete'}}});
    c._hass.entities['calendar.c12'].original_name = 'Workday';
    c.config.labels.de.Workday = 'Arbeitstage';
    const prefs = {...c.prefs(),ui:{calendars:['calendar.c1'],bins_calendar:['calendar.c11'],quick:['light.desk']},entities:{'calendar.c0':{name:'<Privat>'}}};
    c.prefs = () => prefs;
    c.setPrefs = change => change(prefs);
    const dlg = {showModal(){},querySelector:()=>null};
    c.$ = () => dlg;
    const before = structuredClone(prefs);
    c.openPicker('ui',key);
    assert.match(dlg.innerHTML,/&lt;Privat&gt;/);
    assert.match(dlg.innerHTML,/>Pakete</);
    assert.match(dlg.innerHTML,/>Arbeitstage</);
    assert.deepEqual(structuredClone(prefs),before);
    c.choosePicked('calendar.c0');
    before.ui[key].push('calendar.c0');
    assert.deepEqual(structuredClone(prefs),before);
  });
}
