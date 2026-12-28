import test from 'node:test';
import {readFileSync} from 'node:fs';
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

// ---- "Orb only": the orb itself listens and answers (assist_pipeline/run), no window ----
import {loadCard} from './harness.mjs';
const voiceCard = ({mic = 'ok', view, voice} = {}) => {
  const {AuraDomu, run} = loadCard();
  run(`
    globalThis.__sent = []; globalThis.__audio = [];
    navigator.mediaDevices = {getUserMedia: async () => { if (${JSON.stringify(mic)} === 'denied') throw new Error('NotAllowed'); return {getTracks: () => [{stop(){ globalThis.__micStopped = true; }}]}; }};
    globalThis.AudioContext = class { constructor(){ this.sampleRate = 48000; this.state = 'running'; this.destination = {}; }
      resume(){} close(){ this.state = 'closed'; }
      createMediaStreamSource(){ return {connect(){}}; }
      createScriptProcessor(){ const p = {connect(){}, disconnect(){ p.off = true; }}; globalThis.__proc = p; return p; }
      createAnalyser(){ return {fftSize:0, connect(){}, getByteTimeDomainData(b){ b.fill(160); }}; }
      createMediaElementSource(){ return {connect(){}}; } };
    globalThis.Audio = class { constructor(src){ this.src = src; this.l = {}; globalThis.__audio.push(this); } addEventListener(t, f){ this.l[t] = f; } play(){ this.playing = true; return Promise.resolve(); } pause(){ this.paused = true; } };
    globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
  `);
  const hass = makeHass({language:'en', entities:[]});
  const runs = []; let emit;
  hass.connection = {socket:{send: d => run('globalThis.__sent').push(Array.from(d))}, subscribeMessage: async (cb, msg) => { runs.push(msg); emit = cb; return () => { runs.unsub = true; }; }};
  const ws = []; hass.callWS = async m => { ws.push(m);
    if (m.type === 'tts/engine/list') return {providers:[{engine_id:'tts.piper', name:'Piper', supported_languages:['en-GB','en-US']}, {engine_id:'tts.old', deprecated:true, supported_languages:['en']}, {engine_id:'tts.cloud', name:'Cloud', supported_languages:['en-US']}]};
    if (m.type === 'tts/engine/voices') return {voices: m.engine_id === 'tts.piper' ? [{voice_id:'en_GB-alan-medium', name:'Alan'}, {voice_id:'en_US-amy-low', name:'Amy'}] : null};
    return {pipelines:[{id:'01gpt', name:'Jarvis', language:'en', tts_engine:'tts.piper', tts_language:'en-GB', tts_voice:'en_US-amy-low'}], preferred_pipeline:'01gpt'}; };
  const api = []; hass.callApi = async (method, path, body) => { api.push({method, path, body}); return {url:'https://ha.test/api/tts_proxy/own.mp3', path:'/api/tts_proxy/own.mp3'}; };
  hass.hassUrl = p => 'https://ha.test' + p;
  const c = new AuraDomu(); c.config = {}; c._hass = hass; c.applyLang(); c.queue = () => {};
  let ui = {orb_assist:'preferred', ...(view ? {orb_assist_view:view} : {}), ...(voice ? {orb_assist_voice:voice} : {})};
  c.uiPrefs = () => ui; c.setPrefs = f => { const q = {ui:JSON.parse(JSON.stringify(ui))}; f(q); ui = q.ui; };
  const events = []; c.dispatchEvent = ev => { events.push(ev); return true; };
  const style = {}, stage = {dataset:{}, style:{setProperty:(k, v) => { style[k] = v; }, removeProperty:k => { delete style[k]; }}};
  const phase = {textContent:''}, heard = {textContent:'', hidden:true}, reply = {textContent:''};
  const line = {hidden:true, dataset:{}, style:{setProperty(){}, removeProperty(){}}, classList:{toggle(){}}, querySelector: s => ({'.vp-heard':heard, '.vp-reply':reply, '.vp-phase':phase})[s]};
  c.$ = sel => sel === '.stage' ? stage : sel === '.voice-pop' ? line : null;
  return {c, run, runs, emit: ev => emit(ev), events, stage, style, heard, reply, line, phase, ws, api, ui: () => ui};
};
const tick = () => new Promise(r => setTimeout(r, 0));

test('view "Home Assistant window": holding opens HA Assist as before', () => {
  const {c, events} = voiceCard({view:'ha'});
  c.startAssist();
  assert.equal(assistEvents(events).length, 1);
  assert.equal(c.voice, undefined);
});

test('Orb only: listens, streams the microphone to the assistant, shows what it heard and the answer, plays the reply, then fades', async () => {
  const {c, run, runs, emit, events, stage, style, heard, reply, line, phase} = voiceCard();
  c.startAssist();
  await tick(); await tick();
  assert.equal(assistEvents(events).length, 0, 'no HA window');
  assert.equal(stage.dataset.voice, 'listen');
  assert.equal(line.hidden, false);
  assert.equal(phase.textContent, 'Listening…');
  assert.deepEqual(JSON.parse(JSON.stringify(runs[0])), {type:'assist_pipeline/run', start_stage:'stt', end_stage:'tts', input:{sample_rate:48000}}, 'default assistant: no pipeline id');
  // microphone audio before run-start is queued, then sent with the handler id in front
  const proc = run('globalThis.__proc');
  proc.onaudioprocess({inputBuffer:{getChannelData:() => new Float32Array([0.5, -0.5, 0.25, 0])}});
  assert.ok(Number(style['--voice']) > 0, 'the orb grows with the voice level');
  assert.equal(run('globalThis.__sent').length, 0);
  emit({type:'run-start', data:{runner_data:{stt_binary_handler_id:7}}});
  const sent = run('globalThis.__sent');
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], 7, 'handler id first');
  assert.equal(sent[0].length, 1 + 4 * 2, '16-bit samples');
  emit({type:'stt-vad-end', data:{}});
  assert.deepEqual(run('globalThis.__sent').at(-1), [7], 'end of audio: an empty frame with only the handler id');
  assert.equal(run('globalThis.__micStopped'), true, 'microphone released as soon as you stop talking');
  assert.equal(stage.dataset.voice, 'think');
  assert.equal(phase.textContent, 'Thinking…');
  emit({type:'stt-end', data:{stt_output:{text:'Turn off the living room lights'}}});
  assert.equal(heard.textContent, '„Turn off the living room lights”');
  emit({type:'intent-progress', data:{chat_log_delta:{content:'Done, '}}});
  emit({type:'intent-progress', data:{chat_log_delta:{content:'the lights are off.'}}});
  assert.equal(reply.textContent, 'Done, the lights are off.', 'the answer appears while it is being written');
  emit({type:'intent-end', data:{intent_output:{conversation_id:'conv1', response:{speech:{plain:{speech:'Done, the living room lights are off.'}}}}}});
  emit({type:'tts-end', data:{tts_output:{url:'/api/tts_proxy/abc.mp3'}}});
  const [audio] = run('globalThis.__audio');
  assert.equal(audio.src, 'https://ha.test/api/tts_proxy/abc.mp3');
  assert.equal(audio.playing, true);
  assert.equal(stage.dataset.voice, 'speak');
  emit({type:'run-end', data:{}});
  assert.equal(stage.dataset.voice, 'speak', 'keeps speaking until the audio has finished');
  audio.l.ended();
  assert.equal(stage.dataset.voice, 'done');
  assert.equal(reply.textContent, 'Done, the living room lights are off.');
  assert.equal(runs.unsub, true, 'pipeline subscription closed');
  // the next question continues the same conversation
  c.voiceStop();
  assert.equal(stage.dataset.voice, undefined);
  assert.equal(line.hidden, true);
  c.startAssist(); await tick(); await tick();
  assert.equal(runs[1].conversation_id, 'conv1');
});

test('Orb only: tapping the orb stops at once; a chosen assistant is passed as pipeline', async () => {
  const {c, run, runs, stage} = voiceCard();
  c.uiPrefs = () => ({orb_assist:'01gpt'});
  await c.assistPipelines(); await tick();
  c.startAssist(); await tick(); await tick();
  assert.equal(runs[0].pipeline, '01gpt');
  const orbBtn = {dataset:{act:'orb'}, disabled:false, closest: () => null, classList:{contains:() => false}};
  c.click({target:{closest: s => s === 'button' ? orbBtn : null}, preventDefault(){}, stopPropagation(){}});
  assert.equal(c.voice, null, 'stopped');
  assert.equal(stage.dataset.voice, undefined);
  assert.equal(runs.unsub, true);
  assert.equal(run('globalThis.__micStopped'), true);
});

test('Orb only: no microphone permission → HA Assist window instead; errors are shown briefly', async () => {
  const denied = voiceCard({mic:'denied'});
  denied.c.startAssist(); await tick(); await tick();
  assert.equal(assistEvents(denied.events).length, 1, 'falls back to the HA window');
  assert.equal(denied.c.voice, null);
  const {c, emit, stage, reply} = voiceCard();
  c.startAssist(); await tick(); await tick();
  emit({type:'error', data:{code:'stt-no-text-recognized', message:'No text recognized'}});
  assert.equal(stage.dataset.voice, 'done');
  assert.equal(reply.textContent, 'I didn’t hear anything.');
});

test('Orb only: the text shows in an Aura-style popup card (icon, title, × close), not over the orb', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /<section class="voice-pop"[^`]*class="round pop-x" data-act="voice-stop"[^`]*class="pop-head"><span class="pop-ico vp-ico">/);
  assert.doesNotMatch(src, /class="voice-line"/);
  const {c, phase, heard, line} = voiceCard();
  c.voice = {phase:'listen', heard:'', reply:'', level:0};
  c.voiceUi();
  assert.equal(line.hidden, false);
  assert.equal(line.dataset.phase, 'listen');
  assert.equal(phase.textContent, 'Listening…');
  assert.equal(heard.hidden, true);
  c.voice = {phase:'speak', heard:'Lights off', reply:'Done', level:0};
  c.voiceUi();
  assert.equal(phase.textContent, 'Speaking…');
  assert.equal(heard.hidden, false);
  c.voice = undefined; c.voiceUi();
  assert.equal(line.hidden, true);
});

test('Voice: the picker lists the assistant voice, every installed voice for the assistant language, and a custom voice', async () => {
  const {c, ws, ui} = voiceCard();
  c.assistPipelines(); await tick(); await tick();
  c.assistVoices(); for (let i = 0; i < 6; i++) await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(ws.filter(m => m.type.startsWith('tts/')))), [
    {type:'tts/engine/list', language:'en'},
    {type:'tts/engine/voices', engine_id:'tts.piper', language:'en-GB'},
    {type:'tts/engine/voices', engine_id:'tts.cloud', language:'en-US'}], 'deprecated engines skipped; best language per engine');
  const p = c.pickOptions('voice');
  assert.deepEqual(JSON.parse(JSON.stringify(p.options)), [['', 'Assistant voice (Amy)'], ['tts.piper|en_GB-alan-medium', 'Alan · Piper'], ['tts.piper|en_US-amy-low', 'Amy · Piper'], ['tts.cloud|', 'Cloud · default voice'], ['custom', 'Custom voice…']]);
  assert.equal(p.value, '');
  p.apply('tts.piper|en_GB-alan-medium');
  assert.deepEqual(JSON.parse(JSON.stringify(ui().orb_assist_voice)), {e:'tts.piper', l:'en-GB', v:'en_GB-alan-medium'});
  assert.equal(c.pickOptions('voice').value, 'tts.piper|en_GB-alan-medium');
  c.pickOptions('voice').apply('custom');
  assert.deepEqual(JSON.parse(JSON.stringify(ui().orb_assist_voice)), {e:'tts.piper', l:'en-GB', v:'en_GB-alan-medium', custom:true});
  assert.match(c.voiceSettings(), /class="ed-input voice-id" value="en_GB-alan-medium"/);
  assert.match(c.voiceSettings(), /data-act="orb-voice-engine" data-val="tts.cloud" aria-pressed="false"/);
  c.pickOptions('voice').apply('');
  assert.equal(ui().orb_assist_voice, undefined, 'back to the assistant voice');
  assert.doesNotMatch(c.voiceSettings(), /voice-id/);
});

test('Voice: with an own voice the assistant stops at the text answer and Aura speaks it with that voice', async () => {
  const {c, run, runs, emit, stage, api, reply} = voiceCard({voice:{e:'tts.piper', l:'en-GB', v:'en_GB-alan-medium'}});
  c.startAssist(); await tick(); await tick();
  assert.equal(runs[0].end_stage, 'intent');
  emit({type:'run-start', data:{runner_data:{stt_binary_handler_id:3}}});
  emit({type:'stt-end', data:{stt_output:{text:'Hi'}}});
  emit({type:'intent-end', data:{intent_output:{response:{speech:{plain:{speech:'Hello there.'}}}}}});
  emit({type:'run-end', data:{}});
  assert.notEqual(stage.dataset.voice, 'done', 'run-end does not end it while the voice is being made');
  await tick(); await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(api)), [{method:'POST', path:'tts_get_url', body:{engine_id:'tts.piper', message:'Hello there.', language:'en-GB', options:{voice:'en_GB-alan-medium'}}}]);
  const [audio] = run('globalThis.__audio');
  assert.equal(audio.src, 'https://ha.test/api/tts_proxy/own.mp3');
  assert.equal(stage.dataset.voice, 'speak');
  audio.l.ended();
  assert.equal(stage.dataset.voice, 'done');
  assert.equal(reply.textContent, 'Hello there.');
});

test('Voice: without an own voice nothing changes (assistant voice, end_stage tts); a failed own voice still shows the answer', async () => {
  const a = voiceCard();
  a.c.startAssist(); await tick(); await tick();
  assert.equal(a.runs[0].end_stage, 'tts');
  a.c.voiceStop();
  const b = voiceCard({voice:{e:'tts.gone', v:''}});
  b.c._hass.callApi = async () => { throw new Error('400'); };
  b.c.startAssist(); await tick(); await tick();
  b.emit({type:'intent-end', data:{intent_output:{response:{speech:{plain:{speech:'Okay.'}}}}}});
  await tick(); await tick();
  assert.equal(b.stage.dataset.voice, 'done');
  assert.equal(b.reply.textContent, 'Okay.');
});

test('Voice: the chosen voice survives the preference cleaner (saved to the HA account like other settings)', () => {
  const card = cardWith(makeHass({entities:[]}), {});
  card.setPrefs(q => { q.ui.orb_assist_voice = {e:'tts.piper', l:'en-GB', v:'en_GB-alan-medium', custom:true}; });
  assert.deepEqual(JSON.parse(JSON.stringify(card.uiPrefs().orb_assist_voice)), {e:'tts.piper', l:'en-GB', v:'en_GB-alan-medium', custom:true});
  card.setPrefs(q => { q.ui.orb_assist_voice = {e:'bad engine"><x', v:'a'}; });
  assert.equal(card.uiPrefs().orb_assist_voice, undefined, 'junk is dropped');
});

test('Voice: holding again while the answer is still shown asks the next question; while it works, a hold stops it', async () => {
  const {c, runs, emit} = voiceCard();
  c.startAssist(); await tick(); await tick();
  emit({type:'intent-end', data:{intent_output:{response:{speech:{plain:{speech:'Hi'}}}}}}); emit({type:'run-end'});
  assert.equal(c.voice.phase, 'done');
  c.startAssist(); await tick(); await tick();
  assert.equal(runs.length, 2);
  assert.equal(c.voice.phase, 'listen');
  c.startAssist();
  assert.equal(c.voice, null, 'a hold while listening still stops');
  assert.equal(runs.length, 2);
});

test('Voice: "Thinking…" ends with a message when HA goes quiet, never cuts off an answer being spoken', async () => {
  const {c, emit, reply} = voiceCard();
  c.startAssist(); await tick(); await tick();
  const v = c.voice;
  c.voiceStuck(v);
  assert.equal(v.phase, 'listen', 'not while listening');
  emit({type:'run-start', data:{runner_data:{stt_binary_handler_id:3}}}); emit({type:'stt-vad-end'});
  assert.equal(v.phase, 'think');
  assert.ok(v.watch, 'watchdog runs while thinking');
  c.voiceStuck(v);
  assert.equal(v.phase, 'done');
  assert.equal(v.error, true);
  assert.equal(reply.textContent, 'The assistant is not responding.');
  emit({type:'tts-end', data:{tts_output:{url:'/late.mp3'}}});
  assert.equal(v.phase, 'done', 'a late answer is ignored');
  c.voiceStop();
});

test('Settings say that the orb microphone needs HTTPS, only when the orb itself answers', async () => {
  const {c, settings} = setup();
  const note = /<p class="note-line[^"]*">The orb microphone needs a secure address \(HTTPS\)/;
  c.setPrefs(q=>{ q.ui.orb_assist = 'preferred'; });
  assert.match(await settings(), note);
  c.setPrefs(q=>{ q.ui.orb_assist_view = 'ha'; });
  assert.doesNotMatch(await settings(), note);
});

test('Settings explain how the home power is worked out', async () => {
  assert.match(await setup().settings(), /home = grid \+ solar \+ battery/);
});

test('Voice: an own voice that does not answer never hides the ready answer', async () => {
  const {c, emit, reply} = voiceCard({voice:{e:'tts.slow', v:''}});
  c._hass.callApi = () => new Promise(() => {});
  c.startAssist(); await tick(); await tick();
  emit({type:'stt-end', data:{stt_output:{text:'Hi'}}});
  emit({type:'intent-end', data:{intent_output:{response:{speech:{plain:{speech:'Hello there.'}}}}}});
  const v = c.voice;
  assert.equal(v.saying, true);
  assert.equal(v.watchMs, 15000, 'waits a short time for the voice, not a minute');
  c.voiceStuck(v);
  assert.equal(v.phase, 'done');
  assert.equal(reply.textContent, 'Hello there.');
  assert.ok(!v.error);
  c.voiceStop();
});

test('Voice: a chosen assistant that was deleted in HA is replaced by the default one, other errors are not repeated', async () => {
  const start = async (code, id) => {
    const h = voiceCard(), sub = h.c._hass.connection.subscribeMessage, tried = [];
    h.c._hass.connection.subscribeMessage = async (cb, msg) => { tried.push(msg.pipeline); if (msg.pipeline || id === 'preferred') throw {code}; return sub(cb, msg); };
    h.c.voiceStart(id); for (let i = 0; i < 6; i++) await tick();
    return {...h, tried};
  };
  const gone = await start('pipeline-not-found', 'deleted');
  assert.deepEqual(gone.tried, ['deleted', undefined]);
  assert.equal(gone.c.voice.phase, 'listen');
  gone.c.voiceStop();
  const other = await start('unknown_error', '01gpt');
  assert.deepEqual(other.tried, ['01gpt']);
  assert.equal(other.reply.textContent, 'The assistant is not responding.');
  other.c.voiceStop();
  const none = await start('pipeline-not-found', 'preferred');
  assert.equal(none.tried.length, 1);
  none.c.voiceStop();
});
