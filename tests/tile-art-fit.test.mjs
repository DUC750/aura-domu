// Rysunek w rogu kafelka nie może leżeć pod przyciskami ani tekstem (zgłoszenie: „Zgaś wszystkie” i „Otwórz/Zamknij” na rysunku)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const rect = (l,t,r,b) => ({left:l,top:t,right:r,bottom:b,width:r - l,height:b - t});

// kafelek 226×220, rysunek 134×94 przy prawym dolnym rogu, skalowany przez --art-k
function scene(button) {
  const {AuraDomu,run} = loadCard();
  run(`document.createRange = () => ({selectNodeContents(){}, getClientRects(){ return []; }})`);
  const props = new Map(), attrs = new Map();
  const art = {
    style:{setProperty:(k,v)=>props.set(k,v), removeProperty:k=>props.delete(k)},
    setAttribute:(k,v)=>attrs.set(k,v), removeAttribute:k=>attrs.delete(k),
    contains:el=>el === art || el === path,
    querySelectorAll:()=>[path],
  };
  const path = {getBoundingClientRect(){ const k = Number(props.get('--art-k') ?? 1); return rect(226 - 134 * k,220 - 94 * k,226,220); }};
  const btn = {tagName:'BUTTON', childNodes:[], parentElement:null, closest:()=>null, matches:sel=>sel.includes('button'), getBoundingClientRect:()=>button};
  const tile = {closest:()=>null, offsetParent:{}, clientWidth:226, clientHeight:220, className:'tile card', textContent:'x', contains:()=>true, querySelectorAll:()=>[btn]};
  art.parentElement = tile;
  btn.parentElement = tile;
  const card = new AuraDomu();
  Object.defineProperty(card,'isConnected',{get:()=>true});
  card.root = {};
  card.shadowRoot = {querySelectorAll:sel=>sel === '.tile > .tile-art' ? [art] : []};
  card.fitArt();
  return {k:props.get('--art-k'), off:attrs.get('data-fit')};
}

test('rysunek zostaje w pełnym rozmiarze, gdy nic go nie zasłania', () => {
  assert.deepEqual(scene(rect(20,40,80,70)), {k:undefined, off:undefined});
});

test('rysunek maleje, gdy przycisk na dole kafelka by na nim leżał', () => {
  assert.deepEqual(scene(rect(20,180,140,214)), {k:'0.55', off:undefined});
});

test('rysunek znika, gdy nawet najmniejszy nie mieści się obok przycisku', () => {
  assert.deepEqual(scene(rect(20,180,200,214)), {k:undefined, off:'off'});
});

test('style: skala rysunku i ukrycie są w CSS, a karta mediów zawija przycisk „Przypnij”', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.ok(src.includes('.tile-art{scale:var(--art-k,1);transform-origin:100% 100%}.tile-art[data-fit=off]{display:none}'));
  assert.ok(src.includes('.media-head{display:flex;flex-wrap:wrap;'));
  assert.ok(src.includes('.media-text{flex:1 1 150px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr)'));
  assert.ok(src.includes("path:not(.architect),line,rect,circle,ellipse,polyline,polygon"));
});

test('piktogramy: termostaty na Ogrzewaniu i Klimacie, Gaz dziś (Ogrzewanie i Energia), brak na Tryb ogrzewania', () => {
  const hass = makeHass({
    entities: [
      {id:'climate.salon', name:'Salon', state:'heat', attrs:{current_temperature:21, temperature:22, hvac_action:'heating', hvac_modes:['heat','off']}},
      {id:'climate.ac', name:'Klima', state:'cool', attrs:{current_temperature:24, temperature:21, hvac_modes:['cool','heat','off']}},
      {id:'sensor.gas_kwh', name:'Gaz', state:'12.5', attrs:{unit_of_measurement:'kWh', device_class:'gas'}},
    ],
  });
  const c = cardWith(hass, {
    heating_page: {source:'climate.salon', rooms:[{name:'Salon', climate:'climate.salon'}], gas_kwh:'sensor.gas_kwh'},
    energy_page: {gas_today_kwh:'sensor.gas_kwh'},
  });
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => ({dataset:{}, hidden:false, querySelectorAll:()=>[]});
  c.renderPageScene = () => {};
  c.renderEnergyHero = () => {};
  c.renderEnergyCosts = () => {};
  c.heatHistory = async () => {};

  const tileOf = (markup, title) => markup.split('<article').find(part => part.includes(title)) || '';

  // Ogrzewanie: kafelki termostatów mają termometr, Gaz dziś ma płomień gazu, Tryb ogrzewania bez tile-art
  c.renderHeating();
  assert.match(html['#heating-body'], /<article class="tile heat-room[^"]*">[\s\S]*?<svg class="tile-art"/);
  assert.match(tileOf(html['#heating-body'], 'Gaz dziś'), /<svg class="tile-art"/, 'Gaz dziś na Ogrzewaniu ma piktogram');
  const modesTile = tileOf(html['#heating-body'], 'Tryb ogrzewania');
  assert.ok(modesTile.length > 0 && !modesTile.includes('tile-art'), 'Tryb ogrzewania zostaje bez piktogramu');

  // Ogrzewanie bez kotła (system: rooms): także termometr na pokoju i gaz na Gaz dziś
  c.config.heating_page.system = 'rooms';
  c.renderHeating();
  assert.match(html['#heating-body'], /<article class="tile heat-room[^"]*">[\s\S]*?<svg class="tile-art"/);
  assert.match(tileOf(html['#heating-body'], 'Gaz dziś'), /<svg class="tile-art"/, 'Gaz dziś (bez kotła) ma piktogram');

  // Klimat: zwykły termostat ma termometr, klimatyzacja AC nie
  assert.match(c.climateCard({entity:'climate.salon'}), /<svg class="tile-art"/);
  assert.doesNotMatch(c.climateCard({entity:'climate.ac'}), /<svg class="tile-art"/);

  // Energia: Gaz dziś ma piktogram gazu
  c.renderEnergy(c.getModel().rows);
  assert.match(tileOf(html['#energy-body'], 'Gaz dziś'), /<svg class="tile-art"/, 'Gaz dziś na Energii ma piktogram');
});

test('piktogramy: ręcznie dodane kafelki dobierają pasujący rysunek, a neutralne encje zostają czyste', () => {
  const hass = makeHass({
    entities: [
      {id:'sensor.bambu_status', name:'Drukarka 3D', state:'idle', attrs:{}},
      {id:'light.biurko', name:'Lampka', state:'on', attrs:{}},
      {id:'sensor.gas_m3', name:'Licznik gazu', state:'4.2', attrs:{device_class:'gas', unit_of_measurement:'m³'}},
      {id:'sensor.woda', name:'Woda', state:'120', attrs:{device_class:'water', unit_of_measurement:'L'}},
      {id:'sensor.bat', name:'Bateria', state:'85', attrs:{device_class:'battery', unit_of_measurement:'%'}},
      {id:'sensor.plain_count', name:'Licznik kroków', state:'42', attrs:{}},
    ],
  });
  const c = cardWith(hass, {});
  for (const id of ['sensor.bambu_status', 'light.biurko', 'sensor.gas_m3', 'sensor.woda', 'sensor.bat']) {
    assert.match(c.customEntityTile(id), /<svg class="tile-art"/, `${id} powinien mieć piktogram`);
  }
  assert.doesNotMatch(c.customEntityTile('sensor.plain_count'), /tile-art/, 'neutralny czujnik bez piktogramu');
  // ręczna zmiana ikony w edytorze też dopasowuje piktogram
  c.setPrefs(p => { p.entities['sensor.plain_count'] = {icon:'fire'}; });
  assert.match(c.customEntityTile('sensor.plain_count'), /<svg class="tile-art"/);
});

test('#175: render() dopasowuje piktogramy synchronicznie przed animacją i nie zostawia odłączonych kafelków w ResizeObserver', () => {
  const {AuraDomu, run} = loadCard();
  const observed = new Set(), unobserved = [], records = [];
  let reads = 0;
  run(`
    document.createRange = () => ({selectNodeContents(){}, getClientRects(){ return []; }});
    let artFrame;
    requestAnimationFrame = fn => { artFrame = fn; return 1; };
    globalThis.MutationObserver = class {
      observe() {}
      takeRecords() { return globalThis.__records.splice(0); }
    };
    globalThis.ResizeObserver = class {
      constructor(callback) { this.callback = callback; }
      observe(el) { globalThis.__obs.add(el); }
      unobserve(el) { globalThis.__obs.delete(el); globalThis.__unobs.push(el); }
      disconnect() { globalThis.__obs.clear(); }
    };
  `);
  const g = run('globalThis');
  g.__obs = observed;
  g.__unobs = unobserved;
  g.__records = records;

  const makeArtTile = () => {
    const props = new Map(), attrs = new Map();
    const art = {
      style:{setProperty:(k,v)=>props.set(k,v), removeProperty:k=>props.delete(k)},
      setAttribute:(k,v)=>attrs.set(k,v), removeAttribute:k=>attrs.delete(k),
      contains:el=>el === art || el === path,
      querySelectorAll:()=>[path],
    };
    const path = {getBoundingClientRect(){ const k = Number(props.get('--art-k') ?? 1); return rect(226 - 134 * k,220 - 94 * k,226,220); }};
    const btn = {tagName:'BUTTON', childNodes:[], parentElement:null, closest:()=>null, matches:sel=>sel.includes('button'), getBoundingClientRect:()=>rect(20,180,200,214)};
    const tile = {nodeType:1,closest(){ return this; },offsetParent:{},width:226,get clientWidth() { reads++; return this.width; },
      clientHeight:220,className:'tile card',textContent:'Wohnkomfort',contains:()=>true,querySelectorAll:()=>[btn]};
    art.parentElement = tile;
    btn.parentElement = tile;
    return {tile, art, attrs};
  };

  let cur = makeArtTile();
  const c = new AuraDomu();
  Object.defineProperty(c, 'isConnected', {get:()=>true});
  c.root = {dataset:{}, style:{setProperty(){}, removeProperty(){}}, toggleAttribute(){}, removeAttribute(){}};
  c.shadowRoot = {querySelectorAll:sel=>sel === '.tile > .tile-art' ? [cur.art] : []};
  c.fitArt();
  assert.equal(cur.attrs.get('data-fit'), 'off');
  assert.equal(observed.size, 1);
  assert.equal(reads, 1);
  c.fitArt();
  assert.equal(reads, 1, 'an unchanged render does not read tile geometry');

  cur.tile.width = 260;
  c.artWatch.callback([{target:cur.tile}],c.artWatch);
  run('artFrame()');
  assert.equal(reads, 2, 'ResizeObserver marks the resized tile');

  records.push({type:'characterData',target:{nodeType:3,parentElement:cur.tile}});
  c.fitArt();
  assert.equal(reads, 3, 'pending text mutations are flushed synchronously by the render');

  // po przerenderowaniu (np. nowe waty na Energii) powstają nowe węzły DOM: stary kafelek jest odpinany, nowy dopasowany od razu
  const first = cur.tile;
  cur = makeArtTile();
  records.push({type:'childList',target:{nodeType:11},addedNodes:[cur.tile],removedNodes:[first]});
  c.fitArt();
  assert.equal(cur.attrs.get('data-fit'), 'off');
  assert.equal(observed.size, 1);
  assert.ok(observed.has(cur.tile));
  assert.deepEqual(unobserved, [first]);

  // render() wywołuje fitArt() synchronicznie (bez odkładania na kolejny rAF) i przed playSectionEnter()
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const fitPos = src.indexOf('cancelAnimationFrame(this.artFrame); this.artFrame = null; this.fitArt();');
  const enterPos = src.indexOf('if (this.playEnter) { this.playEnter = false; this.playSectionEnter(page); }');
  assert.ok(fitPos > 0 && enterPos > fitPos, 'fitArt() powinno biec synchronicznie przed playSectionEnter()');
  assert.doesNotMatch(src, /artFrame = requestAnimationFrame\(\(\)=>this\.fitArt\(\)\);\s*\n\s*\}/);
});
