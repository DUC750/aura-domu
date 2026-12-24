// camera window: a tap on the picture shows it full screen without redrawing it, so the stream is not interrupted
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const CAMS = [
  {id:'camera.garden', name:'Garden', state:'idle', platform:'generic', attrs:{entity_picture:'/api/camera_proxy/camera.garden?token=one'}},
  {id:'camera.picture', name:'Picture', state:'idle', platform:'generic', attrs:{entity_picture:'/local/picture.jpg'}},
  {id:'camera.off', name:'Off', state:'off', platform:'generic', attrs:{}},
];

// `native`: 'ok' = the browser opens full screen, 'refused' = it says no, 'missing' = no such function (Home Assistant app on iPhone)
function setup(native = 'ok') {
  const {AuraDomu, run} = loadCard();
  const c = new AuraDomu(), calls = [];
  c.config = {language:'en'};
  c._hass = makeHass({entities:CAMS});
  c.applyLang();
  c.queue = () => {};
  const button = {setAttribute(k,v) { this[k] = v; }}, head = {dataset:{part:'head'}}, part = {dataset:{part:'visual'}, matches:() => true};
  let shown = true;
  part.querySelector = () => shown ? button : null;
  const dialog = {children:[head,part], attrs:new Set(), toggleAttribute(k,on) { on ? this.attrs.add(k) : this.attrs.delete(k); },
    querySelector:s => s.includes('visual') ? part : s === '.pop-cam-full' && shown ? button : null};
  c.$ = s => s === '.aura-dialog' ? dialog : null;
  c.shadowRoot = {fullscreenElement:null};
  const doc = run('document');
  doc.fullscreenElement = null;
  doc.exitFullscreen = async () => { calls.push('exit'); c.shadowRoot.fullscreenElement = doc.fullscreenElement = null; };
  if (native !== 'missing') part.requestFullscreen = async () => {
    calls.push('request');
    if (native === 'refused') throw new TypeError('refused');
    c.shadowRoot.fullscreenElement = part; doc.fullscreenElement = {};
  };
  return {c, doc, button, head, part, dialog, calls, hide:() => { shown = false; }};
}
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const tap = c => c.click({target:{closest:s => s === 'button' ? {dataset:{act:'cam-full'}, setAttribute(){}} : null}, preventDefault(){}, stopPropagation(){}});

test('a tap opens full screen and the next one closes it', async () => {
  const {c, button, head, part, dialog, calls} = setup();
  c.popCamFull();
  assert.equal(button.title, 'Show full screen');
  tap(c); await flush();
  assert.ok(dialog.attrs.has('data-camfull'));
  assert.equal(button['aria-label'], 'Close full screen');
  assert.equal(head.inert, true, 'nothing behind the picture takes the focus');
  assert.equal(part.inert, false);
  tap(c); await flush();
  assert.ok(!dialog.attrs.has('data-camfull'));
  assert.equal(head.inert, false);
  assert.equal(button.title, 'Show full screen');
  assert.deepEqual(calls, ['request','exit']);
});

test('without browser full screen the picture still fills the window', async () => {
  for (const native of ['missing','refused']) {
    const {c, dialog, calls} = setup(native);
    tap(c); await flush();
    assert.ok(dialog.attrs.has('data-camfull'), native);
    tap(c); await flush();
    assert.ok(!dialog.attrs.has('data-camfull'), native);
    assert.ok(!calls.includes('exit'), native);
  }
});

test('a dashboard that is already full screen stays so after the camera is closed', async () => {
  const {c, doc, dialog, calls} = setup();
  doc.fullscreenElement = {};
  tap(c); await flush();
  assert.ok(dialog.attrs.has('data-camfull'));
  tap(c); await flush();
  assert.deepEqual(calls, []);
});

test('closed before the browser has opened full screen: it does not stay open', async () => {
  const {c, calls} = setup();
  tap(c); tap(c); await flush();
  assert.deepEqual(calls, ['request','exit']);
});

test('a camera that turns off leaves full screen', async () => {
  const {c, dialog, hide} = setup();
  tap(c); await flush();
  hide();
  c.popCamFull();
  assert.equal(c.camFull, false);
  assert.ok(!dialog.attrs.has('data-camfull'));
});

test('live and still pictures have the button, a camera that is off does not', () => {
  const {c} = setup();
  const html = id => c.popCamera(c.row(id));
  assert.match(html('camera.garden'), /<iframe.*data-act="cam-full"/);
  assert.match(html('camera.picture'), /<img.*data-act="cam-full"/);
  assert.doesNotMatch(html('camera.off'), /cam-full/);
  const before = html('camera.garden');
  c.camFull = true;
  assert.equal(html('camera.garden'), before, 'the same markup in both views, otherwise the stream would start again');
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /pop-cam-live" role="status">.*\$\{CAM_FULL_BTN\}/, 'the Home Assistant player has it too');
});
