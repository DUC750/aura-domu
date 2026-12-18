import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #289: hold the orb (or right-click / menu key) to open Home Assistant Assist with the microphone on,
// through HA's own `hass-action` event (action: assist), with the assistant chosen in Settings.
const setup = ({pipelines = [{id:'01local', name:'Home Assistant'}, {id:'01gpt', name:'Jarvis (OpenAI)'}], fail = false} = {}) => {
  const hass = makeHass({language:'en', entities:[{id:'light.salon', name:'Lamp', state:'off'}]});
  const ws = [];
  hass.callWS = async msg => {
    ws.push(msg.type);
    if (fail) throw {code:'unauthorized'};
    return {pipelines, preferred_pipeline:pipelines[0]?.id ?? null};
  };
  const c = cardWith(hass, {});
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  const events = [];
  c.dispatchEvent = ev => { events.push(ev); return true; };
  const settings = async () => {
    const m = c.getModel();
    c.renderSettings(m.rooms, m.rows);
    await new Promise(r => setTimeout(r, 0));
    c.renderSettings(m.rooms, m.rows);
    return html['#settings-body'];
  };
  return {c, ws, events, settings};
};
const assistEvents = events => events.filter(e => e.type === 'hass-action');

test('off by default: holding the orb does nothing, the orb gets no hold menu', () => {
  const {c, events} = setup();
  assert.equal(c.orbAssist(), '');
  assert.equal(c.startAssist(), false);
  assert.deepEqual(assistEvents(events), []);
});

test('Settings → Home: "Hold the orb" lists Off, Default assistant and the assistants from HA (read-only list)', async () => {
  const {c, ws, settings} = setup();
  const out = await settings();
  assert.deepEqual(ws, ['assist_pipeline/pipeline/list'], 'only the read-only pipeline list is asked for');
  assert.match(out, /Voice assistant/);
  assert.match(out, /Hold the orb/);
  const opts = [...out.matchAll(/data-act="orb-assist" data-val="([^"]*)" aria-pressed="(true|false)">([^<]*)</g)].map(m => [m[1], m[2], m[3]]);
  assert.deepEqual(opts, [['off', 'true', 'Off'], ['preferred', 'false', 'Default assistant'], ['01local', 'false', 'Home Assistant'], ['01gpt', 'false', 'Jarvis (OpenAI)']]);
  await settings();
  assert.equal(ws.length, 1, 'the list is cached, not asked for on every render');
  c.uiPrefs = () => ({orb_assist:'01gpt'});
  const out2 = await settings();
  assert.match(out2, /data-val="01gpt" aria-pressed="true">Jarvis/);
});

test('no access to the list (or no assistants): Off and Default assistant still work', async () => {
  const {settings} = setup({fail:true});
  const out = await settings();
  const opts = [...out.matchAll(/data-act="orb-assist" data-val="([^"]*)"/g)].map(m => m[1]);
  assert.deepEqual(opts, ['off', 'preferred']);
});

test('chosen assistant: hass-action with action assist, start_listening and its pipeline; a deleted one falls back to the default', async () => {
  const {c, events, settings} = setup();
  await settings();
  for (const [pref, want] of [['preferred', 'preferred'], ['01gpt', '01gpt'], ['gone-id', 'preferred']]) {
    c.uiPrefs = () => ({orb_assist:pref});
    events.length = 0;
    assert.equal(c.startAssist(), true);
    const [ev] = assistEvents(events);
    assert.ok(ev, pref);
    assert.equal(ev.bubbles, true);
    assert.equal(ev.composed, true, 'leaves the shadow DOM so Home Assistant receives it');
    assert.deepEqual(JSON.parse(JSON.stringify(ev.detail)), {config:{hold_action:{action:'assist', pipeline_id:want, start_listening:true}}, action:'hold'});
  }
});

test('the orb takes part in the hold gesture only when the setting is on; a hold opens Assist instead of the tap', async () => {
  const {c, events} = setup();
  const attrs = {}, orb = {dataset:{act:'orb'}, setAttribute:(k, v) => { attrs[k] = v; }, classList:{add(){}, remove(){}}, closest(){ return null; }, disabled:false};
  orb.closest = sel => sel === '[data-ring]' ? (orb.dataset.ring ? orb : null) : null;
  c.$ = sel => sel === '.orb[data-act="orb"]' ? orb : null;
  c.syncOrbAssist();
  assert.equal(orb.dataset.ring, undefined);
  c.uiPrefs = () => ({orb_assist:'preferred'});
  c.syncOrbAssist();
  assert.equal(orb.dataset.ring, 'orb');
  assert.match(c.constructor.toString(), /'Pokaż zdarzenie lub stan domu'\) \+ \(this\.orbAssist\(\) \? `\. \$\{T\('Przytrzymaj kulę, aby mówić do Asystenta'\)\}` : ''\)/, 'screen readers hear the hold hint, kept on every redraw');
  // press and hold (the card's 420 ms hold timer)
  c.ringDown({target:orb, button:0, isPrimary:true, pointerId:1, clientX:10, clientY:10});
  assert.ok(c.press, 'hold started');
  assert.equal(assistEvents(events).length, 0, 'nothing before the hold time');
  await new Promise(r => setTimeout(r, 470));
  assert.equal(assistEvents(events).length, 1);
  assert.equal(c.ringSkip, true, 'the click after the hold is skipped, so the event/status card does not open as well');
  c.uiPrefs = () => ({});
  c.syncOrbAssist();
  assert.equal(orb.dataset.ring, undefined, 'switching it off removes the hold again');
});

test('right-click / menu key on the orb opens Assist (computer and keyboard)', () => {
  const src = cardWith(makeHass({entities:[]}), {}).constructor.toString();
  assert.match(src, /if \(btn\.dataset\.ring === 'orb'\) this\.startAssist\(\); else this\.openRing\(/);
});
