import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const src = (o = {}) => ({grid:[{}],solar:[],battery:[],...o});
const now = (o = {}) => ({grid:300,home:300,soc:null,ev:undefined,devices:[],src:src(),...o});
function header(state) {
  const c = cardWith(makeHass(),{});
  const texts = {}, svg = {attrs:{},setAttribute(k,v){ this.attrs[k] = v; }};
  let html = null, draws = 0;
  svg.querySelectorAll = () => [...html.matchAll(/data-k="([^"]+)"/g)].map(m=>texts[m[1]] ??= {dataset:{k:m[1]},style:{},textContent:'',getAttribute:()=>'10',set innerHTML(v){ this.markup = v; this.textContent = v.replace(/<[^>]+>/g,''); }});
  c.setHTML = (selector,value) => { if (selector === '#energy-hero-scene' && value !== html) { html = value; draws++; } };
  c.$ = () => ({querySelector:()=>html ? svg : null});
  const show = s => { const d = c.energyDiagram(s); c.energyHeader(d && s,d?.labels); return {diagram:d,html,draws,aria:svg.attrs['aria-label'],text:k=>texts[k]?.textContent,size:k=>texts[k]?.style.fontSize,markup:k=>texts[k]?.markup}; };
  return {...show(state),show};
}

test('nagłówek Energii pokazuje te same wartości co diagram przepływu', () => {
  const h = header(now({grid:-510,home:1240,solar:2400,battery:-650,soc:72,ev:0,evCar:{soc:58,charging:false},src:src({solar:[{}],battery:[{}]})}));
  for (const k of ['solar','battery','home','ev','grid']) assert.equal(h.text(k),h.diagram.labels[k],k);
  assert.equal(h.text('battery-p'),'72%');
  assert.equal(h.text('battery-s'),'ładowanie');
  assert.equal(h.text('ev-s'),'58% · Samochód');
  assert.equal(h.text('grid-s'),'oddawanie do sieci');
  // two lines at full size instead of one shrunken line
  assert.equal((h.markup('grid-s').match(/<tspan/g) || []).length,2);
  assert.equal(h.size('grid-s'),'');
  assert.equal(h.aria,h.diagram.labels.aria);
});

test('nagłówek Energii rysuje tylko źródła, które dom ma', () => {
  const h = header(now({solar:900,src:src({solar:[{}]})}));
  assert.match(h.html,/data-k="solar"/);
  assert.doesNotMatch(h.html,/data-k="(?:battery|ev|d0)"/);
  assert.equal(header(now()).html,'');
});

test('nagłówek Energii: brak odczytu to „—” bez przepływu i bez poziomu baterii', () => {
  const h = header(now({solar:null,battery:null,src:src({solar:[{}],battery:[{}]})}));
  assert.equal(h.text('solar'),'—');
  assert.doesNotMatch(h.html,/en-level/);
  assert.equal((h.html.match(/class="en-flow/g) || []).length,1);
  assert.doesNotMatch(h.html,/NaN|undefined/);
});

test('nagłówek Energii: odbiorniki z diagramu są gałęziami domu, najwyżej cztery', () => {
  const devices = Array.from({length:6},(_,i)=>({id:`sensor.d${i}`,name:`Pralka ${i}`,icon:'bolt',power:i * 100}));
  const h = header(now({devices}));
  assert.equal(h.text('d3'),h.diagram.labels.d3);
  assert.equal(h.text('d3-s'),'Pralka 3');
  assert.doesNotMatch(h.html,/data-k="d4"/);
});

test('nagłówek Energii: nowa liczba nie rysuje obrazka od nowa, zmiana kierunku tak', () => {
  const s = {solar:2400,battery:-650,soc:72,src:src({solar:[{}],battery:[{}]})};
  const h = header(now(s));
  const same = h.show(now({...s,solar:2410}));
  assert.equal(same.draws,1);
  assert.equal(same.text('solar'),same.diagram.labels.solar);
  const turned = h.show(now({...s,battery:650}));
  assert.equal(turned.draws,2);
  assert.match(turned.html,/en-flow/);
});

test('nagłówek Energii: kierunek kropek — do domu, z domu do auta i do sieci', () => {
  const {run} = loadCard(), back = flows => (run(`energyHeroScene(${JSON.stringify({flows})})`).match(/en-flow back/g) || []).length;
  assert.equal(back({home:1,solar:500,grid:500,battery:500}),0);
  assert.equal(back({home:1,grid:-500}),1);
  assert.equal(back({home:1,ev:7000}),1);
});
