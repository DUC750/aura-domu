// #512: the heating plan can switch the presets Comfort / Eco instead of temperatures (off by default).
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const areas = [{id:'bath', name:'Bathroom'}, {id:'living', name:'Living room'}];
const VT = {preset_modes:['none','frost','eco','comfort','boost'], preset_mode:'comfort'};
const thermostat = (id, area, attrs = {}) => ({id, name:id, state:'heat', area, platform:'versatile_thermostat', attrs:{hvac_modes:['heat','off'], hvac_action:'idle', current_temperature:20, temperature:21, ...attrs}});
const both = () => [thermostat('climate.bath','bath',VT), thermostat('climate.living','living',VT)];
const mixed = () => [thermostat('climate.bath','bath',VT), thermostat('climate.living','living')];
const PLAN = {from:'06:00', to:'22:00', tw:21, ts:18};

function setup(entities, config = {}) {
  const c = cardWith(makeHass({language:'en', areas, entities}), config), ha = {stored:null, posts:[]}, items = new Map(), names = {};
  c._hass.user = {is_admin:true};
  c._hass.callWS = async msg => {
    if (msg.type === 'schedule/list') return structuredClone([...items.values()]);
    if (msg.type === 'schedule/create') { const id = `sch${items.size + 1}`; names[id] = `schedule.plan_${items.size + 1}`; items.set(id,{...plain(msg),id}); return items.get(id); }
    if (msg.type === 'schedule/update') { items.set(msg.schedule_id,{...plain(msg),id:msg.schedule_id}); return items.get(msg.schedule_id); }
    if (msg.type === 'config/entity_registry/list') return Object.entries(names).map(([unique_id,entity_id]) => ({platform:'schedule',unique_id,entity_id}));
    return {};
  };
  c._hass.callApi = async (method, path, body) => {
    if (method === 'GET') { if (ha.stored) return structuredClone(ha.stored); throw {status_code:404}; }
    ha.posts.push(plain(body)); ha.stored = {id:'aura_domu_heating_plan', ...plain(body)};
    return {result:'ok'};
  };
  c.toast = () => {}; c.queue = () => {}; c.$ = () => null; c.openEditor = () => {};
  const running = () => {
    c._hass.states['automation.plan'] = {entity_id:'automation.plan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
    c._hass.states['schedule.plan_1'] = {entity_id:'schedule.plan_1', state:'on', attributes:{}};
    c.invalidate();
  };
  return {c, ha, running};
}
const steps = cfg => cfg.actions[0].choose.map(x => x.sequence.map(a => [a.action.replace('climate.',''), a.target.entity_id, a.data.preset_mode ?? a.data.temperature]));

test('#512: without the option the plan is the same as before, also for thermostats with both presets', async () => {
  const {c, ha} = setup(both());
  await c.hpSave(PLAN);
  const ids = ['climate.bath','climate.living'];
  assert.deepEqual(steps(ha.stored), [[['set_preset_mode',ids,'none'],['set_temperature',ids,21]], [['set_temperature',ids,18]]]);
  assert.equal('presets' in c.hpPrefs(), false);
  c.hpOpen();
  assert.equal('presets' in c.hpDraft, false);
});

test('#512: with the option Warm sets comfort and Save sets eco, without a temperature', async () => {
  const {c, ha} = setup(both());
  c.hpOpen(); c.hpPresets();
  await c.hpSave(c.hpDraft);
  const ids = ['climate.bath','climate.living'];
  assert.deepEqual(steps(ha.stored), [[['set_preset_mode',ids,'comfort']], [['set_preset_mode',ids,'eco']]]);
  assert.equal(c.hpPrefs().presets, true);
  // opened again: still on; switched off again: temperatures as before
  c.hpOpen();
  assert.equal(c.hpDraft.presets, true);
  c.hpPresets();
  await c.hpSave(c.hpDraft);
  assert.deepEqual(steps(ha.stored)[1], [['set_temperature',ids,18]]);
  assert.equal('presets' in c.hpPrefs(), false);
});

test('#512: a thermostat without both presets keeps the temperatures', async () => {
  for (const attrs of [{}, {preset_modes:['none','eco'],preset_mode:'none'}, {preset_modes:['comfort','boost'],preset_mode:'comfort'}]) {
    const {c, ha} = setup([thermostat('climate.bath','bath',VT), thermostat('climate.living','living',attrs)]);
    await c.hpSave({...PLAN, presets:true});
    const leave = (attrs.preset_modes || []).includes('eco') ? [['set_preset_mode',['climate.living'],'none']] : [];
    assert.deepEqual(steps(ha.stored), [
      [['set_preset_mode',['climate.bath'],'comfort'], ...leave, ['set_temperature',['climate.living'],21]],
      [['set_preset_mode',['climate.bath'],'eco'], ['set_temperature',['climate.living'],18]],
    ]);
  }
});

test('#512: a room with its own hours and the main thermostat follow the option too', async () => {
  const {c, ha} = setup(both());
  await c.hpSave({...PLAN, presets:true, rooms:{'climate.bath':{from:'05:00',to:'09:00',tw:23,ts:17}}});
  assert.deepEqual(steps(ha.stored), [
    [['set_preset_mode',['climate.living'],'comfort']], [['set_preset_mode',['climate.living'],'eco']],
    [['set_preset_mode',['climate.bath'],'comfort']], [['set_preset_mode',['climate.bath'],'eco']],
  ]);
  const house = setup(mixed(), {heating_page:{system:'boiler',source:'climate.bath',rooms:[{name:'Bathroom',climate:'climate.bath'},{name:'Living room',climate:'climate.living'}]}});
  await house.c.hpSave({...PLAN, presets:true});
  assert.deepEqual(steps(house.ha.stored), [
    [['set_preset_mode',['climate.bath'],'comfort'], ['set_temperature',['climate.living'],21]],
    [['set_preset_mode',['climate.bath'],'eco'], ['set_temperature',['climate.living'],18]],
  ]);
});

test('#512: a new thermostat keeps the option; while one is unavailable the automation is left alone', async () => {
  const {c, ha, running} = setup(both());
  await c.hpSave({...PLAN, presets:true});
  running();
  ha.posts.length = 0;
  c._hass.states['climate.new'] = {entity_id:'climate.new', state:'heat', attributes:{...VT, temperature:20}};
  const living = c._hass.states['climate.living'];
  c._hass.states['climate.living'] = {entity_id:'climate.living', state:'unavailable', attributes:{}};
  c.invalidate();
  c.hpTargets = () => ({src:null, ids:['climate.bath','climate.living','climate.new']});
  await c.hpSync();
  assert.equal(ha.posts.length, 0);
  c._hass.states['climate.living'] = living;
  c.invalidate();
  await c.hpSync();
  assert.equal(ha.posts.length, 1);
  assert.deepEqual(steps(ha.posts[0]), [[['set_preset_mode',['climate.bath','climate.living','climate.new'],'comfort']], [['set_preset_mode',['climate.bath','climate.living','climate.new'],'eco']]]);
  assert.equal(c.hpPrefs().presets, true);
});

test('#512: the window offers the option only when a thermostat has both presets, and hides temperatures that are not used', () => {
  const none = setup([thermostat('climate.bath','bath'), thermostat('climate.living','living')]).c;
  none.hpOpen();
  assert.doesNotMatch(none.hpDialog(), /hp-presets/);

  const {c} = setup(both());
  c.hpOpen();
  assert.match(c.hpDialog(), /data-act="hp-presets" aria-pressed="false"/);
  assert.match(c.hpDialog(), /data-act="hp-step"/);
  c.hpPresets();
  assert.match(c.hpDialog(), /data-act="hp-presets" aria-pressed="true"/);
  assert.doesNotMatch(c.hpDialog(), /data-act="hp-step"|Without these presets/);

  const m = setup(mixed()).c;
  m.hpOpen(); m.hpPresets();
  assert.match(m.hpDialog(), /data-act="hp-step"/);
  assert.match(m.hpDialog(), /Without these presets, so with a temperature: Living room/);
});

test('#512: the tile names the presets, and temperatures only for thermostats without them', async () => {
  const a = setup(both());
  await a.c.hpSave({...PLAN, presets:true});
  a.running();
  assert.match(a.c.hpTile(), /06:00–22:00: preset Comfort, otherwise Eco/);
  assert.doesNotMatch(a.c.hpTile(), /21°|18°/);
  const b = setup(mixed());
  await b.c.hpSave({...PLAN, presets:true});
  b.running();
  assert.match(b.c.hpTile(), /Without these presets: Warm 21°, Save 18°/);
});
