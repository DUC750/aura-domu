// Języki z i18n/*.json: wykrywanie języka HA, zapas angielski, przyciski w Ustawieniach, liczba mnoga i „i” po rumuńsku
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {englishStrings, languages, inject, cleanLanguage} from '../scripts/i18n.mjs';

function card(language, stored) {
  const k = loadCard();
  if (stored) k.storage.set('aura-domu:lang', stored);
  const c = new k.AuraDomu();
  c.config = {}; c._hass = {...makeHass({}), locale:{language}};
  c.applyLang();
  return {...k, c};
}

test('kod języka HA trafia do dostępnego języka karty, nieznany do angielskiego', () => {
  for (const [ha, want] of [['ro','ro'],['ro_RO','ro'],['ro-RO','ro'],['pl','pl'],['en-US','en'],['nl-BE','nl'],['nl','nl'],['da','da'],['da-DK','da'],['th','th'],['th-TH','th'],['de','de'],['de-AT','de'],['de_DE','de'],['fr','fr'],['fr-CA','fr'],['fr_FR','fr'],['cs','cs'],['cs-CZ','cs'],['sv','sv'],['sv-SE','sv'],['sv_SE','sv'],['it','it'],['it-IT','it'],['it_CH','it'],['el','el'],['el-GR','el'],['ru','ru'],['ru-RU','ru'],['pt','pt'],['pt-PT','pt'],['pt-BR','pt'],['sk','sk'],['sk-SK','sk'],['es','es'],['es-ES','es'],['es_MX','es'],['hu','hu'],['hu-HU','hu'],['hu_HU','hu'],['uk','uk'],['uk-UA','uk'],['uk_UA','uk']]) {
    assert.equal(card(ha).c.lang, want, ha);
  }
});

test('ręcznie wybrany język ma pierwszeństwo, nieznany zapisany wraca do „jak w HA”', () => {
  assert.equal(card('pl', 'ro').c.lang, 'ro');
  const {c} = card('pl', 'xx');
  assert.equal(c.langPref(), 'auto');
  assert.equal(c.lang, 'pl');
});

test('po rumuńsku: własne tłumaczenie, a brakujący tekst po angielsku (nigdy po polsku)', () => {
  const {run} = card('ro');
  const ro = languages().ro.strings, en = englishStrings();
  const [have, missing] = Object.keys(ro).filter(k => ro[k] !== en[k] && !/\{/.test(k));
  assert.equal(run(`T(${JSON.stringify(have)})`), ro[have]);
  // brak jednego tekstu (pełny plik nie ma już żadnych braków, więc usuwamy go w tym teście)
  run(`delete I18N.ro.strings[${JSON.stringify(missing)}]`);
  assert.equal(run(`T(${JSON.stringify(missing)})`), en[missing]);
});

test('rumuńska liczba mnoga („de” od 20), spójnik „și”, kierunki wiatru i daty po rumuńsku', () => {
  const {run} = card('ro');
  assert.doesNotMatch(run(`plN(3,'światło','światła','świateł')`), / de /);
  assert.match(run(`plN(25,'światło','światła','świateł')`), /^25 de /);
  assert.doesNotMatch(run(`plN(105,'światło','światła','świateł')`), / de /);
  assert.match(run(`andList(['A','B','C'])`), /^A, B și C$/);
  assert.equal(run(`windNames()[6]`), 'V');
  assert.equal(run(`loc()`), 'ro-RO');
  assert.equal(run(`decSep()`), ',');
});

test('szwedzki: locale, separator dziesiętny i kierunki wiatru', () => {
  const {run, c} = card('sv-SE');
  assert.equal(c.lang, 'sv');
  assert.equal(run('loc()'), 'sv-SE');
  assert.equal(run('decSep()'), ',');
  assert.equal(run('windNames().join()'), 'N,NO,O,SO,S,SV,V,NV');
});

test('Ustawienia pokazują przycisk każdego dostępnego języka', () => {
  const {run} = card('pl');
  assert.equal(run(`langCodes().join()`), ['pl','en',...Object.keys(languages())].join());
  assert.equal(run(`langName('ro')`), 'Română');
});

test('pliki języków: zmienne {…} zgodne z oryginałem, plik karty bez znacznika po wklejeniu', () => {
  const en = englishStrings(), vars = s => [...s.matchAll(/\{(\w+)\}/g)].map(x => x[1]).sort().join(',');
  for (const [code, l] of Object.entries(languages())) {
    for (const [k, v] of Object.entries(l.strings)) if (k in en) assert.equal(vars(v), vars(k), `${code}: ${k}`);
    if (l.wind) assert.equal(l.wind.length, 8, code);
  }
  assert.doesNotMatch(inject('const I18N = {/*I18N*/};', {}), /\/\*I18N\*\//);
  assert.throws(() => inject('nic', {}));
});

test('wybór języka z listy: zapis na koncie, nieznany kod wraca do automatycznego', () => {
  const {c, storage} = card('pl');
  c.queue = () => {};
  c.setLangPref('ro');
  assert.equal(JSON.parse(storage.get(c.localKey()+':prefs')).ui.language, 'ro');
  assert.equal(c.lang, 'ro');
  c.setLangPref('xx');
  assert.equal(storage.has('aura-domu:lang'), false);
  c.setLangPref('auto');
  assert.equal(c.langPref(), 'auto');
  assert.equal(c.lang, 'pl');
  clearTimeout(c.prefsTimer);
});

/* ---------- niezaufane pliki języków (audyt 109073a) ---------- */
const base = (patch = {}) => ({name:'Test', locale:'nl-NL', strings:{}, ...patch});
const errorsOf = patch => cleanLanguage('xx', base(patch)).errors;
const TAGGED = Object.keys(englishStrings()).find(k => /<[a-z]/.test(englishStrings()[k]));

test('HTML w tłumaczeniu jest odrzucany w każdym polu, a cudzysłów nie zamknie atrybutu', () => {
  for (const evil of ['<img src=x onerror="">', '</script>', '<b>Taal</b>', 'a < b', 'a > b', '<img src=x']) {
    for (const patch of [{strings:{'Język':evil}}, {strings:{'nieznany klucz':evil}}, {name:evil}, {and:evil}, {countries:{Poland:evil}}, {few:{dni:evil}}, {wind:[evil,'NE','E','SE','S','SW','W','NW']}]) {
      assert.equal(errorsOf(patch).length, 1, `${evil} ${Object.keys(patch)}`);
    }
  }
  const {lang, errors} = cleanLanguage('xx', base({name:'"N"', strings:{'Język':'x" onfocus="y'}}));
  assert.deepEqual(errors, []);
  assert.doesNotMatch(JSON.stringify([lang.name, lang.strings['Język']]).replace(/^\["|","|"\]$/g,''), /"/);
});

test('znaczniki z angielskiego oryginału są dozwolone tylko w niezmienionej postaci', () => {
  const key = TAGGED || 'Użyj <code>x</code>';
  const enMap = TAGGED ? englishStrings() : {[key]:'Use <code>x</code>'};
  const en = enMap[key];
  assert.deepEqual(cleanLanguage('xx', base({strings:{[key]:en}}), enMap).errors, []);
  assert.equal(cleanLanguage('xx', base({strings:{[key]:en.replace(/<([a-z]+)/,'<$1 onclick=x')}}), enMap).errors.length, 1);
  assert.equal(cleanLanguage('xx', base({strings:{[key]:en.replace(/<[^>]*>/g,'')}}), enMap).errors.length, 1);
});

test('błędne typy, locale, {zmienne} i zastrzeżone klucze są błędem', () => {
  for (const patch of [{locale:'to nie locale!'}, {locale:5}, {locale:''}, {locale:undefined}, {name:['a']}, {name:' '}, {and:5}, {wind:'N'}, {wind:['N']}, {wind:[1,2,3,4,5,6,7,8]},
    {plural:'xx'}, {countries:'x'}, {countries:['x']}, {strings:['x']}, {strings:{'Język':['x']}}, {strings:{'Język':'a\u0000b'}}, {strings:{'Wystaw {d} wieczorem.':'Zonder {x}'}},
    JSON.parse('{"countries":{"__proto__":"x"}}'), JSON.parse('{"strings":{"__proto__":{"a":"b"}}}'), {countries:{constructor:'x'}}]) {
    assert.ok(errorsOf(patch).length >= 1, JSON.stringify(patch));
  }
  for (const raw of [null, [], 'x', 5]) assert.equal(cleanLanguage('xx', raw).errors.length, 1);
  assert.deepEqual(errorsOf({and:'en', wind:['N','NO','O','ZO','Z','ZW','W','NW'], countries:{Poland:'Polen'}, strings:{'Język':'Taal', 'Pokój':''}}), []);
});

test('plik z błędem zatrzymuje wczytanie języków (budowanie i testy)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-i18n-'));
  try {
    fs.writeFileSync(path.join(dir, 'nl.json'), JSON.stringify(base({strings:{'Język':'<img>'}})));
    assert.throws(() => languages(dir), /nl: strings „Język”/);
    fs.writeFileSync(path.join(dir, 'nl.json'), '{zepsuty');
    assert.throws(() => languages(dir), /nl: nieprawidłowy JSON/);
    fs.writeFileSync(path.join(dir, 'nl.json'), JSON.stringify(base({strings:{'Język':'Taal'}})));
    assert.equal(languages(dir).nl.strings['Język'], 'Taal');
  } finally { fs.rmSync(dir, {recursive:true, force:true}); }
});

test('budowanie zachowuje „$&” i podobne znaki dosłownie', () => {
  const text = "A $& $` $' $$ $1 \ B";
  const out = inject('const I18N = {/*I18N*/};', {xx:{strings:{a:text, b:'</script>'}}});
  assert.doesNotMatch(out, /<|\/\*I18N\*\//);
  const back = JSON.parse(out.slice('const I18N = '.length, -1));
  assert.equal(back.xx.strings.a, text);
  assert.equal(back.xx.strings.b, '</script>');
});

test('rumuńskie „de” tylko z przetłumaczonym słowem; kraj tylko z własnego klucza', () => {
  const {run} = card('ro');
  assert.equal(run(`plN(25,'x-jeden','x-dwa','x-wiele')`), '25 x-wiele');
  assert.match(run(`plN(25,'światło','światła','świateł')`), /^25 de /);
  for (const key of ['constructor','__proto__','toString']) assert.equal(run(`country('${key}')`), key);
  const pl = card('pl');
  assert.equal(pl.run(`country('constructor')`), 'constructor');
});

/* ---------- znaczenie tłumaczeń ---------- */
test('niemiecki: wybór języka, liczba mnoga, spójnik, wiatr, liczby i data', () => {
  const {c, run} = card('de-DE');
  assert.equal(c.lang, 'de');
  assert.equal(run(`plN(1,'światło','światła','świateł')`), '1 Licht');
  assert.equal(run(`plN(25,'światło','światła','świateł')`), '25 Lichter');
  assert.equal(run(`andList(['A','B','C'])`), 'A, B und C');
  assert.equal(run(`windNames()[2]`), 'O');
  assert.equal(run(`decSep()`), ',');
  assert.equal(run(`new Date(2026,11,1).toLocaleDateString(loc(),{weekday:'long'})`), 'Dienstag');
  assert.equal(c.f1Until(3 * 864e5 + 1000), 'noch 3 Tage');
});

test('w każdym języku ważne stany mają różne nazwy', () => {
  const groups = [
    ['locked','unlocked','locking','unlocking','jammed'],
    ['open','closed','opening','closing'],
    ['disarmed','armed_home','armed_away','armed_night','triggered'],
    ['on','off','unavailable','unknown'],
    ['heat','cool','heat_cool','dry','fan_only'],
  ];
  for (const lang of ['pl','en',...Object.keys(languages())]) {
    const {run} = card('pl',lang);
    for (const group of groups) {
      const names = group.map(k => run(`T(stateLabels[${JSON.stringify(k)}])`));
      assert.equal(new Set(names.map(n => n.toLowerCase())).size, group.length, `${lang}: ${group.map((k, i) => `${k}=${names[i]}`).join(', ')}`);
    }
  }
});

test('tryb „tylko nawiew” i siła nawiewu to różne teksty w każdym języku', () => {
  for (const lang of ['pl','en',...Object.keys(languages())]) {
    const {run} = card('pl',lang);
    assert.notEqual(run(`T('Nawiew')`), run(`T('Siła nawiewu')`), lang);
  }
  assert.equal(card('en').run(`T(stateLabels.fan_only)`), 'Fan only');
});

test('klucze angielskie są unikalne', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const from = src.indexOf('const EN = {'), seen = new Map();
  for (const [, k, v] of src.slice(from, src.indexOf('\n};', from)).matchAll(/'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)'/g)) {
    assert.ok(!seen.has(k), `${k}: ${seen.get(k)} / ${v}`);
    seen.set(k, v);
  }
  assert.ok(seen.size > 700);
});

test('holenderski (nl): kompletny słownik, nazwa, format dat i liczb, nowe ustawienia Klimatu', async () => {
  const fs = await import('node:fs');
  const nl = JSON.parse(fs.readFileSync(new URL('../i18n/nl.json', import.meta.url), 'utf8'));
  const tpl = JSON.parse(fs.readFileSync(new URL('../i18n/TEMPLATE.json', import.meta.url), 'utf8'));
  assert.equal(nl.name, 'Nederlands');
  assert.equal(nl.locale, 'nl-NL');
  assert.deepEqual(Object.keys(nl.strings).sort(), Object.keys(tpl.strings).sort());
  assert.equal(Object.values(nl.strings).filter(v => !v).length, 0);
  for (const k of ['Temperatura domu','Średnia wybranych','Pomiń w średniej: {n}']) assert.ok(nl.strings[k], k);
  assert.equal(new Intl.NumberFormat(nl.locale).format(21.5), '21,5');
});

test('każdy tekst T(\'…\') w kodzie ma tłumaczenie EN (inaczej po angielsku widać polski, np. „Edytuj”)', async () => {
  const {execFileSync} = await import('node:child_process');
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/untranslated.mjs', import.meta.url))], {encoding:'utf8'});
  assert.match(out, /^OK/);
});

test('fr, cs, sv, it: kompletne słowniki, nazwy, format liczb', async () => {
  const fs = await import('node:fs');
  const tpl = JSON.parse(fs.readFileSync(new URL('../i18n/TEMPLATE.json', import.meta.url), 'utf8'));
  for (const [code, name, locale] of [['fr','Français','fr-CA'],['cs','Čeština','cs-CZ'],['sv','Svenska','sv-SE'],['it','Italiano','it-IT'],['el','Ελληνικά','el-GR'],['da','Dansk','da-DK'],['th','ไทย','th-TH']]) {
    const l = JSON.parse(fs.readFileSync(new URL(`../i18n/${code}.json`, import.meta.url), 'utf8'));
    assert.equal(l.name, name);
    assert.equal(l.locale, locale);
    assert.deepEqual(Object.keys(l.strings).sort(), Object.keys(tpl.strings).sort(), code);
    assert.equal(Object.values(l.strings).filter(v => !v).length, 0, code);
    assert.deepEqual(Object.keys(l).filter(k => !['name','locale','and','wind','countries','few','strings','demo'].includes(k)), [], code);
    assert.equal(new Intl.NumberFormat(l.locale).format(21.5), code === 'th' ? '21.5' : '21,5');
  }
});

test('liczebniki po zmianie języka, również gdy polskie formy są identyczne', () => {
  const {run} = card('pl');
  const counts = [0,1,2,3,4,5,11,12,14,21,22,25,101];
  for (const [lang, forms, expected] of [
    ['pl','światło światła świateł','2011122222122'],
    ['cs','světlo světla světel','2011122222222'],
    ['sk','svetlo svetlá svetiel','2011122222222'],
    ['uk','світильник світильники світильників','2011122220120'],
    ['ru','светильник светильника светильников','2011122220120'],
  ]) {
    run("setLang('" + lang + "')");
    counts.forEach((n,i) => assert.equal(run("plN(" + n + ",'światło','światła','świateł')"), n + ' ' + forms.split(' ')[expected[i]],lang + ': ' + n));
  }
  assert.equal(run("plN(2,'rzecz','rzeczy','rzeczy')"),'2 пункта');
  run("setLang('bg')");
  counts.forEach((n,i) => assert.equal(run("plN(" + n + ",'światło','światła','świateł')"), n + ' ' + 'лампа лампи'.split(' ')['1011111111111'[i]],'bg: ' + n));
  assert.equal(run("plN(1,'czujnik','czujniki','czujników')"),'1 сензор');
  assert.equal(run("plN(2,'czujnik','czujniki','czujników')"),'2 сензора');
  assert.equal(run("lightsOnLabel(0)"),'0 включени');
  assert.equal(run("lightsOnLabel(1)"),'1 включена');
  assert.equal(run("lightsOnLabel(2)"),'2 включени');
  assert.equal(run("setLang('pl'); lightsOnLabel(1)"),'1 wł.');
  assert.equal(run("setLang('pl'); lightsOnLabel(2)"),'2 wł.');
  assert.equal(run("setLang('en'); lightsOnLabel(1)"),'1 on');
  assert.equal(run("setLang('en'); lightsOnLabel(2)"),'2 on');
  // #377: nagłówek Pokoi z osobną formą dla 1, po polsku 2–4 „światła”, po rumuńsku „de” od 20
  assert.equal(run("setLang('en'); lightsOnRoomsLabel(1)"),'1 light on');
  assert.equal(run("setLang('en'); lightsOnRoomsLabel(3)"),'3 lights on');
  assert.equal(run("setLang('pl'); lightsOnRoomsLabel(1)"),'1 światło wł.');
  assert.equal(run("setLang('pl'); lightsOnRoomsLabel(3)"),'3 światła wł.');
  assert.equal(run("setLang('pl'); lightsOnRoomsLabel(5)"),'5 świateł wł.');
  assert.equal(run("setLang('ro'); lightsOnRoomsLabel(1)"),'1 lumină aprinsă');
  assert.equal(run("setLang('ro'); lightsOnRoomsLabel(2)"),'2 lumini aprinse');
  assert.equal(run("setLang('ro'); lightsOnRoomsLabel(19)"),'19 lumini aprinse');
  assert.equal(run("setLang('ro'); lightsOnRoomsLabel(20)"),'20 de lumini aprinse');
  assert.equal(run("setLang('ro'); lightsOnRoomsLabel(101)"),'101 lumini aprinse');
  assert.equal(run("setLang('ro'); lightsOnLabel(1)"),'1 aprinsă');
  assert.equal(run("setLang('ro'); lightsOnLabel(2)"),'2 aprinse');
  assert.equal(run("setLang('cs'); plN(2,'dzień','dni','dni')"),'2 dny');
  assert.equal(run("setLang('uk'); plN(3,'dzień','dni','dni')"),'3 дні');
  assert.equal(run("setLang('uk'); plN(5,'dzień','dni','dni')"),'5 днів');
  assert.equal(run("setLang('uk'); plN(2,'rzecz','rzeczy','rzeczy')"),'2 пункти');
  assert.equal(run("setLang('sk'); plN(2,'milczący czujnik','milczące czujniki','milczących czujników')"),'2 mlčiace senzory');
  assert.equal(run("setLang('ro'); plN(20,'kamera','kamery','kamer')"),'20 de camere');
});

test('czas ładowania, pracy i ustawienia z ułamkiem minuty', () => {
  const {run,c} = card('de');
  assert.equal(run('durationHM(75)'), '1 Std. 15 Min.');
  assert.equal(run('durationHM(15)'), '15 Min.');
  assert.equal(run('durationHM(15,true)'), '0 Std. 15 Min.');
  c.config = {screensaver:90,idle_animations:90};
  let html = '';
  c.setHTML = (_,v) => { html += v; };
  c.renderSettings([],[]);
  assert.ok(html.split('1,5').length >= 3);
  assert.ok(!html.includes('1.5 Min.'));
  assert.equal(run("setLang('ru'); durationHM(75)"), '1 ч 15 мин');
  assert.equal(run("setLang('en'); durationHM(75)"), '1 h 15 min');
});

test('kraje F1 i słowniki językowe', () => {
  const {run} = card('pl'), countries = run('Object.keys(F1_COUNTRY)');
  for (const [code,lang] of Object.entries(languages())) {
    const raw = JSON.parse(fs.readFileSync(new URL('../i18n/' + code + '.json',import.meta.url),'utf8'));
    for (const k of Object.keys(raw)) assert.ok(!Object.hasOwn(raw.strings,k),code + ': ' + k);
    for (const k of countries) assert.ok(lang.countries[k]?.trim(),code + ': ' + k);
  }
  assert.equal(run("setLang('es'); country('Germany')"),'Alemania');
  assert.equal(run("country('Unknown')"),'Unknown');
});
