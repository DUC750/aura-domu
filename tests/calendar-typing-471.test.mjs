// #471: typed text stays in the new event window when something changes in the house
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const make = () => {
  const h = makeHass({language:'en', entities:['family', 'work', 'club'].map(n => ({id:`calendar.${n}`, name:n, state:'off', attributes:{supported_features:1}}))});
  for (const n of ['family', 'work', 'club']) h.states[`calendar.${n}`].attributes.supported_features = 1;
  const c = cardWith(h, {}), drawn = [], names = ['summary', 'd0', 't0', 'd1', 't1', 'location', 'description'], focused = [];
  let fields = [];
  const dlg = {contains:x => fields.includes(x), querySelectorAll:() => fields,
    querySelector:s => s === '.cal-form' ? (fields.length ? {} : null) : fields.find(x => s.includes(`"${x.name}"`)) || null};
  c.queue = () => {}; c.signatures = {}; c.$ = s => s === '.aura-dialog' ? dlg : null;
  c.setHTML = (s, v) => { if (c.signatures[s] === v) return; c.signatures[s] = v; drawn.push(v);
    fields = names.map(name => ({name, value:c.editing.draft[name], selectionStart:null, selectionEnd:null, focus() { focused.push(name); }, setSelectionRange(a, b) { focused.push([a, b]); }})); };
  c.editing = {type:'calevent', draft:{cal:'calendar.family', summary:'', all:false, d0:'2026-12-31', t0:'10:00', d1:'2026-12-31', t1:'11:00', location:'', description:''}};
  c.renderEditor();
  const change = (id, state) => { c._hass = {...c._hass, states:{...c._hass.states, [id]:{...c._hass.states[id], state}}}; c.invalidate?.(); c.renderEditor(); };
  return {c, drawn, change, focused, field:n => fields.find(x => x.name === n)};
};

test('text, focus and cursor stay when another calendar becomes unavailable', () => {
  const {c, drawn, change, focused, field} = make();
  field('summary').value = 'Dentist'; Object.assign(field('summary'), {selectionStart:3, selectionEnd:3});
  c.shadowRoot = {activeElement:field('summary')};
  change('calendar.work', 'unavailable');
  assert.equal(drawn.length, 2);
  assert.equal(field('summary').value, 'Dentist');
  assert.equal(JSON.stringify(focused), '["summary",[3,3]]');
});

test('typing alone never redraws the window', () => {
  const {c, drawn, field} = make();
  field('summary').value = 'Den'; c.renderEditor();
  c.calCapture(c.editing); c.renderEditor();
  assert.equal(drawn.length, 1);
});

test('when the chosen calendar goes away, the one that is left can be picked', () => {
  const {change, drawn} = make();
  change('calendar.family', 'unavailable'); change('calendar.club', 'unavailable');
  assert.match(drawn.at(-1), /data-act="ed-cal-pick" data-val="calendar\.work" aria-pressed="false"/);
});
