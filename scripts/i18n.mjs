// Języki karty: polski i angielski są w src/aura-domu.js, pozostałe w i18n/<kod>.json.
// Build writes the additional dictionaries as content-addressed JSON files.
//
//   node scripts/i18n.mjs template        → i18n/TEMPLATE.json: wszystkie teksty do przetłumaczenia (klucz polski, wartość angielska)
//   node scripts/i18n.mjs check [kod]     → braki, zbędne klucze i niezgodne {zmienne} w tłumaczeniach
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = path.join(root, 'i18n');
const MARK = 'const I18N = {/*I18N*/};';

// słownik angielski z kodu karty: klucz = tekst polski
export function englishStrings(src = fs.readFileSync(path.join(root, 'src', 'aura-domu.js'), 'utf8')) {
  const m = src.indexOf('const EN = {'), e = src.indexOf('\n};', m);
  const out = {};
  const re = /'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  const unq = s => s.replace(/\\(.)/g, '$1');
  for (let x; (x = re.exec(src.slice(m, e)));) out[unq(x[1])] = unq(x[2]);
  return out;
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const RESERVED = new Set(['__proto__', 'constructor', 'prototype']);
const tags = s => (String(s).match(/<[^<>]*>/g) || []).sort().join('\n');
const vars = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(x => x[1]).sort().join(',');
// tłumaczenia trafiają też do atrybutów HTML, więc prosty cudzysłów zamieniamy na drukarski (nie zamknie atrybutu)
const quote = s => s.replace(/"/g, '”');
const control = /[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/;

// Pliki języków przysyłają różne osoby, więc traktujemy je jako niezaufane: sprawdzamy typy, `locale`, {zmienne} i znaczniki.
// Jedyne dozwolone znaczniki HTML to te same, które ma angielski oryginał danego tekstu.
export function cleanLanguage(code, raw, en = englishStrings()) {
  const errors = [], lang = {};
  const bad = msg => errors.push(`${code}: ${msg}`);
  if (!isObj(raw)) { bad('plik musi być obiektem JSON'); return {lang, errors}; }
  const text = (value, where, allowed = '') => {
    if (typeof value !== 'string') { bad(`${where}: to nie jest tekst`); return null; }
    if (control.test(value)) { bad(`${where}: niedozwolony znak sterujący`); return null; }
    if (tags(value) !== allowed || /[<>]/.test(value.replace(/<[^<>]*>/g, ''))) { bad(`${where}: znaczniki HTML inne niż w oryginale`); return null; }
    return quote(value);
  };
  const map = (value, where, each) => {
    if (!isObj(value)) { bad(`${where}: to nie jest obiekt`); return {}; }
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (RESERVED.has(k)) { bad(`${where}: niedozwolony klucz ${k}`); continue; }
      const t = each(k, v);
      if (t != null) out[k] = t;
    }
    return out;
  };
  const name = text(raw.name, 'name');
  if (name != null && !name.trim()) bad('name: puste');
  else if (name != null) lang.name = name;
  try {
    if (typeof raw.locale !== 'string' || !raw.locale) throw new RangeError();
    lang.locale = Intl.getCanonicalLocales(raw.locale)[0];
  } catch { bad(`locale: nieprawidłowe (${JSON.stringify(raw.locale)}), np. nl-NL`); }
  if (raw.and != null && raw.and !== '') { const t = text(raw.and, 'and'); if (t != null) lang.and = t; }
  if (raw.wind != null) {
    if (!Array.isArray(raw.wind) || raw.wind.length !== 8) bad('wind: potrzebna lista 8 kierunków');
    else { const w = raw.wind.map((x, i) => text(x, `wind[${i}]`)); if (w.every(x => x != null)) lang.wind = w; }
  }
  if (raw.plural != null) { if (raw.plural === 'ro') lang.plural = 'ro'; else bad('plural: dozwolone tylko "ro"'); }
  if (raw.few != null) lang.few = map(raw.few, 'few', (k, v) => text(v, `few ${k}`));
  if (raw.countries != null) lang.countries = map(raw.countries, 'countries', (k, v) => text(v, `countries.${k}`));
  const own = Object.prototype.hasOwnProperty;
  lang.strings = map(raw.strings, 'strings', (k, v) => {
    if (v === '') return null;
    const known = own.call(en, k);
    const t = text(v, `strings „${k.slice(0, 60)}”`, known ? tags(en[k]) : '');
    if (t != null && known && vars(k) !== vars(t)) { bad(`strings „${k.slice(0, 60)}”: niezgodne {zmienne} → ${t.slice(0, 60)}`); return null; }
    return t != null && t.trim() ? t : null;
  });
  return {lang, errors};
}

// pliki języków (bez szablonu) razem z listą błędów
export function loadLanguages(dir = DIR) {
  const langs = {}, errors = [];
  if (!fs.existsSync(dir)) return {langs, errors};
  const en = englishStrings();
  for (const f of fs.readdirSync(dir).filter(f => /^[a-z]{2,3}(-[a-z0-9]{2,8})?\.json$/i.test(f)).sort()) {
    const code = f.replace(/\.json$/i, '').toLowerCase();
    if (code === 'pl' || code === 'en') continue;
    let raw;
    try { raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { errors.push(`${code}: nieprawidłowy JSON (${e.message})`); continue; }
    const r = cleanLanguage(code, raw, en);
    langs[code] = r.lang;
    errors.push(...r.errors);
  }
  return {langs, errors};
}
// języki do wklejenia w kartę; plik z błędem zatrzymuje budowanie i testy
export function languages(dir) {
  const {langs, errors} = loadLanguages(dir);
  if (errors.length) throw new Error(`Błędy w plikach języków:\n  ${errors.slice(0, 20).join('\n  ')}`);
  return langs;
}

export function inject(src, langs = languages()) {
  if (!src.includes(MARK)) throw new Error(`Brak znacznika ${MARK} w kodzie karty`);
  // „<” zapisane jako \u003c; funkcja zamiast tekstu, bo w tekście replace() traktuje „$&” jako polecenie
  const json = JSON.stringify(langs).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return src.replace(MARK, () => `const I18N = ${json};`);
}

export function languageAssets(src, langs = languages()) {
  const marker = 'const LANGUAGE_CATALOG = null;';
  if (!src.includes(marker)) throw new Error('Missing language catalog marker');
  const catalog = [
    {code:'pl',name:'Polski',filename:null,checksum:null},
    {code:'en',name:'English',filename:null,checksum:null},
  ];
  const files = new Map();
  for (const [code,lang] of Object.entries(langs)) {
    const bytes = Buffer.from(JSON.stringify(lang)+'\n');
    const checksum = createHash('sha256').update(bytes).digest('hex');
    const filename = `language-${code}-${checksum.slice(0,16)}.json`;
    files.set(filename,bytes);
    catalog.push({code,name:lang.name,filename,checksum});
  }
  const manifest = JSON.stringify(catalog,null,2)+'\n';
  const battery = Object.values(langs).map(({strings})=>({Bateria:strings.Bateria,Stan:strings.Stan}));
  const code = inject(src,{}).replace(marker,()=>`const LANGUAGE_CATALOG = ${JSON.stringify(catalog)};
const LANGUAGE_BATTERY_LABELS = ${JSON.stringify(battery)};`);
  return {code,files,manifest};
}

function template() {
  const en = englishStrings();
  const doc = {
    _how_to: [
      'Copy this file to i18n/<language-code>.json (e.g. nl.json, ro.json, de.json).',
      'Fill in name, locale (e.g. nl-NL), the word for "and", and the 8 wind directions (N, NE, E, SE, S, SW, W, NW).',
      'In "strings", replace each English value with your translation. Keep {placeholders} exactly as they are.',
      'Keys are the Polish originals and must not be changed. Leave a value empty to fall back to English.',
      'Do not add HTML. If the English text has tags such as <b>, keep exactly the same tags. Straight double quotes become typographic ones.',
      'Optional: "plural": "ro" for Romanian number forms; "countries": {"Netherlands": "Nederland", ...} for the F1 tab.',
    ],
    name: '', locale: '', and: '', wind: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    strings: en,
  };
  fs.mkdirSync(DIR, {recursive: true});
  fs.writeFileSync(path.join(DIR, 'TEMPLATE.json'), JSON.stringify(doc, null, 2) + '\n');
  console.log(`i18n/TEMPLATE.json · ${Object.keys(en).length} tekstów`);
}

function check(only) {
  const en = englishStrings(), {langs, errors} = loadLanguages();
  for (const [code, l] of Object.entries(langs)) {
    if (only && code !== only) continue;
    const keys = Object.keys(l.strings || {}), missing = Object.keys(en).filter(k => !keys.includes(k)), extra = keys.filter(k => !(k in en));
    const mine = errors.filter(e => e.startsWith(`${code}:`));
    console.log(`${code} (${l.name || '?'}): ${keys.length - extra.length}/${Object.keys(en).length} przetłumaczone · brak ${missing.length} · zbędne ${extra.length} · błędy ${mine.length}`);
  }
  const shown = errors.filter(e => !only || e.startsWith(`${only}:`));
  for (const e of shown) console.error(`  błąd · ${e}`);
  if (shown.length) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'template') template();
  else if (cmd === 'check') check(arg);
  else console.log('node scripts/i18n.mjs template | check [kod]');
}
