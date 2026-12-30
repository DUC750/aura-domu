import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ids = items => Array.from(items,item=>item.id || item.label);

test('diagnoses actual discovery, device areas and Aura area and visibility overrides', () => {
  const hass = makeHass({
    areas:[{id:'empty',name:'Empty'},{id:'office',name:'Office'},{id:'hidden',name:'Hidden'},{id:'spare',name:'Spare'}],
    devices:[{id:'plug',area:'office'}],
    entities:[
      {id:'light.device_area',device:'plug'},
      {id:'light.keep',area:'office'},
      {id:'light.moved'},
      {id:'light.unassigned'},
      {id:'light.hidden',area:'hidden'},
      {id:'light.offline',area:'office',state:'unavailable'},
      {id:'button.unknown',area:'office',state:'unknown',category:'diagnostic'},
      {id:'sensor.decorative',area:'office'},
    ],
  });
  const c = cardWith(hass);
  c.setPrefs(p=>{
    p.entities['light.moved'] = {room:'spare'};
    p.entities['light.hidden'] = {hidden:true};
  });
  clearTimeout(c.prefsTimer);
  const findings = c.setupFindings();
  assert.deepEqual(ids(findings.rooms),['Empty','Hidden']);
  assert.deepEqual(ids(findings.unassigned),['light.unassigned']);
  assert.deepEqual(ids(findings.hidden),['light.hidden']);
  assert.deepEqual(ids(findings.unsupported),['sensor.decorative']);
  assert.deepEqual(ids(findings.offline),['light.offline']);
});

test('manual rooms are evaluated from the effective cards without auto-discovery warnings', () => {
  const c = cardWith(makeHass({
    areas:[{id:'office',name:'Office'},{id:'other',name:'Other'}],
    entities:[{id:'light.manual'},{id:'sensor.other',area:'other'}],
  }),{rooms:[{id:'office',name:'Office',lights:['light.manual']},{id:'empty',name:'Empty'}]});
  const findings = c.setupFindings();
  assert.deepEqual(ids(findings.rooms),['Empty']);
  assert.deepEqual(ids(findings.unassigned),[]);
  assert.deepEqual(ids(findings.unsupported),[]);
});

test('uses active shared room and entity preferences and reports only readable state names', () => {
  const hass = makeHass({
    areas:[{id:'bed',name:'Bedroom'},{id:'secret',name:'Private registry area'}],
    entities:[{id:'light.bed',area:'bed'},{id:'light.shared_move'},{id:'light.secret',area:'secret',name:'Private fixture'}],
  });
  hass.user.is_admin = false;
  delete hass.states['light.secret'];
  const c = cardWith(hass,{energy_page:{home_power:'sensor.secret_power'}});
  const shared = {rooms:{bed:{hidden:true}},entities:{'light.bed':{hidden:true},'light.shared_move':{room:'bed'},'light.secret':{hidden:true}}};
  c.sharedArea = key=>shared[key];
  const findings = c.setupFindings();
  assert.deepEqual(ids(findings.rooms),[]);
  assert.deepEqual(ids(findings.hidden),['light.bed']);
  assert.deepEqual(ids(findings.unassigned),[]);
  assert.equal(findings.features[0].reason,'Encja niewidoczna dla tego konta');
  assert.equal(findings.features[0].id,'');
  assert.doesNotMatch(JSON.stringify(findings),/Private registry area|Private fixture|light\.secret|secret_power/);
  hass.connected = false;
  assert.equal(c.setupFindings(),null);
});

test('checks selected energy and Home sources without warning about optional auto configuration', () => {
  const c = cardWith(makeHass({entities:[
    {id:'sensor.bad',state:'12',attrs:{unit_of_measurement:'°C'}},
    {id:'sensor.valid',state:'12',attrs:{unit_of_measurement:'W'}},
    {id:'sensor.off',state:'unknown',attrs:{unit_of_measurement:'W'}},
  ]}),{energy_page:{grid_power:'sensor.bad',solar_power:'sensor.valid',home_power:'sensor.off'},weather_entity:'sensor.valid'});
  assert.deepEqual(ids(c.setupFindings().features),['sensor.bad','sensor.off','sensor.valid']);
  const noSelections = cardWith(makeHass());
  assert.deepEqual(ids(noSelections.setupFindings().features),[]);
});

test('does not compute findings while the Settings section is collapsed', () => {
  const c = cardWith(makeHass());
  c.$ = sel=>sel.startsWith('.settings-fold') ? {open:false} : {};
  c.setHTML = () => {};
  c.setupFindings = () => assert.fail('inactive diagnostics must not inspect discovery');
  c.renderSetupDiagnostics();
});

test('renders open diagnostics and matches normalized search text without rendering private data', () => {
  const c = cardWith(makeHass());
  c.$ = sel=>sel.startsWith('.settings-fold') ? {open:true} : {};
  c.setupFindings = () => ({rooms:[{label:'Küche <b>'},{label:'Office'}],unassigned:[],hidden:[],unsupported:[],offline:[],features:[]});
  let html;
  c.setHTML = (_,value)=>{ html = value; };
  c.setupQuery = 'kuche';
  c.renderSetupDiagnostics();
  assert.match(html, /data-setup-group="rooms" open/);
  assert.match(html, /Küche &lt;b&gt;/);
  assert.doesNotMatch(html, /Office/);
});

test('reports only effective split sensors and skips redundant Home group members', () => {
  const c = cardWith(makeHass({entities:[
    {id:'sensor.replacement',state:'12',attrs:{unit_of_measurement:'W'}},
    {id:'sensor.home_group',state:'12',attrs:{unit_of_measurement:'W',entity_id:['sensor.child']}},
  ]}),{energy_page:{
    grid_power:['sensor.replacement'],grid_import_power:['sensor.shadowed','sensor.still_used'],
    battery_power:'sensor.replacement',battery_charge_power:'sensor.also_shadowed',
    home_power:['sensor.home_group','sensor.child'],
  }});
  const features = c.setupFindings().features;
  assert.equal(features.length,1);
  assert.match(features[0].label,/pobór/i);
  assert.equal(features[0].id,'');
});

test('incomplete registries do not imply an unsupported or unassigned entity', () => {
  const hass = makeHass({entities:[{id:'light.unknown_area'},{id:'sensor.offline',state:'unavailable'}]});
  delete hass.areas;
  delete hass.entities;
  const c = cardWith(hass);
  const findings = c.setupFindings();
  assert.deepEqual(ids(findings.unassigned),[]);
  assert.deepEqual(ids(findings.unsupported),[]);
  assert.deepEqual(ids(findings.offline),['sensor.offline']);
});

const placeHass = (extra = {}) => makeHass({
  areas:[{id:'office',name:'Office'},{id:'spare',name:'Spare'}],
  devices:[{id:'plug'}],
  entities:[
    {id:'light.placed',area:'office'},
    {id:'switch.plug',device:'plug',attrs:{device_class:'outlet'}},
    {id:'light.plug_led',device:'plug'},
    {id:'light.loose'},
  ],...extra,
});

test('the start help lists devices without a room once per device, for administrators only', () => {
  const hass = placeHass(), c = cardWith(hass);
  hass.user = {...hass.user,id:hass.user?.id || 'u1',is_admin:true};
  c.invalidate?.(); c.model = null; c.getModel();
  const groups = c.setupUnplaced();
  assert.equal(groups.length,2);
  const plug = groups.find(g=>g.key === 'plug');
  assert.deepEqual([...plug.ids].sort(),['light.plug_led','switch.plug']);
  const guest = placeHass(), g = cardWith(guest);
  guest.user = {...guest.user,id:'u2',is_admin:false};
  g.model = null; g.getModel();
  assert.equal(g.setupUnplaced().length,0);
});

test('choosing a room in the start help places every entity of the device and can be corrected or hidden', () => {
  const hass = placeHass(), c = cardWith(hass);
  hass.user = {...hass.user,id:hass.user?.id || 'u1',is_admin:true};
  c.model = null; c.getModel();
  const pick = value => { const p = c.pickOptions('setup_place','plug'); assert.ok(p.options.some(([v])=>v === value)); p.apply(value); clearTimeout(c.prefsTimer); c.model = null; c.getModel(); };
  pick('spare');
  assert.equal(c.row('switch.plug').room,'spare');
  assert.equal(c.row('light.plug_led').room,'spare');
  assert.deepEqual(Array.from(c.setupUnplaced(),g=>g.key),['light.loose']);
  assert.equal(c.pickOptions('setup_place','plug').value,'spare');
  pick('@hide');
  assert.equal(c.row('switch.plug').hidden,true);
  pick('');
  assert.equal(c.setupUnplaced().length,2);
  assert.equal(c.prefs().entities['switch.plug'],undefined);
});

test('rooms written in YAML never show the start help', () => {
  const hass = placeHass(), c = cardWith(hass,{rooms:[{id:'office',name:'Office',lights:['light.placed']}]});
  hass.user = {...hass.user,id:hass.user?.id || 'u1',is_admin:true};
  c.model = null; c.getModel();
  assert.equal(c.setupUnplaced().length,0);
});
