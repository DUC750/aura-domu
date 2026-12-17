import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const first = 'virtual:' + 'a'.repeat(32);
const dashboard = 'aura-domu.virtual-devices:aura-domu';

function setup({devices = {}, entities = [], config = {}, calls = []} = {}) {
  const {AuraDomu,location,run} = loadCard(), card = new AuraDomu();
  const html = {};
  location.pathname = '/aura-domu/dom';
  run('globalThis.crypto = {getRandomValues: arr => arr.fill(7)}; globalThis.CSS = {escape: s => s}');
  Object.defineProperty(card,'isConnected',{value:true});
  card.config = config;
  const values = new Map([[dashboard,{v:1,devices}]]), listeners = new Map();
  card._hass = {
    ...makeHass({
      language:'en',
      areas:[{id:'laundry',name:'Laundry'},{id:'garden',name:'Garden'}],
      entities,
    }),
    user:{id:'admin',is_admin:true},
    connection:{subscribeMessage:async (receive,{type,key})=>{
      if (type === 'frontend/subscribe_system_data') {
        if (!listeners.has(key)) listeners.set(key,new Set());
        listeners.get(key).add(receive);
        receive({value:structuredClone(values.get(key))});
        return ()=>listeners.get(key).delete(receive);
      }
      return ()=>{};
    }},
    callWS:async ({type,key,value})=>{
      if (type === 'frontend/get_system_data') return {value:structuredClone(values.get(key))};
      if (type === 'frontend/set_system_data') {
        values.set(key,structuredClone(value));
        for (const receive of listeners.get(key) || []) receive({value:structuredClone(value)});
      }
      return {};
    },
    callService:async (domain,service,data)=>{ calls.push({domain,service,data}); },
  };
  const dlg = {open:false,showModal(){ this.open = true; },close(){ this.open = false; }};
  card.$ = sel => sel === '.aura-dialog' ? dlg : null;
  card.setHTML = (key,value) => { html[key] = value; };
  card.queue = card.toast = card.loadEnergyPrefs = () => {};
  card.applyLang();
  card.startPrefs();
  return {card,html,values,calls};
}

function roomHTML(card,html,id) {
  card.ui.area = id;
  card.renderRoom(card.getModel().rooms);
  return html['#room-body'];
}

test('physical and virtual device cards share one .cards grid in a room (#218)', () => {
  const {card,html} = setup({
    devices:{
      [first]:{
        name:'Dryer',
        room:'laundry',
        icon:'device',
        status:'',
        rows:[{entity:'sensor.dryer_power',label:'Power'}],
      },
    },
    entities:[
      {id:'sensor.washer_status',name:'Washer status',area:'laundry',device:'dev_washer',state:'idle'},
      {id:'sensor.washer_remaining',name:'Remaining time',area:'laundry',device:'dev_washer',state:'unavailable'},
      {id:'sensor.dryer_power',name:'Dryer power',noRegistry:true,state:'450',attrs:{unit_of_measurement:'W'}},
    ],
  });

  const body = roomHTML(card,html,'laundry');
  const cardsGrids = body.match(/<div class="cards">/g) || [];
  assert.equal(cardsGrids.length,1,'physical and virtual cards should share one .cards grid');
  assert.match(body,/<div class="cards">.*Washer.*Dryer.*<\/div>/s);

  card.editMode = true;
  const editBody = roomHTML(card,html,'laundry');
  assert.equal((editBody.match(/<div class="cards">/g) || []).length,1,'edit mode keeps one shared .cards grid');
  assert.match(editBody,/data-act="virtual-edit"/);
});

test('hide_unavailable omits unavailable rows on virtual devices and persists through editor (#218)', async () => {
  const {card,html,values} = setup({
    devices:{
      [first]:{
        name:'Dryer',
        room:'laundry',
        icon:'device',
        status:'',
        hide_unavailable:true,
        rows:[
          {entity:'sensor.dryer_power',label:'Power'},
          {entity:'sensor.dryer_remaining',label:'Remaining'},
          {entity:'input_button.dryer_reset',label:'Reset'},
          {entity:'input_button.dryer_offline',label:'Offline button'},
        ],
      },
    },
    entities:[
      {id:'sensor.dryer_power',name:'Power',noRegistry:true,state:'0',attrs:{unit_of_measurement:'W'}},
      {id:'sensor.dryer_remaining',name:'Remaining',noRegistry:true,state:'unavailable'},
      {id:'input_button.dryer_reset',name:'Reset',noRegistry:true,state:'unknown'},
      {id:'input_button.dryer_offline',name:'Offline',noRegistry:true,state:'unavailable'},
    ],
  });

  const body = roomHTML(card,html,'laundry');
  assert.match(body,/Power/);
  assert.doesNotMatch(body,/Remaining/);
  assert.doesNotMatch(body,/No reading/);
  assert.match(body,/Reset/);
  assert.doesNotMatch(body,/Offline button/);

  // Toggle hide_unavailable off in the editor and save: unavailable rows reappear.
  card.openVirtualEditor(first);
  assert.equal(card.editing.draft.hide_unavailable,true);
  await card.virtualEditorAction('ed-virtual-hide-unavailable');
  assert.equal(card.editing.draft.hide_unavailable,false);
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal('hide_unavailable' in values.get(dashboard).devices[first],false);
  const shown = roomHTML(card,html,'laundry');
  assert.match(shown,/Remaining.*No reading/s);
});

test('virtual device rows render interactive controls for switch, button, input_button, select, and input_select (#218)', async () => {
  const calls = [];
  const {card,html} = setup({
    calls,
    devices:{
      [first]:{
        name:'Pool care',
        room:'garden',
        icon:'water',
        status:'',
        rows:[
          {entity:'switch.pool_pump',label:'Pump'},
          {entity:'input_boolean.pool_boost',label:'Boost'},
          {entity:'input_button.chlorine_tablet',label:'Chlorine tablet added'},
          {entity:'button.pool_calibrate',label:'Calibrate'},
          {entity:'select.pool_mode',label:'Mode'},
          {entity:'input_select.pool_schedule',label:'Schedule'},
        ],
      },
    },
    entities:[
      {id:'switch.pool_pump',name:'Pump',noRegistry:true,state:'on'},
      {id:'input_boolean.pool_boost',name:'Boost',noRegistry:true,state:'off'},
      {id:'input_button.chlorine_tablet',name:'Chlorine tablet',noRegistry:true,state:'unknown'},
      {id:'button.pool_calibrate',name:'Calibrate',noRegistry:true,state:'2026-12-15T10:00:00+00:00'},
      {id:'select.pool_mode',name:'Mode',noRegistry:true,state:'eco',attrs:{options:['eco','normal','boost']}},
      {id:'input_select.pool_schedule',name:'Schedule',noRegistry:true,state:'day',attrs:{options:['day','night']}},
    ],
  });

  const body = roomHTML(card,html,'garden');
  assert.match(body,/data-act="toggle" data-id="switch\.pool_pump" aria-pressed="true"/);
  assert.match(body,/data-act="toggle" data-id="input_boolean\.pool_boost" aria-pressed="false"/);
  assert.match(body,/data-act="press" data-id="input_button\.chlorine_tablet"/);
  assert.match(body,/data-act="press" data-id="button\.pool_calibrate"/);
  assert.match(body,/data-act="pick" data-pick="select" data-id="select\.pool_mode"/);
  assert.match(body,/data-act="pick" data-pick="select" data-id="input_select\.pool_schedule"/);

  // Trigger switch toggle, input_button press, button press, and select/input_select pickers.
  const clickButton = dataset => card.click({
    target:{closest:sel=>sel === 'button' ? {dataset} : null},
    preventDefault(){},
    stopPropagation(){},
  });
  await card.toggle('switch.pool_pump');
  clickButton({act:'press',id:'input_button.chlorine_tablet'});
  clickButton({act:'press',id:'button.pool_calibrate'});
  card.picking = {kind:'select',id:'select.pool_mode'};
  card.choosePicked('boost');
  card.picking = {kind:'select',id:'input_select.pool_schedule'};
  card.choosePicked('night');
  await new Promise(resolve=>setTimeout(resolve,0));

  assert.deepEqual(JSON.parse(JSON.stringify(calls)),[
    {domain:'switch',service:'turn_off',data:{entity_id:'switch.pool_pump'}},
    {domain:'input_button',service:'press',data:{entity_id:'input_button.chlorine_tablet'}},
    {domain:'button',service:'press',data:{entity_id:'button.pool_calibrate'}},
    {domain:'select',service:'select_option',data:{entity_id:'select.pool_mode',option:'boost'}},
    {domain:'input_select',service:'select_option',data:{entity_id:'input_select.pool_schedule',option:'night'}},
  ]);
});

test('virtual device row buttons need a second tap when confirmation is on, like switches (#34, #226 review)', async () => {
  const calls = [];
  const {card,html} = setup({
    calls,
    devices:{[first]:{name:'Gate',room:'garden',icon:'water',status:'',rows:[
      {entity:'button.gate_open',label:'Open gate'},
      {entity:'switch.gate_relay',label:'Relay'},
      {entity:'button.pool_calibrate',label:'Calibrate'},
    ]}},
    entities:[
      {id:'button.gate_open',name:'Open gate',noRegistry:true,state:'unknown'},
      {id:'switch.gate_relay',name:'Relay',noRegistry:true,state:'off'},
      {id:'button.pool_calibrate',name:'Calibrate',noRegistry:true,state:'unknown'},
    ],
  });
  // the same per-device setting as #34 (confirm: true in the device settings or confirm_toggles)
  card.needsConfirm = id => ['button.gate_open','switch.gate_relay'].includes(id);
  const body = roomHTML(card,html,'garden');
  assert.match(body,/data-act="press" data-id="button\.gate_open" data-confirm="1"/);
  assert.doesNotMatch(body,/data-id="button\.pool_calibrate" data-confirm/);
  const press = id => card.click({target:{closest:sel=>sel === 'button' ? {dataset:{act:'press',id,confirm:'1'}} : null},preventDefault(){},stopPropagation(){}});
  await card.toggle('switch.gate_relay');
  press('button.gate_open');
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(calls,[]);
  assert.match(roomHTML(card,html,'garden'),/class="mini vrow-ctl arm" data-act="press" data-id="button\.gate_open" data-confirm="1" data-armed="1"/);
  press('button.gate_open');
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(JSON.parse(JSON.stringify(calls)),[{domain:'button',service:'press',data:{entity_id:'button.gate_open'}}]);
  clearTimeout(card.lockArmTimer);
});
