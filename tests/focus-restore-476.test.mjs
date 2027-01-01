import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const cardFor = (id,state,attrs = {}) => cardWith(makeHass({language:'en',entities:[{id,state,attrs:{friendly_name:'Device',...attrs}}]}));

// Draws `before`, focuses one button, redraws with `after` and returns the data of the button that has the focus then
function focusAfter(before,after,pick) {
  const card = cardWith(makeHass({language:'en',entities:[]}));
  const root = card.shadowRoot = {activeElement:null};
  const draw = html => [...html.matchAll(/<button\b([^>]*)>/g)].map(([,attrs])=>({
    dataset:Object.fromEntries([...attrs.matchAll(/\bdata-([a-z]+)="([^"]*)"/g)].map(([,k,v])=>[k,v])),
    disabled:/\bdisabled\b/.test(attrs), matches:()=>false,
    focus() { if (!this.disabled) root.activeElement = this; },
  }));
  let buttons = draw(before);
  const body = {
    contains:el=>buttons.includes(el), querySelector:()=>null,
    querySelectorAll:s=>['[data-id]','[data-act]'].includes(s) ? buttons.filter(el=>el.dataset[s.slice(6,-1)] !== undefined) : [],
    set innerHTML(html) { buttons = draw(html); root.activeElement = null; },
  };
  card.$ = () => body;
  const chosen = buttons.find(el=>pick(el.dataset));
  assert.ok(chosen,'the button is drawn');
  chosen.focus();
  card.setHTML('#body',after,'changed');
  return root.activeElement?.dataset;
}

const ac = (state,attrs) => { const c = cardFor('climate.ac',state,{hvac_modes:['off','heat_cool','cool','heat'],supported_features:1,...attrs}); return c.acControls(c.row('climate.ac')); };

test('a blind keeps the focus on Close while it moves', () => {
  const blind = (state,pos) => cardFor('cover.living',state,{device_class:'shade',supported_features:15,current_position:pos}).blindTile({entity:'cover.living'});
  assert.equal(focusAfter(blind('open',80),blind('closing',60),d=>d.cmd === 'close_cover')?.cmd,'close_cover');
});

test('an air conditioner keeps the focus on the chosen mode', () => {
  assert.equal(focusAfter(ac('cool'),ac('cool'),d=>d.val === 'cool')?.val,'cool');
});

test('the power button of an air conditioner keeps the focus, also after switching', () => {
  const power = d=>d.focus === 'power';
  for (const sf of [1,128 | 256,256,128]) {
    const on = ac('cool',{supported_features:sf}), off = ac('off',{supported_features:sf});
    assert.equal(focusAfter(on,on,power)?.focus,'power');
    assert.equal(focusAfter(on,off,power)?.focus,'power');
    assert.equal(focusAfter(off,on,power)?.focus,'power');
    const mode = focusAfter(off,on,d=>d.val === 'cool' && !d.focus);
    assert.deepEqual([mode?.val,mode?.focus],['cool',undefined]);
  }
});

test('fan and swing buttons keep the focus after the speed changes', () => {
  const fan = (mode,list = ['low','medium','high']) => ac('cool',{supported_features:8,fan_modes:list,fan_mode:mode});
  const next = d=>d.focus === 'fan_mode-next';
  assert.equal(focusAfter(fan('medium'),fan('medium'),next)?.val,'high');
  assert.equal(focusAfter(fan('medium'),fan('high'),next)?.val,'low');
  // with two speeds both buttons lead to the same one
  assert.equal(focusAfter(fan('low',['low','high']),fan('low',['low','high']),next)?.focus,'fan_mode-next');
  const swing = mode => ac('cool',{supported_features:32,swing_modes:['on','off'],swing_mode:mode});
  assert.equal(focusAfter(swing('off'),swing('on'),d=>d.cmd === 'set_swing_mode')?.val,'off');
});

test('an alarm keeps the focus on the chosen mode', () => {
  const alarm = who => cardFor('alarm_control_panel.home','disarmed',{supported_features:3,changed_by:who}).alarmTile({entity:'alarm_control_panel.home'});
  assert.equal(focusAfter(alarm('Alice'),alarm('Bob'),d=>d.mode === 'alarm_arm_away')?.mode,'alarm_arm_away');
});

test('buttons that switch between two commands keep the focus', () => {
  const valve = state => { const c = cardFor('valve.water',state,{supported_features:3}); return c.valveButton(c.row('valve.water')); };
  assert.equal(focusAfter(valve('closed'),valve('open'),d=>d.cmd === 'open_valve')?.cmd,'close_valve');
  const vacuum = state => cardFor('vacuum.robot',state,{supported_features:8192 | 4 | 16}).vacuumCard({type:'vacuum',entity:'vacuum.robot'});
  assert.equal(focusAfter(vacuum('docked'),vacuum('cleaning'),d=>d.cmd === 'start')?.cmd,'pause');
  const media = state => { const c = cardFor('media_player.tv',state,{supported_features:16 | 128 | 256 | 16384 | 1}); return c.mediaCard(c.mediaInfo(c.row('media_player.tv')),[]); };
  assert.equal(focusAfter(media('playing'),media('off'),d=>d.cmd === 'turn_off')?.cmd,'turn_on');
});

test('Close all keeps the focus too', () => {
  const all = '<button data-act="covers" data-cmd="open_cover"></button><button data-act="covers" data-cmd="close_cover"></button>';
  assert.equal(focusAfter(all,all,d=>d.cmd === 'close_cover')?.cmd,'close_cover');
});

test('#505: moving a chip down keeps the focus on the down arrow', () => {
  const arrows = pos => [-1,1].map(dir=>`<button data-act="chip-move" data-val="light" data-dir="${dir}" aria-label="${pos}">x</button>`).join('');
  assert.equal(focusAfter(arrows(1),arrows(2),d=>d.dir === '1')?.dir,'1');
  assert.equal(focusAfter(arrows(2),arrows(1),d=>d.dir === '-1')?.dir,'-1');
});
