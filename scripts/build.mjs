// Copies src/aura-domu.js to dist/ after checking that the version in the header matches package/CHANGELOG.
// Usage: node scripts/build.mjs
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {languageAssets, languages} from './i18n.mjs';
import {headerImages} from './header-images.mjs';
import {fontFiles} from './fonts.mjs';

const src = fs.readFileSync('src/aura-domu.js', 'utf8');
const version = (src.match(/· v(\d+\.\d+\.\d+)/) || [])[1];
if (!version) throw new Error('No version in the src header');
if (!fs.readFileSync('CHANGELOG.md', 'utf8').includes(`## ${version}`)) throw new Error(`CHANGELOG.md has no entry for ${version}`);
execFileSync(process.execPath, ['--check', 'src/aura-domu.js'], {stdio: 'inherit'});
fs.mkdirSync('dist', {recursive: true});
// --dev: build roboczy do własnego HA — w konsoli „v0.x.y-dev.RRRRMMDDGGMM”, żeby było wiadomo, co jest wgrane
// (bez --dev plik dist to src z wklejonymi językami, tak jak sprawdza CI przed wydaniem)
const dev = process.argv.includes('--dev');
const stamp = new Date().toISOString().slice(0,16).replace(/[-:T]/g,'');
// Additional languages are loaded on demand.
const langs = languages();
const {code: pictured, files} = headerImages(src);
const {code, files: fonts} = fontFiles(pictured);
const imageDir = 'dist/img';
fs.mkdirSync(imageDir, {recursive: true});
for (const [name, bytes] of files) fs.writeFileSync(imageDir + '/' + name, bytes);
for (const name of fs.readdirSync(imageDir)) {
  if (/^header-[a-f0-9]{16}\.webp$/.test(name) && !files.has(name)) fs.unlinkSync(imageDir + '/' + name);
}
const fontDir = 'dist/fonts';
fs.mkdirSync(fontDir, {recursive: true});
for (const [name, bytes] of fonts) fs.writeFileSync(fontDir + '/' + name, bytes);
for (const name of fs.readdirSync(fontDir)) {
  if (/^font-[a-f0-9]{16}\.woff2$/.test(name) && !fonts.has(name)) fs.unlinkSync(fontDir + '/' + name);
}
const assets = languageAssets(code, langs);
const languageDir = 'dist/i18n';
fs.mkdirSync(languageDir, {recursive: true});
for (const [name, bytes] of assets.files) fs.writeFileSync(languageDir + '/' + name, bytes);
fs.writeFileSync('dist/languages.json', assets.manifest);
for (const name of fs.readdirSync(languageDir)) {
  if (/^language-[a-z0-9-]+-[a-f0-9]{16}\.json$/.test(name) && !assets.files.has(name)) fs.unlinkSync(languageDir + '/' + name);
}
const out = assets.code;
fs.writeFileSync('dist/aura-domu.js', dev ? out.replace(`%c v${version} '`, `%c v${version}-dev.${stamp} '`) : out);
// demo: adres pliku karty z numerem wersji, żeby GitHub Pages nie podawał starej kopii z pamięci podręcznej
const demo = 'demo/index.html';
if (fs.existsSync(demo)) {
  const html = fs.readFileSync(demo, 'utf8'), next = html.replace(/'\.\.\/dist\/aura-domu\.js(\?v=[^']*)?'/, `'../dist/aura-domu.js?v=${version}'`);
  if (next !== html) fs.writeFileSync(demo, next);
}
console.log(`dist/aura-domu.js · v${version}${dev ? `-dev.${stamp}` : ''} · ${out.length} B · języki: pl, en${Object.keys(langs).map(k=>`, ${k}`).join('')}`);
