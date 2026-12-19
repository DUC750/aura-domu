// Takes README screenshots from the demo page with headless Chrome.
// Usage: serve the repo root on http://127.0.0.1:8788, then: node scripts/screenshots.mjs "<path to chrome.exe>"
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const chrome = process.argv[2];
const out = path.resolve('docs/screenshots');
fs.mkdirSync(out, {recursive: true});
const shots = [
  ['home', 'light', '', [1300, 1000]], ['home-dark', 'dark', '', [1300, 1000]],
  ['rooms', 'light', 'pokoje', [1300, 760]], ['room', 'light', 'pokoje/salon', [1300, 1000]],
  ['climate', 'light', 'klimat', [1300, 1000]], ['heating', 'light', 'ogrzewanie', [1300, 1050]], ['heating-flat', 'light', 'ogrzewanie', [1300, 1500], '', 'heating=rooms'],
  ['weather', 'light', 'pogoda', [1300, 1000]], ['weather-dark', 'dark', 'pogoda', [1300, 1000]],
  ['energy', 'light', 'energia', [1300, 760]], ['security', 'dark', 'ochrona', [1300, 1000]],
  ['bins', 'light', 'kosze', [1300, 900], '', 'bins=tab'], ['f1', 'light', 'f1', [1300, 1000]], ['football', 'light', 'pilka', [1300, 1000]], ['persons', 'light', 'osoby', [1300, 1300]],
  ['settings', 'light', 'ustawienia', [1300, 1000]], ['mobile', 'light', '', [500, 920], 'phone.html'], ['mobile-room', 'dark', 'pokoje/kuchnia', [500, 920], 'phone.html'],
];
// Website copies: light and dark in every language the site offers, in site-shots/<lang>/.
const langs = ['de', 'en', 'es', 'fr', 'hu', 'it', 'nl', 'pl', 'pt', 'ru', 'sv'];
const tabs = {rooms: 'rooms', room: 'room', climate: 'climate', heating: 'heating', weather: 'weather', energy: 'energy', security: 'security', bins: 'bins', f1: 'f1', settings: 'settings', home: 'hero', mobile: 'mobile'};
const readme = [...shots];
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
for (const [name, theme, hash, [w, h], page = '', extra = ''] of shots) {
  if (only.length && !only.includes(name)) continue;
  const file = path.join(out, `${name}.png`);
  // at=: the same evening time on every run, so the clock and greeting do not depend on when the workflow ran.
  const url = `http://127.0.0.1:8788/demo/${page}?theme=${theme}&at=${at}${extra ? `&${extra}` : ''}${hash ? `#${hash}` : ''}`;
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-prefers-reduced-motion', `--user-data-dir=${path.join(out, '.profile-' + name.replace(/[./]+/g, '-'))}`,
    `--window-size=${w},${h}`, '--virtual-time-budget=7000', '--force-device-scale-factor=1', `--screenshot=${file}`, url], {stdio: 'ignore'});
  try { fs.rmSync(path.join(out, '.profile-' + name.replace(/[./]+/g, '-')), {recursive: true, force: true, maxRetries: 5, retryDelay: 200}); } catch {}
  console.log(name, fs.statSync(file).size);
}
