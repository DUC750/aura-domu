import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
import {languages} from '../scripts/i18n.mjs';

const dist = new URL('../dist/',import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('languages.json',dist),'utf8'));

function start(language,{storage,missing = false,invalid = false,setup = ''} = {}) {
  const calls = [];
  const harness = loadCard({storage, fetchLanguage:async (url,options)=>{
    calls.push({url: String(url),integrity:options.integrity});
    if (missing) return new Response('',{status:404});
    const bytes = readFileSync(new URL('i18n/'+url.pathname.split('/').pop(),dist));
    return new Response(invalid ? '{}' : bytes);
  }});
  if (setup) harness.run(setup);
  const card = new harness.AuraDomu();
  card._hass = {...makeHass({}),user:{id:'language-test'},locale:{language}};
  card.queue = () => {};
  card.applyLang();
  return {card,calls,storage:harness.storage};
}

test('built-in English and Polish require no locale request', () => {
  for (const language of ['en','pl']) {
    const {card,calls} = start(language);
    assert.equal(card.lang,language);
    assert.deepEqual(calls,[]);
  }
});

test('one requested dictionary is loaded and reused after a reload', async () => {
  const first = start('de-DE');
  first.card.applyLang();
  await first.card.languageTask;
  assert.equal(first.card.lang,'de');
  assert.equal(first.calls.length,1);
  assert.match(first.calls[0].url,/\/i18n\/language-de-/);
  assert.match(first.calls[0].integrity,/^sha256-/);
  const next = start('de',{storage:first.storage,missing:true});
  await next.card.languageTask;
  assert.equal(next.card.lang,'de');
  assert.deepEqual(next.calls,[]);
});

test('missing or invalid language assets leave English active', async () => {
  for (const config of [{missing:true},{invalid:true}]) {
    const {card,calls} = start('fr',config);
    await card.languageTask;
    assert.equal(card.lang,'en');
    assert.equal(card.languageError,'Français');
    assert.equal(calls.length,1);
    assert.match(card.renderLanguageSettings(),/Aura is using English/);
  }
});

// #434: the page was open during an update, so its language file is gone
function otherVersion(change = ()=>{}) {
  const lang = JSON.parse(readFileSync(new URL('i18n/'+manifest.find(entry=>entry.code === 'de').filename,dist)));
  change(lang);
  const text = JSON.stringify(lang);
  return createHash('sha256').update(text).digest('hex')+'\n'+text;
}

test('a missing language file falls back to the copy stored by another version', async () => {
  const stored = otherVersion(lang=>{ lang.strings['Język'] = 'Sprache (0.19)'; });
  const {card,calls,storage} = start('de',{storage:new Map([['aura-domu:language:de',stored]]),missing:true});
  await card.languageTask;
  assert.equal(calls.length,1);
  assert.equal(card.lang,'de');
  assert.equal(card.languageError,'');
  const settings = card.renderLanguageSettings();
  assert.match(settings,/Sprache \(0\.19\)/);
  assert(Array.from(card.pickOptions('lang').options,([code])=>code).includes('de'));
  assert.equal(storage.get('aura-domu:language:de'),stored);
  // the file of this version is not installed, and the next start asks for it again
  assert(!storage.has('aura-domu:language-installed:de'));
  const next = start('de',{storage});
  await next.card.languageTask;
  assert.equal(next.calls.length,1);
  assert.doesNotMatch(next.card.renderLanguageSettings(),/Sprache \(0\.19\)/);
});

test('texts missing in the copy of another version appear in English', async () => {
  const stored = otherVersion(lang=>{ delete lang.strings['Język']; });
  const {card} = start('de',{storage:new Map([['aura-domu:language:de',stored]]),missing:true});
  await card.languageTask;
  assert.equal(card.lang,'de');
  assert.match(card.renderLanguageSettings(),/set-label">Language</);
});

test('a damaged copy of another version is not used', async () => {
  const stored = otherVersion().replace('Deutsch','Deutsch ');
  const {card} = start('de',{storage:new Map([['aura-domu:language:de',stored]]),missing:true});
  await card.languageTask;
  assert.equal(card.lang,'en');
  assert.equal(card.languageError,'Deutsch');
});

test('installing a language still reports a failed download when another version is stored', async () => {
  const {card,storage} = start('en',{storage:new Map([['aura-domu:language:de',otherVersion()]]),missing:true});
  await card.manageLanguage('language-install','de');
  assert.equal(card.languageError,'Deutsch');
  assert.equal(card.lang,'en');
  assert(!storage.has('aura-domu:language-installed:de'));
});

test('the language picker lists only installed languages after Automatic', async () => {
  const {card,calls} = start('en');
  const options = () => Array.from(card.pickOptions('lang').options,([code])=>code);
  assert.deepEqual(options(),['auto','pl','en']);
  assert.deepEqual(calls,[]);
  await card.manageLanguage('language-install','fr');
  assert.deepEqual(options(),['auto','pl','en','fr']);
  assert.equal(card.lang,'en');
  assert.equal(calls.length,1);
  await card.manageLanguage('language-remove','fr');
  assert.deepEqual(options(),['auto','pl','en']);
});

test('the language manager is collapsed initially and respects opening and closing', () => {
  const {card,calls} = start('en');
  const markup = () => card.renderLanguageSettings();
  assert.match(markup(),/<details class="language-manager"><summary>Manage more languages/);
  card.rememberLanguageManager({open:true});
  assert.match(markup(),/<details class="language-manager" open>/);
  card.rememberLanguageManager({open:false});
  assert.match(markup(),/<details class="language-manager">/);
  assert.deepEqual(calls,[]);
});

test('removing the selected language chooses Automatic when the profile language is installed', async () => {
  const {card,storage} = start('pl');
  card.setLangPref('fr');
  await card.languageTask;
  await card.manageLanguage('language-remove','fr');
  assert.equal(card.langPref(),'auto');
  assert.equal(card.pickOptions('lang').value,'auto');
  assert.equal(card.lang,'pl');
  assert(!storage.has('aura-domu:language:fr'));
  clearTimeout(card.prefsTimer);

  const next = start('pl',{storage,missing:true});
  assert.equal(next.card.langPref(),'auto');
  assert.equal(next.card.lang,'pl');
  assert.deepEqual(next.calls,[]);
});

test('removing the active profile language selects English without reinstalling it', async () => {
  const {card,calls} = start('fr');
  await card.languageTask;
  await card.manageLanguage('language-remove','fr');
  assert.equal(card.langPref(),'en');
  assert.equal(card.pickOptions('lang').value,'en');
  assert.equal(card.lang,'en');
  card.applyLang();
  assert.equal(calls.length,1);
  clearTimeout(card.prefsTimer);
});

test('catalog lists all built-in and external languages with matching content hashes', () => {
  assert.deepEqual(manifest.map(entry=>entry.code),['pl','en',...Object.keys(languages())]);
  assert.deepEqual(manifest.slice(0,2).map(entry=>[entry.filename,entry.checksum]),[[null,null],[null,null]]);
  const entries = manifest.filter(entry=>entry.filename);
  assert.deepEqual(readdirSync(new URL('i18n/',dist)).sort(),entries.map(entry=>entry.filename).sort());
  for (const entry of entries) {
    const bytes = readFileSync(new URL('i18n/'+entry.filename,dist));
    assert.equal(entry.checksum,createHash('sha256').update(bytes).digest('hex'));
    assert.equal(entry.name,JSON.parse(bytes).name);
    assert(entry.filename.includes(entry.checksum.slice(0,16)));
  }
});

test('a language file loads in older browsers without AbortSignal.timeout', async () => {
  for (const setup of ['AbortSignal = {}','AbortSignal = undefined']) {
    const {card,calls} = start('de',{setup});
    await card.languageTask;
    assert.equal(calls.length,1);
    assert.equal(card.lang,'de');
    assert.equal(card.languageError,'');
  }
});
