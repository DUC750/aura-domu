// Website screenshots of recent features. Drives the demo page like a user (clicks, opens popups),
// which the plain URL screenshots in screenshots.mjs cannot do.
//
// Usage: serve the repo root on http://127.0.0.1:8788, then:
//   node scripts/feature-shots.mjs "<path to chrome>" [key ...]   ("-" = Playwright's own Chromium)
//   node scripts/feature-shots.mjs --check                          (only warn about changelog lines without a picture)
// Needs playwright-core (CI: npm i --no-save playwright-core). Writes site-shots/<lang>/new-<key>[-dark].png;
// to-webp.py converts them and the website pulls them from the site-screenshots branch.
//
// The key ties a picture to a changelog line: the issue number from "- **Title (#301):** ..." or, when the
// line has no number, the title in lower case with dashes ("Languages in Settings" -> "languages-in-settings").
// The website shows "new-<key>.webp" on the card of that line, and plain text when there is no picture.
// To add a feature: add an entry to `shots` below. No entry, no picture, nothing breaks.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {headerPicturesReady} from './header-pictures.mjs';

// steps: ['click', selector] | ['wait', ms] | ['scroll', selector] (element in the middle of the page)
//        | ['top', selector] (element just below the top bar)
const shots = [
  // 0.19.72
  {key: '301', hash: 'osoby', steps: [['click', '.person-head[data-act="details"]'], ['wait', 900]]},
  // 0.19.71
  {key: 'languages-in-settings', hash: 'ustawienia', steps: [['click', '[data-settings-section="appearance"]'], ['click', '.settings-language summary'], ['top', '.settings-language']]},
];

// Warns about lines of the newest changelog entry that have no picture of their own (the website then shows
// the screenshot of the matching tab instead). Runs without a browser: node scripts/feature-shots.mjs --check
function checkChangelog() {
  const log = fs.readFileSync('CHANGELOG.md', 'utf8');
  const newest = log.split(/^## /m)[1] || '';
  const keys = new Set(shots.map(shot => shot.key));
  const missing = [];
  for (const line of newest.split('\n')) {
    const m = /^- (?:EN: )?\*\*(.+?)\*\*/.exec(line);
    if (!m) continue;
    const num = /#(\d+)/.exec(m[1]);
    const title = m[1].replace(/\s*\(#\d+(?:,\s*#\d+)*\)/g, '').replace(/[\s:]+$/, '');
    const key = num ? num[1] : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!keys.has(key)) missing.push(`${title} (key ${key})`);
  }
  for (const item of missing) console.log(`::warning title=No feature screenshot::${item}: add an entry to scripts/feature-shots.mjs, otherwise the website card shows the matching tab screenshot.`);
  console.log(missing.length ? `${missing.length} changelog line(s) without their own screenshot.` : 'Every line of the newest changelog entry has a screenshot.');
}
if (process.argv[2] === '--check') { checkChangelog(); process.exit(0); }
checkChangelog();

const require = createRequire(import.meta.url);
let chromium;
try { ({chromium} = require('playwright-core')); } catch { ({chromium} = require('playwright')); }

const langs = ['de', 'en', 'es', 'fr', 'hu', 'it', 'nl', 'pl', 'pt', 'ru', 'sv'];
const chromePath = process.argv[2];
const only = process.argv.slice(3);
const base = 'http://127.0.0.1:8788/demo/';
const at = '19:30'; // the same evening time on every run, like screenshots.mjs

const browser = await chromium.launch(chromePath && chromePath !== '-' ? {executablePath: chromePath} : {});
for (const lang of (process.env.SHOT_LANGS ? process.env.SHOT_LANGS.split(',') : langs)) {
  fs.mkdirSync(path.resolve('site-shots', lang), {recursive: true});
  for (const theme of ['light', 'dark']) {
    for (const shot of shots) {
      if (only.length && !only.includes(shot.key)) continue;
      // 1280 x 960 layout pixels at scale 0.75 = 960 x 720 picture, like the cards on the website.
      const ctx = await browser.newContext({viewport: {width: 1280, height: 960}, deviceScaleFactor: 0.75, reducedMotion: 'reduce'});
      const page = await ctx.newPage();
      await page.goto(`${base}?theme=${theme}&at=${at}&lang=${lang}#${shot.hash}`, {waitUntil: 'load'});
      await page.waitForSelector('aura-domu', {timeout: 15000});
      await page.waitForTimeout(2500);
      let ok = true;
      for (const [kind, arg] of shot.steps) {
        try {
          if (kind === 'click') await page.locator(arg).first().click({timeout: 5000});
          else if (kind === 'scroll') await page.locator(arg).first().evaluate(el => el.scrollIntoView({block: 'center'}));
          else if (kind === 'top') await page.locator(arg).first().evaluate(el => { el.scrollIntoView({block: 'start'}); window.scrollBy(0, -90); });
          else if (kind === 'wait') await page.waitForTimeout(arg);
        } catch (e) {
          ok = false;
          console.error(`skipped ${shot.key} (${lang}, ${theme}): ${kind} ${arg}: ${String(e.message).split('\n')[0]}`);
          break;
        }
        await page.waitForTimeout(250);
      }
      const problem = ok ? await page.evaluate(`(${headerPicturesReady})(false)`) : '';
      if (problem) {
        ok = false;
        console.error(`skipped ${shot.key} (${lang}, ${theme}): ${problem}`);
      }
      if (ok) {
        const file = path.resolve('site-shots', lang, `new-${shot.key}${theme === 'dark' ? '-dark' : ''}.png`);
        await page.screenshot({path: file});
        console.log(path.relative('.', file), fs.statSync(file).size);
      }
      await ctx.close();
    }
  }
}
await browser.close();
