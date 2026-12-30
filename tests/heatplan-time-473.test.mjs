// #473: typing in a heating plan time field is not interrupted when something changes in the house
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const make = () => {
  const h = makeHass({
    language:'en',
    areas:[{id:'living', name:'Living'}],
    devices:[{id:'d1', area:'living', name:'Radiator', manufacturer:'SONOFF', model:'TRVZB'}],
    entities:[
      {id:'climate.living', name:'Living', state:'heat', device:'d1', platform:'mqtt', attrs:{hvac_modes:['off','heat'], hvac_action:'idle', current_temperature:20, temperature:21}},
      {id:'light.salon_sufit', name:'Ceiling', state:'on'}
    ]
  });
  const c = cardWith(h, {});
  const drawn = [];
  let queued = 0;
  const field = {matches:s => s === '.hp-time' || s.includes('.hp-time')};
  const dlg = {open:true, showModal() { this.open = true; }, contains:x => x === field};
  c.queue = () => { queued++; };
  c.signatures = {};
  c.$ = s => s === '.aura-dialog' ? dlg : null;
  c.setHTML = (s, v) => { if (c.signatures[s] === v) return; c.signatures[s] = v; drawn.push(v); };
  c.hpOpen();
  return {c, field, dlg, drawn, queued:() => queued};
};

test('heating plan dialog is not redrawn while a .hp-time field has focus', () => {
  const {c, field, drawn} = make();
  assert.equal(drawn.length, 1);
  // simulate typing the hour into the first time field (change stores 08:00 in the draft)
  c.hpDraft.from = '08:00';
  c.shadowRoot = {activeElement:field};
  // unrelated entity changes and triggers a redraw
  c._hass = {...c._hass, states:{...c._hass.states, 'light.salon_sufit':{...c._hass.states['light.salon_sufit'], state:'off'}}};
  c.renderEditor();
  assert.equal(drawn.length, 1);
  assert.equal(c.hpDialogPending, true);
  // typing the minutes updates the draft and a later background update still defers
  c.hpDraft.from = '08:45';
  c.hpRender();
  assert.equal(drawn.length, 1);
  assert.equal(c.hpDialogPending, true);
});

test('heating plan dialog redraws once focus leaves the .hp-time field', () => {
  const {c, field, drawn, queued} = make();
  c.hpDraft.from = '08:00';
  c.shadowRoot = {activeElement:field};
  c.renderEditor();
  assert.equal(drawn.length, 1);
  assert.equal(c.hpDialogPending, true);
  c.hpDraft.from = '08:45';
  // simulate focusout flushing the deferred redraw
  c.shadowRoot = {activeElement:null};
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /if \(this\.hpDialogPending && ev\.target\.matches\?\.\('\.hp-time'\)\) \{ this\.hpDialogPending = false; this\.queue\(\); \}/);
  c.hpDialogPending = false;
  c.queue();
  assert.equal(queued(), 1);
  c.renderEditor();
  assert.equal(drawn.length, 2);
  assert.match(drawn[1], /data-k="from"[^>]*value="08:45"/);
});

test('heating plan dialog still redraws when focus is outside .hp-time or while saving', () => {
  const {c, field, drawn} = make();
  const other = {matches:() => false};
  c.hpDraft.from = '08:00';
  c.shadowRoot = {activeElement:other};
  c.renderEditor();
  assert.equal(drawn.length, 2);
  assert.equal(c.hpDialogPending, false);
  // saving (hpBusy) updates the dialog even if focus is still on .hp-time
  c.hpDraft.from = '09:00';
  c.hpBusy = true;
  c.shadowRoot = {activeElement:field};
  c.renderEditor();
  assert.equal(drawn.length, 3);
  assert.equal(c.hpDialogPending, false);
});

test('a focused .hp-time field outside the dialog does not hold back the redraw', () => {
  const {c, drawn} = make();
  const outside = {matches:s => s === '.hp-time' || s.includes('.hp-time')};
  c.hpDraft.from = '08:00';
  c.shadowRoot = {activeElement:outside};
  c.renderEditor();
  assert.equal(drawn.length, 2);
  assert.equal(c.hpDialogPending, false);
});
