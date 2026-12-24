// Ładuje src/aura-domu.js w Node (bez przeglądarki) z minimalnymi atrapami DOM,
// żeby testować logikę karty: model, automatyczną konfigurację, klasyfikację.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
import {inject, languageAssets} from '../scripts/i18n.mjs';
// Existing translation tests use preloaded dictionaries. Asset tests exercise the production build.
const moduleUrl = new URL('../src/aura-domu.js', import.meta.url).href;
const raw = fs.readFileSync(path.join(root, 'src', 'aura-domu.js'), 'utf8');
const source = inject(raw).replaceAll('import.meta.url', JSON.stringify(moduleUrl));
let productionSource;

export function loadCard({specialTileCreation, fetchLanguage, storage: store = new Map()} = {}) {
  const defined = {};
  class FakeElement { attachShadow() { this.shadowRoot = {innerHTML:'', querySelector:()=>null, querySelectorAll:()=>[]}; return this.shadowRoot; } get isConnected() { return false; } }
  const sandbox = {
    console: {info(){}, log: console.log, warn: console.warn, error: console.error},
    ...(fetchLanguage ? {fetch:fetchLanguage, btoa, crypto:globalThis.crypto, AbortSignal, Blob} : {}),
    Intl, URL, TextEncoder, Date, Math, JSON, Number, String, Array, Object, Set, Map, RegExp, Promise, Symbol, Error,
    setTimeout, clearTimeout, setInterval, clearInterval, structuredClone,
    requestAnimationFrame: fn => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout,
    HTMLElement: FakeElement,
    customElements: {get: n => defined[n], define: (n, c) => { defined[n] = c; }},
    matchMedia: () => ({matches:false, addEventListener(){}, removeEventListener(){}}),
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)},
    navigator: {language:'pl-PL'},
    location: {pathname:'/aura-domu/dom', hash:''},
    document: {querySelector:()=>null, head:{append(){}}, createElement:()=>({dataset:{}}), addEventListener(){}, removeEventListener(){}, hidden:false},
    addEventListener(){}, removeEventListener(){},
    Event, CustomEvent: globalThis.CustomEvent ?? class CustomEvent extends Event { constructor(type, init = {}) { super(type, init); this.detail = init.detail; } },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  const cardCode = fetchLanguage
    ? (productionSource ||= languageAssets(raw).code.replaceAll('import.meta.url', JSON.stringify('https://example.test/aura-domu/aura-domu.js')))
    : source;
  const cardSource = specialTileCreation === undefined ? cardCode : cardCode.replace(
    /const SPECIAL_TILE_CREATION_ENABLED = (?:true|false);/,
    `const SPECIAL_TILE_CREATION_ENABLED = ${specialTileCreation};`
  );
  vm.runInContext(cardSource, sandbox, {filename:'aura-domu.js'});
  return {AuraDomu: defined['aura-domu'], storage: store, location: sandbox.location, run: code => vm.runInContext(code, sandbox)};
}

// karta z danym `hass` i konfiguracją, bez renderowania
export function cardWith(hass, config = {}, options) {
  const {AuraDomu} = loadCard(options);
  const card = new AuraDomu();
  card.config = config;
  card._hass = hass;
  card.applyLang();
  return card;
}

// The actions of a tile sit in the bar at the bottom once it is picked. This shows them for every tile at once.
export function withTileTools(card) {
  const wrap = card.wrapEditableTile;
  card.wrapEditableTile = (...args) => wrap.apply(card,args) + card.tileTools(...args);
  return card;
}
