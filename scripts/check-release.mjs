import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('..',import.meta.url));
function verifyLanguageFiles(cwd,assets,flat = false) {
  const dist = flat ? cwd : path.join(cwd,'dist');
  const files = flat ? dist : path.join(dist,'i18n');
  const manifest = fs.readFileSync(path.join(dist,'languages.json'),'utf8');
  assert.equal(manifest,assets.manifest,'languages.json differs from the build catalog');
  const names = fs.readdirSync(files).filter(name=>name.startsWith('language-')).sort();
  assert.deepEqual(names,[...assets.files.keys()].sort(),'Wrong language asset set');
  for (const {filename,checksum} of JSON.parse(manifest)) {
    if (!filename) continue;
    const bytes = fs.readFileSync(path.join(files,filename));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),checksum,'Wrong language checksum: '+filename);
    assert(bytes.equals(assets.files.get(filename)),'Wrong language asset: '+filename);
  }
}

function verifyFonts(dir,files) {
  assert(files.size, 'No fonts in the release build');
  const names = fs.readdirSync(dir).filter(name=>name.startsWith('font-')).sort();
  assert.deepEqual(names,[...files.keys()].sort(),'Wrong font set');
  for (const [name, bytes] of files) assert(fs.readFileSync(path.join(dir,name)).equals(bytes),'Wrong font file: '+name);
}

if (process.argv[2] === '--assets') {
  assert(process.argv[3], 'Usage: node scripts/check-release.mjs --assets RELEASE_DIRECTORY');
  const {languageAssets} = await import('./i18n.mjs');
  const {fontFiles} = await import('./fonts.mjs');
  const source = fs.readFileSync(path.join(root,'src/aura-domu.js'),'utf8');
  const assets = languageAssets(source), fonts = fontFiles(source,root).files;
  verifyLanguageFiles(process.argv[3],assets,true);
  verifyFonts(process.argv[3],fonts);
  console.log(`Verified languages.json, ${assets.files.size} flat language assets and ${fonts.size} font files.`);
  process.exit(0);
}
const [version, baseline, devPath, devVersion] = process.argv.slice(2);
const candidateOnly = devPath === '--candidate-only' && devVersion == null;
const publicRef = process.env.AURA_PUBLIC_REF || 'origin/main';
const semver = /^\d+\.\d+\.\d+$/;
assert(semver.test(version) && /^v\d+\.\d+\.\d+$/.test(baseline) &&
  (candidateOnly || devPath && semver.test(devVersion)), 'Usage: node scripts/check-release.mjs VERSION vLAST_PUBLIC (--candidate-only | DEV_WORKTREE DEV_VERSION)');
const dev = candidateOnly ? null : path.resolve(devPath);
const git = (cwd, ...args) => execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const read = (cwd,file) => fs.readFileSync(path.join(cwd,file),'utf8');
const tests = JSON.parse(read(root,'scripts/release-regressions.json'));
const previous = git(root,'rev-parse',baseline+'^{commit}');
assert.equal(git(root,'rev-parse',publicRef), previous, 'Refresh origin/main and review the current public tag');
if (dev) assert.notEqual(git(root,'rev-parse','HEAD'),git(dev,'rev-parse','HEAD'),'Use a separate development checkout');

async function verify(cwd,expected) {
  assert.equal(git(cwd,'status','--porcelain'),'','Commit and review the exact tree before verification');
  git(cwd,'merge-base','--is-ancestor',previous,'HEAD');
  const src = read(cwd,'src/aura-domu.js');
  const {englishStrings, inject, languages, languageAssets} = await import(pathToFileURL(path.join(cwd,'scripts/i18n.mjs')).href);
  const ver = expected.replaceAll('.','\\.');
  assert.match(src.split(/\r?\n/,1)[0],new RegExp('^// .* · v'+ver+'$'),'Wrong source version');
  assert(new RegExp('AURA-DOMU %c v'+ver+' ').test(src),'Wrong console version');
  for (const file of ['src/aura-domu.js','docs/installation.md','docs/pl/installation.md','demo/index.html']) {
    const refs = [...read(cwd,file).matchAll(/aura-domu\.js\?v=(\d+\.\d+\.\d+)/g)];
    assert(refs.length && refs.every(ref=>ref[1] === expected),file+' has a missing or stale resource version');
  }
  const changelog = read(cwd,'CHANGELOG.md');
  const first = changelog.match(/^## .+/m)?.[0];
  assert.match(first || '',new RegExp('^## '+ver+'(?:$|\\s)'),'Wrong first changelog version');
  assert.match(changelog,new RegExp('^## '+baseline.slice(1).replaceAll('.','\\.')+'(?:$|\\s)','m'),'Missing public changelog entry');
  const manifest = JSON.parse(read(cwd,'hacs.json'));
  assert.equal(manifest.filename,'aura-domu.js');
  const dictionaries = languages(path.join(cwd,'i18n'));
  let code = src;
  const imageBuild = path.join(cwd,'scripts/header-images.mjs');
  if (cwd === root || fs.existsSync(imageBuild)) {
    const {headerImages} = await import(pathToFileURL(imageBuild).href);
    const images = headerImages(src,cwd);
    code = images.code;
    assert(images.files.size, 'No header images in the release build');
    const imageDir = path.join(cwd,'dist/img');
    const names = fs.readdirSync(imageDir).filter(name=>name.startsWith('header-')).sort();
    assert.deepEqual(names,[...images.files.keys()].sort(),'Wrong header image set');
    for (const [name, bytes] of images.files) {
      assert(fs.readFileSync(path.join(imageDir,name)).equals(bytes),'Wrong header image: '+name);
    }
  }
  const fontBuild = path.join(cwd,'scripts/fonts.mjs');
  if (cwd === root || fs.existsSync(fontBuild)) {
    const {fontFiles} = await import(pathToFileURL(fontBuild).href);
    const fonts = fontFiles(code,cwd);
    code = fonts.code;
    verifyFonts(path.join(cwd,'dist/fonts'),fonts.files);
  }
  const assets = languageAssets?.(code,dictionaries);
  if (assets) verifyLanguageFiles(cwd,assets);
  assert(read(cwd,'dist/aura-domu.js') === (assets?.code ?? inject(code,dictionaries)),'dist differs from the build input');
  const english = englishStrings(src);
  for (const locale of ['de','ro']) {
    assert(dictionaries[locale], 'Missing required locale: '+locale);
    const missing = Object.keys(english).filter(key=>!dictionaries[locale].strings[key]);
    assert(missing.length === 0, locale+' missing translations: '+missing.join(', '));
  }
  for (const key of tests.translationKeys) {
    assert(englishStrings(src)[key], 'Missing English string: '+key);
    for (const [locale,dictionary] of Object.entries(dictionaries)) {
      assert(dictionary.strings[key], 'Missing '+locale+' translation: '+key);
    }
  }
  for (const [feature,suites] of Object.entries(tests.features)) {
    for (const file of suites) assert(fs.existsSync(path.join(cwd,'tests',file)),feature+': missing '+file);
  }
  for (const args of [['--check','dist/aura-domu.js'],['scripts/i18n.mjs','check'],
    ['--test','tests/**/*.test.mjs']]) {
    execFileSync(process.execPath,args,{cwd,stdio:'inherit'});
  }
  console.log('Verified',expected,git(cwd,'rev-parse','HEAD'));
}

await verify(root,version);
if (dev) await verify(dev,devVersion);
