// Takes README screenshots from the demo page with headless Chrome.
// Usage: serve the repo root on http://127.0.0.1:8788, then: node scripts/screenshots.mjs "<path to chrome.exe>"
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {headerPicturesReady} from './header-pictures.mjs';

const chrome = process.argv[2];
const out = path.resolve('docs/screenshots');
fs.mkdirSync(path.join(out, 'pl'), {recursive: true});
const shots = [
  ['home', 'light', '', [1300, 1000]], ['home-dark', 'dark', '', [1300, 1000]],
  ['rooms', 'light', 'pokoje', [1300, 760]], ['room', 'light', 'pokoje/salon', [1300, 1000]],
  ['climate', 'light', 'klimat', [1300, 1000]], ['heating', 'light', 'ogrzewanie', [1300, 1050], '', 'heat_tab'], ['heating-flat', 'light', 'ogrzewanie', [1300, 1500], '', 'heating=rooms&heat_tab'],
  ['weather', 'light', 'pogoda', [1300, 1000]], ['weather-dark', 'dark', 'pogoda', [1300, 1000]],
  ['energy', 'light', 'energia', [1300, 760]], ['security', 'dark', 'ochrona', [1300, 1000]],
  ['bins', 'light', 'kosze', [1300, 900], '', 'bins=tab'], ['f1', 'light', 'f1', [1300, 1000]], ['football', 'light', 'pilka', [1300, 1000]], ['persons', 'light', 'osoby', [1300, 1300]],
  ['settings', 'light', 'ustawienia', [1300, 1000]],
  ['media', 'light', 'multimedia', [1300, 1000]], ['calendar', 'light', 'kalendarz', [1300, 1000]], ['blinds', 'light', 'rolety', [1300, 1000]], ['mobile', 'light', '', [500, 920], 'phone.html'], ['mobile-room', 'dark', 'pokoje/kuchnia', [500, 920], 'phone.html'],
];
// Website copies: light and dark in every language the site offers, in site-shots/<lang>/.
const langs = ['de', 'en', 'es', 'fr', 'hu', 'it', 'nl', 'pl', 'pt', 'ru', 'sv'];
const tabs = {rooms: 'rooms', room: 'room', climate: 'climate', heating: 'heating', weather: 'weather', energy: 'energy', security: 'security', bins: 'bins', f1: 'f1', settings: 'settings', home: 'hero', mobile: 'mobile'};
const readme = [...shots];
// The same pictures in Polish for README.pl.md, docs/pl and the Polish help page.
for (const [name, theme, hash, size, page = '', extra = ''] of readme) shots.push([`pl/${name}`, theme, hash, size, page, [extra, 'lang=pl'].filter(Boolean).join('&')]);
for (const lang of langs) {
  for (const [name, , hash, size, page = '', extra = ''] of readme) {
    const out2 = tabs[name];
    if (!out2) continue;
    const query = [extra, `lang=${lang}`].filter(Boolean).join('&');
    for (const theme of ['light', 'dark']) {
      const file = out2 === 'hero' || out2 === 'mobile' ? (out2 === 'hero' ? `hero-${theme}` : theme === 'light' ? 'mobile' : 'mobile-room') : theme === 'light' ? out2 : `${out2}-dark`;
      shots.push([`../../site-shots/${lang}/${file}`, theme, out2 === 'mobile' && theme === 'dark' ? 'pokoje/kuchnia' : hash, size, page, query]);
    }
  }
}
for (const lang of langs) fs.mkdirSync(path.resolve('site-shots', lang), {recursive: true});
const only = process.argv.slice(3);
const at = '19:30';
// Tabs whose header has a picture file: without it the run fails instead of publishing an empty header.
const pictureTabs = ['pokoje', 'klimat', 'ogrzewanie', 'ochrona', 'kosze', 'pilka', 'osoby', 'ustawienia'];
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-shots-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--force-prefers-reduced-motion',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const sleep = ms => new Promise(done => setTimeout(done, ms));

// Minimal DevTools connection (Node has WebSocket built in, so no package is needed).
async function connect() {
  const address = await new Promise((done, fail) => {
    let text = '';
    const timer = setTimeout(() => fail(new Error('Chrome did not start')), 30000);
    browser.on('error', fail);
    browser.on('exit', code => fail(new Error(`Chrome closed (${code})`)));
    browser.stderr.on('data', data => {
      text += data;
      const m = /DevTools listening on (ws:\S+)/.exec(text);
      if (m) { clearTimeout(timer); done(m[1]); }
    });
  });
  const socket = new WebSocket(address);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('No connection to Chrome')); });
  const waiting = new Map();
  let last = 0;
  socket.onmessage = event => {
    const message = JSON.parse(event.data), call = waiting.get(message.id);
    if (!call) return;
    waiting.delete(message.id);
    if (message.error) call.fail(new Error(message.error.message)); else call.done(message.result);
  };
  socket.onclose = () => { for (const call of waiting.values()) call.fail(new Error('Chrome closed')); waiting.clear(); };
  return (method, params = {}, sessionId) => new Promise((done, fail) => {
    waiting.set(++last, {done, fail});
    socket.send(JSON.stringify({id: last, method, params, sessionId}));
  });
}

async function shoot(send, [name, theme, hash, [width, height], page = '', extra = '']) {
  const file = path.join(out, `${name}.png`);
  // at=: the same evening time on every run, so the clock and greeting do not depend on when the workflow ran.
  const url = `http://127.0.0.1:8788/demo/${page}?theme=${theme}&at=${at}${extra ? `&${extra}` : ''}${hash ? `#${hash}` : ''}`;
  // A context of its own for every picture: nothing remembered from the previous one.
  const {browserContextId} = await send('Target.createBrowserContext');
  try {
    const {targetId} = await send('Target.createTarget', {url: 'about:blank', browserContextId, width, height});
    const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
    await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false}, sessionId);
    const {errorText} = await send('Page.navigate', {url}, sessionId);
    if (errorText) throw new Error(errorText);
    const evaluate = async expression => {
      const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true}, sessionId);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    await sleep(2500); // the demo draws its data and charts
    const problem = await evaluate(`(${headerPicturesReady})(${pictureTabs.includes(hash)})`);
    if (problem) throw new Error(problem);
    const {data} = await send('Page.captureScreenshot', {format: 'png'}, sessionId);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(name, fs.statSync(file).size);
  } finally { await send('Target.disposeBrowserContext', {browserContextId}).catch(() => {}); }
}

const failed = [];
try {
  const send = await connect();
  const queue = shots.filter(([name]) => !only.length || only.includes(name));
  await Promise.all(Array.from({length: 4}, async () => {
    for (let shot; (shot = queue.shift());) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try { await shoot(send, shot); break; }
        catch (error) {
          console.error(`${shot[0]}: ${error.message} (attempt ${attempt} of 3)`);
          if (attempt === 3) failed.push(shot[0]);
        }
      }
    }
  }));
} finally {
  const closed = browser.exitCode === null ? new Promise(done => browser.once('exit', done)) : null;
  browser.kill();
  await closed;
  try { fs.rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200}); } catch {}
}
if (failed.length) {
  console.error(`No good screenshot of: ${failed.join(', ')}`);
  process.exitCode = 1;
}
