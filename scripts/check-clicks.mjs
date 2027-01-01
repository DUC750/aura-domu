// Uses the demo like a person: opens every tab, clicks the buttons with a real mouse and checks that nothing breaks,
// then plays short scenarios (change, save, reload). Finds what the logic tests cannot see: a button covered by
// something else, an error after a click, a window that does not close, a setting lost after a reload.
//
//   npm i --no-save playwright-core        (once; uses the installed Chrome or Chromium)
//   node scripts/check-clicks.mjs                        everything
//   node scripts/check-clicks.mjs --only scenarios       or: --only tabs
//   node scripts/check-clicks.mjs --tabs ustawienia,pokoje --screens phone
//   node scripts/check-clicks.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
//
// Exit code 1 when something breaks; screenshots are written to docs/clicks (not committed).
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = name => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : null; };
let chromium;
try { ({chromium} = await import('playwright-core')); } catch { try { ({chromium} = await import('playwright')); } catch { console.error('Needs playwright-core: npm i --no-save playwright-core'); process.exit(2); } }

const chrome = arg('chrome') || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => fs.existsSync(p));
const SCREENS = {phone: {w: 390, h: 844, theme: 'light', touch: true}, tablet: {w: 820, h: 1180, theme: 'dark', touch: true}, desktop: {w: 1280, h: 800, theme: 'light'}};
const screens = (arg('screens') || Object.keys(SCREENS).join(',')).split(',');
const tabs = (arg('tabs') ?? ',pokoje,pokoje/salon,klimat,ogrzewanie,rolety,multimedia,pogoda,kalendarz,energia,ochrona,osoby,kosze,f1,pilka,wlasna-1,ustawienia').split(',');
const FOLDS = ['appearance', 'home', 'energy', 'heating', 'devices', 'diagnostics', 'advanced'];
const only = arg('only');
const outDir = path.join(root, 'docs', 'clicks');
fs.rmSync(outDir, {recursive: true, force: true});

const types = {'.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  let file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, ''));
  if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': types[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/demo/`;

const browser = await chromium.launch({executablePath: chrome});
const problems = new Map();
let clicks = 0, skipped = 0;
const report = async (page, where, what) => {
  if (problems.has(what)) { problems.get(what).push(where); return; }
  problems.set(what, [where]);
  fs.mkdirSync(outDir, {recursive: true});
  await page.screenshot({path: path.join(outDir, `${problems.size}-${where.replace(/[^\w-]+/g, '_').slice(0, 80)}.png`)}).catch(() => {});
};

async function open(name, query, tab, run) {
  const s = SCREENS[name];
  const ctx = await browser.newContext({viewport: {width: s.w, height: s.h}, hasTouch: Boolean(s.touch), reducedMotion: 'reduce'});
  // the demo needs nothing from the internet, and the result must not depend on it
  await ctx.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(`error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`); });
  page.on('dialog', d => void d.dismiss());
  page.errors = errors;
  // a fresh start: nothing left in the browser from the clicks before (keep: a reload by the user)
  page.start = async ({to = tab, keep = false} = {}) => {
    if (!keep && page.url().startsWith('http')) await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto('about:blank');
    await page.goto(`${base}?lang=en&theme=${s.theme}${query}${to ? `#${to}` : ''}`);
    await page.waitForFunction(() => [...window.auraDemo?.el?.shadowRoot?.querySelectorAll('section.inner, #home') || []].some(s => !s.hidden && s.querySelector('button')), null, {timeout: 15000});
    await settle(page);
  };
  try { await page.start(); await run(page); } finally { await ctx.close(); }
}
// the card draws in the next frame; two frames and a short pause cover the redraw after a click
const settle = (page, ms = 60) => page.evaluate(t => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, t)))), ms);

// runs in the page: what must be true after every click
function health() {
  const el = window.auraDemo.el, r = el.shadowRoot, out = [];
  const active = [...r.querySelectorAll('section.inner, #home')].filter(s => !s.hidden && s.getBoundingClientRect().height > 40);
  if (!active.length) out.push('the page is empty');
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 2) out.push(`the page is ${wide} px too wide`);
  const walk = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const bad = /\bundefined\b|\bNaN\b|\[object \w+\]|\bInvalid Date\b|\{(?:n|name|t|p|path)\}/.exec(n.data);
    if (bad && !n.parentElement?.closest('style,script,pre,textarea') && n.parentElement?.getClientRects().length) { out.push(`text shows "${bad[0]}"`); break; }
  }
  return out;
}
// runs in the page: marks the buttons to click, at most two of each kind
function markButtons(scope) {
  const el = window.auraDemo.el, r = el.shadowRoot, seen = new Map(), out = [];
  const top = [...r.querySelectorAll('dialog[open]')].at(-1);
  const from = scope === 'dialog' ? top : scope === 'page' ? null : r.querySelector(`details[data-fold="${scope}"] .settings-fold-body`);
  if (scope === 'dialog' && !top) return [];
  const list = from ? from.querySelectorAll('button,summary') : [...r.querySelectorAll('section.inner, #home')].filter(s => !s.hidden).flatMap(s => [...s.querySelectorAll('button,summary')]);
  for (const b of list) {
    if (b.disabled || !b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') continue;
    const d = {...b.dataset}, kind = [b.tagName, d.act || d.cmd || d.libraryCmd || '', d.mode || '', d.act || d.cmd ? '' : b.className].join('|');
    const n = seen.get(kind) || 0;
    if (n >= 2) continue;
    seen.set(kind, n + 1);
    out.push({attrs: Object.fromEntries([...b.attributes].filter(a => /^data-/.test(a.name)).map(a => [a.name, a.value])), cls: b.className, tag: b.tagName, text: (b.getAttribute('aria-label') || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)});
  }
  return out;
}
// runs in the page: the same button after a redraw
function findButton([b, scope]) {
  const r = window.auraDemo.el.shadowRoot, top = [...r.querySelectorAll('dialog[open]')].at(-1);
  const zones = scope === 'dialog' ? [top].filter(Boolean) : [...r.querySelectorAll('section.inner, #home')].filter(s => !s.hidden);
  const all = zones.flatMap(z => [...z.querySelectorAll(b.tag)]).filter(x => !x.disabled && x.getClientRects().length);
  const same = all.filter(x => Object.entries(b.attrs).every(([k, v]) => x.getAttribute(k) === v));
  return same.find(x => (x.getAttribute('aria-label') || x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) === b.text) || (Object.keys(b.attrs).length ? same[0] : null) || null;
}
const state = page => page.evaluate(() => { const e = window.auraDemo?.el; if (!e) return {left: true, dialogs: 0}; return {page: e.ui?.page, hash: location.hash, dialogs: e.shadowRoot.querySelectorAll('dialog[open]').length, path: location.pathname, edit: Boolean(e.tabEdit || e.editing || e.planEdit), cover: Boolean(e.shadowRoot.querySelector('.saver:not([hidden])')?.getClientRects().length)}; });

async function clickOne(page, where, button, scope) {
  const handle = (await page.evaluateHandle(findButton, [button, scope])).asElement();
  if (!handle) { skipped++; return false; }
  const name = button.attrs['data-act'] || button.attrs['data-cmd'] || button.attrs['data-library-cmd'] || button.cls || button.tag;
  const at = `${where} › ${name} "${button.text}"`;
  page.errors.length = 0;
  try {
    await handle.click({timeout: 1500}).catch(async e => {
      if (!/class="toast"[^\n]*intercepts pointer events/.test(e.message)) throw e;
      // a short message at the bottom covers the button: wait until it is gone, then once more
      await page.waitForFunction(() => ![...window.auraDemo.el.shadowRoot.querySelectorAll('.toast')].some(t => t.getClientRects().length), null, {timeout: 15000}).catch(() => {});
      await handle.click({timeout: 1500});
    });
    clicks++;
  } catch (e) {
    // gone after a redraw is fine; covered by something else is not
    const blocked = /<[^>]+>[^\n]*intercepts pointer events/.exec(e.message);
    if (blocked && await handle.isVisible().catch(() => false)) await report(page, at, `button ${name} cannot be clicked: ${blocked[0].slice(0, 160)}`);
    return false;
  }
  await settle(page);
  for (const e of page.errors.splice(0)) await report(page, at, `${name}: ${e}`);
  if (!(await state(page)).left) for (const h of await page.evaluate(health)) await report(page, at, `after ${name}: ${h}`);
  return true;
}

async function sweep(name, tab, fold = null) {
  const where = `${name} #${tab || 'home'}${fold ? ` ${fold}` : ''}`;
  await open(name, tab.startsWith('wlasna') ? '&own_tab' : '', tab, async page => {
    for (const h of await page.evaluate(health)) await report(page, where, `on opening ${tab || 'home'}: ${h}`);
    const unfold = async () => { if (fold) { await page.evaluate(key => { window.auraDemo.el.shadowRoot.querySelectorAll(`details[data-fold="${key}"], details[data-fold="${key}"] .settings-topic`).forEach(d => { d.open = true; }); }, fold); await settle(page); } };
    await unfold();
    const first = await state(page), buttons = await page.evaluate(markButtons, fold || 'page');
    if (!buttons.length) await report(page, where, `no buttons on ${tab || 'home'}`);
    for (const button of buttons) {
      if (!await clickOne(page, where, button, 'page')) {
        // a slow click can run out of time and still open a window: it must not cover the next buttons
        if ((await state(page)).dialogs) { await page.start(); await unfold(); }
        continue;
      }
      if (button.tag === 'SUMMARY') await unfold(); // a click on a heading closes it together with its buttons
      let now = await state(page);
      if (now.dialogs) {
        // one level deeper: the buttons of the window, then it must close with Escape
        for (const inner of (await page.evaluate(markButtons, 'dialog')).slice(0, 8)) {
          if (!(await state(page)).dialogs) break;
          await clickOne(page, `${where} › ${button.attrs['data-act'] || button.text}`, inner, 'dialog');
        }
        for (let i = 0; i < 4 && (await state(page)).dialogs; i++) { await page.keyboard.press('Escape'); await settle(page); }
        now = await state(page);
        if (now.dialogs) await report(page, where, `window after ${button.attrs['data-act'] || button.text} does not close with Escape`);
      }
      if (now.left || Object.keys(first).some(k => now[k] !== first[k])) { await page.start(); await unfold(); }
    }
  });
}

// Short stories: a change must be visible, and must still be there after a reload.
const check = (ok, what) => { if (!ok) throw new Error(what); };
const btn = (page, sel) => page.locator(sel).filter({visible: true}).first();
const click = async (page, sel) => { await btn(page, sel).click(); clicks++; await settle(page, 150); };
const reload = async page => { await page.waitForTimeout(1200); await page.start({keep: true}); };
// like opening Aura on another device: only the Home Assistant account survives, nothing kept in this browser
const otherDevice = async page => { await page.waitForTimeout(1200); await page.evaluate(() => localStorage.clear()); await page.start({keep: true}); };
const fold = (page, key) => page.evaluate(k => { window.auraDemo.el.shadowRoot.querySelectorAll(`details[data-fold="${k}"], details[data-fold="${k}"] .settings-topic`).forEach(d => { d.open = true; }); }, key);
const SCENARIOS = {
  'a light switches on and off': ['', 'pokoje/salon', async page => {
    const on = () => page.evaluate(() => window.auraDemo.el._hass.states['light.salon_sufit'].state);
    const sel = '.toggle[data-act="toggle"][data-id="light.salon_sufit"]', before = await on();
    await click(page, sel); check(await on() !== before, 'the light did not change');
    await click(page, sel); check(await on() === before, 'the light did not change back');
  }],
  'several tiles are hidden at once and one Undo brings them back': ['', 'pokoje/salon', async page => {
    const tiles = () => page.evaluate(() => window.auraDemo.el.shadowRoot.querySelectorAll('#room-body .tile-mark, #room-body .tile-pick').length);
    await click(page, '.room-edit'); const before = await tiles();
    await click(page, '[data-act="marks-start"]');
    await click(page, '.tile-mark[data-val="entity:light.salon_sufit"]'); await click(page, '[data-act="marks-section"]');
    await click(page, '[data-act="marks-hide"]'); check(await tiles() <= before - 2, 'the tiles are still there');
    await click(page, '[data-act="draft-undo"]'); check(await tiles() === before, 'Undo did not bring them all back');
    await click(page, '[data-act="draft-cancel"]');
  }],
  'ticked garden zones run one after another and stop': ['&watering', 'pokoje/ogrod', async page => {
    const on = () => page.evaluate(() => Object.values(window.auraDemo.el._hass.states).filter(s => s.entity_id.startsWith('switch.ogrod_podlewanie_') && s.state === 'on').map(s => s.entity_id.slice(-1)).join());
    const queue = () => page.evaluate(() => Object.values(window.auraDemo.el._hass.states).filter(s => s.entity_id.startsWith('script.aura_domu_watering_') && s.state === 'on').length);
    await click(page, '.watering [data-act="watering-min"][data-step="1"][data-id$="_2"]');
    check(await btn(page, '.water-row input[data-id$="_2"]').inputValue() === '11', 'the minutes did not change');
    await click(page, '.water-tick[data-id$="_2"]'); await click(page, '.water-tick[data-id$="_4"]');
    await click(page, '.watering [data-act="watering-start"]'); await page.waitForTimeout(700); check(await on() === '2' && await queue() === 1, 'the zones did not start');
    await click(page, '.watering [data-act="watering-stop"]'); check(await on() === '' && await queue() === 0, 'the watering did not stop');
    await click(page, '.watering [data-act="garden-open"]'); await page.waitForTimeout(600);
    check((await state(page)).page === 'settings', 'the zones did not open in Settings');
    await click(page, '.garden-row [data-act="garden-move"][data-dir="1"]');
    await click(page, '.garden-name'); check((await state(page)).dialogs === 1, 'the name did not open');
  }],
  'plain valves added in Settings become one tile': ['&valves', 'ustawienia', async page => {
    const on = () => page.evaluate(() => Object.values(window.auraDemo.el._hass.states).filter(s => s.entity_id.startsWith('valve.ogrod_') && s.state === 'open').map(s => s.entity_id).join());
    const choose = async (role, ids) => { await click(page, `[data-id="garden|own1|${role}"]`); for (const id of ids) await click(page, `.pick-dialog [data-val="${id}"]`); if (role !== 'room') await click(page, '.pick-dialog .mini[data-act="pick-close"]'); };
    await page.evaluate(() => window.auraDemo.el.openSettingsAt('devices', '#garden-settings')); await page.waitForTimeout(600);
    await click(page, '[data-act="garden-add"]');
    await choose('zones', ['valve.ogrod_trawnik', 'valve.ogrod_rabaty']); await choose('room', ['ogrod']);
    await page.evaluate(() => { location.hash = '#pokoje/ogrod'; }); await page.waitForTimeout(600);
    await click(page, '.water-zone[data-id="valve.ogrod_rabaty"]'); check(await on() === 'valve.ogrod_rabaty', 'the valve did not open');
    await click(page, '.watering [data-act="watering-stop"]'); check(await on() === '', 'the valve did not close');
  }],
  'a room opens from Home and goes back': ['', '', async page => {
    await click(page, '#home .room-hit[data-room="salon"]');
    check((await state(page)).hash === '#pokoje/salon', 'the room did not open');
    await click(page, 'section.inner .quiet[data-go="rooms"]');
    check((await state(page)).page === 'rooms', 'the way back does not lead to Rooms');
  }],
  'a language change follows the account to another device': ['&account', '', async page => {
    await click(page, '[data-act="pick"][data-pick="lang"]');
    await click(page, '[data-act="pick-set"][data-val="pl"]');
    const pl = () => page.evaluate(() => window.auraDemo.el.shadowRoot.querySelector('[data-go="rooms"]').textContent.includes('Pokoje'));
    check(await pl(), 'the language did not change'); await otherDevice(page); check(await pl(), 'the language is lost on another device');
  }],
  'a hidden tab stays hidden after a reload and comes back': ['&account', 'ustawienia', async page => {
    const sel = '[data-act="tab-toggle"][data-tab="weather"]', inMenu = () => page.evaluate(() => Boolean(window.auraDemo.el.shadowRoot.querySelector('[data-go="weather"][data-slot]:not([hidden])')));
    check(await inMenu(), 'Weather is missing at the start');
    await fold(page, 'appearance'); await click(page, sel); check(!await inMenu(), 'the tab is still in the menu');
    await reload(page); check(!await inMenu(), 'the tab came back after a reload');
    await fold(page, 'appearance'); await click(page, sel); check(await inMenu(), 'the tab did not come back');
  }],
  'a tab is hidden from its own page and comes back in Settings': ['&account', 'pogoda', async page => {
    const inMenu = () => page.evaluate(() => Boolean(window.auraDemo.el.shadowRoot.querySelector('[data-go="weather"][data-slot]:not([hidden])')));
    await click(page, '#weather [data-act="hero-tools"], #weather [data-act="tab-edit"]'); await click(page, '#weather [data-act="tab-hide-page"]');
    check(!await inMenu(), 'the tab is still in the menu'); check((await state(page)).page === 'home', 'Home did not open');
    await page.evaluate(() => window.auraDemo.el.openSettingsAt('appearance', '#menu-tabs')); await page.waitForTimeout(600);
    await click(page, '[data-act="tab-toggle"][data-tab="weather"]'); check(await inMenu(), 'the tab did not come back');
  }],
  'the layout editor opens and Cancel closes it': ['&account', '', async page => {
    await click(page, '#home [data-act="tab-edit"]'); check((await state(page)).edit || await btn(page, '[data-act="draft-cancel"]').isVisible(), 'the editor did not open');
    await click(page, '[data-act="draft-cancel"]'); check(!await btn(page, '[data-act="draft-cancel"]').isVisible(), 'the editor did not close');
  }],
  'the full football table opens and closes': ['', 'pilka', async page => {
    const rows = () => page.evaluate(() => window.auraDemo.el.shadowRoot.querySelector('section.inner:not([hidden])').scrollHeight);
    const before = await rows();
    await click(page, '[data-act="fb-table"]'); check(await rows() > before, 'the table did not get longer');
    await click(page, '[data-act="fb-table"]'); check(await rows() === before, 'the table did not get shorter again');
  }],
  'a window closes with Escape': ['', 'pokoje/salon', async page => {
    await click(page, '.entity-main[data-id="light.salon_sufit"]'); check((await state(page)).dialogs === 1, 'the window did not open');
    await page.keyboard.press('Escape'); await settle(page, 150); check((await state(page)).dialogs === 0, 'the window did not close');
  }],
};
async function scenario(name, title) {
  const [query, tab, run] = SCENARIOS[title];
  await open(name, query, tab, async page => {
    try { await run(page); } catch (e) { await report(page, `${name} ${title}`, `scenario "${title}": ${String(e.message).split('\n')[0]}`); }
    for (const e of page.errors) await report(page, `${name} ${title}`, `scenario "${title}": ${e}`);
  });
}

const jobs = [];
if (only !== 'scenarios') for (const name of screens) for (const tab of tabs) for (const fold of tab === 'ustawienia' ? FOLDS : [null]) jobs.push([`${name} #${tab || 'home'}${fold ? ` ${fold}` : ''}`, () => sweep(name, tab, fold)]);
if (only !== 'tabs') for (const name of screens) for (const title of Object.keys(SCENARIOS)) jobs.push([`${name} ${title}`, () => scenario(name, title)]);
jobs.sort(([a], [b]) => /ustawienia/.test(b) - /ustawienia/.test(a));
const work = async () => { for (let job; (job = jobs.shift());) { const t = Date.now(); try { await job[1](); } catch (e) { problems.set(`${job[0]}: ${String(e.message).split('\n')[0]}`, [job[0]]); } if (process.argv.includes('--time')) console.log(job[0], Date.now() - t); } };
await Promise.all(Array.from({length: Math.max(2, Math.min(6, os.cpus().length - 2))}, work));
await browser.close();
server.close();
for (const [what, where] of problems) console.log(`✖ ${what}\n    ${where.slice(0, 4).join(' | ')}${where.length > 4 ? ` | +${where.length - 4}` : ''}`);
console.log(`${clicks} clicks, ${skipped} buttons gone before their turn, ${problems.size} problems`);
process.exit(problems.size ? 1 : 0);
