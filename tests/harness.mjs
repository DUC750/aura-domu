// Ładuje src/aura-domu.js w Node (bez przeglądarki) z minimalnymi atrapami DOM,
// żeby testować logikę karty: model, automatyczną konfigurację, klasyfikację.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
import {inject} from '../scripts/i18n.mjs';
// tak jak plik dist: kod karty z wklejonymi językami z i18n/*.json
const moduleUrl = new URL('../src/aura-domu.js', import.meta.url).href;
const source = inject(fs.readFileSync(path.join(root, 'src', 'aura-domu.js'), 'utf8'))
  .replaceAll('import.meta.url', JSON.stringify(moduleUrl));

export function loadCard({specialTileCreation} = {}) {
  const store = new Map();
  const defined = {};
  class FakeElement { attachShadow() { this.shadowRoot = {innerHTML:'', querySelector:()=>null, querySelectorAll:()=>[]}; return this.shadowRoot; } get isConnected() { return false; } }
  const sandbox = {
    console: {info(){}, log: console.log, warn: console.warn, error: console.error},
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
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  const cardSource = specialTileCreation === undefined ? source : source.replace(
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
