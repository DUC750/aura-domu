import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function fixture() {
  const {AuraDomu, run} = loadCard();
  run(`
    let now = 10000, nextId = 0;
    const timers = new Map(), frames = new Map();
    Date = class extends Date { static now() { return now; } };
    setTimeout = (fn, delay) => { timers.set(++nextId,{fn, at:now+delay}); return nextId; };
    clearTimeout = id => timers.delete(id);
    requestAnimationFrame = fn => { frames.set(++nextId,fn); return nextId; };
    function advance(ms) {
      now += ms;
      for (const [id, timer] of timers) {
        if (timer.at > now) continue;
        timers.delete(id);
        timer.fn();
      }
    }
    function paint() {
      const current = [...frames.values()];
      frames.clear();
      current.forEach(fn=>fn());
    }
  `);
  const card = new AuraDomu();
  card.config = {power_entity:'sensor.grid',rooms:[{id:'room',name:'Room',lights:['light.desk']}]};
  card._hass = {...makeHass({entities:[{id:'light.desk',name:'Desk',state:'off'},
    {id:'sensor.grid',name:'Power',state:'100',attrs:{device_class:'power',unit_of_measurement:'W'}},
    {id:'binary_sensor.smoke',name:'Smoke',state:'off',attrs:{device_class:'smoke'}}]}),user:{id:'local-user'}};
  card.applyLang();
  Object.defineProperty(card,'isConnected',{value:true});
  card.root = card.shadowRoot;
  card.startPrefs = card.startSharedDashboardPrefs = card.loadEnergyPrefs = () => {};
  card.getModel();
  let writes = 0;
  let html = '';
  let renders = 0;
  const container = {set innerHTML(value) { html = value; writes++; }};
  card.$ = () => container;
  card.render = () => {
    card.cancelHassRender();
    renders++;
    card.setHTML('#rooms',card.roomTile(card.getModel().rooms[0]));
  };
  return {
    card,run,
    update(state,patch = {},id = 'light.desk') {
      const old = card._hass;
      card.hass = {...old,states:{...old.states,[id]:{...old.states[id],state,...patch}}};
    },
    html:()=>html,writes:()=>writes,renders:()=>renders,
  };
}

test('updates use the first deadline and render the same final HTML as separate paints', () => {
  const batched = fixture(), separate = fixture();
  for (const [index, state] of ['on','off','on'].entries()) {
    batched.update(state);
    separate.update(state);
    separate.run('advance(500); paint()');
    if (index < 2) batched.run('advance(200); paint()');
  }
  assert.equal(batched.card.row('light.desk').state,'on');
  batched.run('advance(99); paint()');
  assert.equal(batched.renders(),0);
  batched.run('advance(1); paint()');
  assert.equal(batched.renders(),1);
  assert.equal(separate.renders(),3);
  assert.match(batched.html(),/aria-pressed="true"/);
  assert.equal(batched.html(),separate.html());
  batched.update('on');
  batched.run('advance(500); paint()');
  assert.equal(batched.renders(),2);
  assert.equal(batched.writes(),1,'identical signatures skip the DOM write');
});

test('a local control frame consumes an already scheduled passive update', () => {
  const f = fixture();
  f.update('on');
  f.card.queue();
  f.run('paint()');
  assert.match(f.html(),/aria-pressed="true"/);
  f.run('advance(500); paint()');
  assert.equal(f.renders(),1);
});

test('control feedback paints while pending and after a service acknowledgement', async () => {
  const f = fixture();
  let acknowledge;
  f.card._hass.callService = () => new Promise(resolve=>{ acknowledge = resolve; });
  const click = f.card.toggle('light.desk');
  f.update('on');
  f.run('paint()');
  assert.match(f.html(),/aria-pressed="true"/);
  acknowledge();
  await click;
  f.run('paint()');
  f.update('off');
  f.run('paint()');
  assert.match(f.html(),/aria-pressed="false"/);

  f.run('advance(2500)');
  f.update('on',{context:{id:'slow-device-ack',user_id:'local-user'}});
  f.run('paint()');
  assert.match(f.html(),/aria-pressed="true"/);
});

test('late feedback without user context paints at the next passive deadline', async () => {
  const f = fixture();
  f.card._hass.callService = async () => {};
  await f.card.toggle('light.desk');
  f.run('paint(); advance(2501)');
  assert.match(f.html(),/aria-pressed="false"/);

  const arrived = f.run('Date.now()');
  f.update('on');
  assert.equal(f.card.row('light.desk').state,'on');
  f.run('paint(); advance(499); paint()');
  assert.match(f.html(),/aria-pressed="false"/);
  assert.equal(f.renders(),1);
  f.run('advance(1); paint()');
  assert.match(f.html(),/aria-pressed="true"/);
  assert.equal(f.run('Date.now()') - arrived,500);
  assert.equal(f.renders(),2);
});

test('late feedback without user context joins an existing passive batch', async () => {
  const f = fixture();
  f.card._hass.callService = async () => {};
  await f.card.toggle('light.desk');
  f.run('paint(); advance(2501)');
  f.update('150',{},'sensor.grid');
  f.run('advance(400)');

  const arrived = f.run('Date.now()');
  f.update('on');
  f.run('advance(99); paint()');
  assert.match(f.html(),/aria-pressed="false"/);
  f.run('advance(1); paint()');
  assert.match(f.html(),/aria-pressed="true"/);
  assert.equal(f.run('Date.now()') - arrived,100);
  assert.equal(f.renders(),2);
});

test('an alarm is recorded and queued before a passive batch expires', () => {
  const f = fixture();
  f.card.wake = () => {};
  f.update('on');
  f.update('on',{},'binary_sensor.smoke');
  assert.equal(f.card.events[0]?.kind,'alert');
  assert.equal(f.card.hassRenderTimer,null);
  f.run('paint()');
  assert.equal(f.renders(),1);
});

test('the power sparkline retains changes between paints', () => {
  const f = fixture();
  f.card.trackPower(f.card.row('sensor.grid'));
  f.update('300',{},'sensor.grid');
  f.update('50',{},'sensor.grid');
  f.update('100',{},'sensor.grid');
  assert.equal(f.renders(),0);
  assert.deepEqual(Array.from(f.card.powerLog,p=>p.v),[100,300,50,100]);
  f.run('advance(500); paint()');
  assert.equal(f.renders(),1);
  assert.match(f.card.spark(),/class="spark"/);
});
