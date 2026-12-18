import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const meter = 'sensor.power';

function setup(energyPage) {
  const card = cardWith(makeHass({language:'en',entities:[{id:meter,state:'100',attrs:{unit_of_measurement:'W'}}]}), {
    power_entity:meter, overview:['energy'], energy_page:energyPage,
  });
  const {rows,rooms} = card.getModel();
  const row = card.row(meter);
  card.powerId = meter;
  card.powerLog = [{v:80,t:Date.now()-40000},{v:120,t:Date.now()-20000},{v:100,t:Date.now()-10000}];
  let gridWrites = 0;
  const grid = {set innerHTML(value) { this.html = value; gridWrites++; }};
  const value = {}, details = {}, direction = {};
  const makePath = () => ({setAttribute(name,value) { assert.equal(name,'d'); this.d = value; }});
  const fill = makePath(), line = makePath();
  const graph = {querySelectorAll:()=>[fill,line]};
  const tile = {
    classList:{toggle:(name,on)=>{ assert.equal(name,'active'); tile.active = on; }},
    querySelector(selector) {
      if (selector === '.value') return value;
      if (selector === '[data-home-energy-part="spark"]') return graph;
      if (selector === '[data-home-energy-part="direction"]') return direction;
      assert.equal(selector,'[data-home-energy-part="price"]');
      return details;
    },
  };
  card.$ = selector=>selector === '.overview' ? grid : tile;
  const scroll = {scrollTop:480};
  card.captureScrollPositions = () => [[scroll,scroll.scrollTop]];
  const restore = card.restoreScrollPositions.bind(card);
  let scrollRestores = 0;
  card.restoreScrollPositions = boxes=>{ scrollRestores++; restore(boxes); };
  const render = () => card.renderHomeOverview(rows,rooms);
  return {card,row,render,grid,gridWrites:()=>gridWrites,scrollRestores:()=>scrollRestores,value,graph,line,tile,details,direction};
}

test('Home power and sparkline update without rebuilding the card grid', () => {
  const f = setup();
  f.render();
  assert.match(f.grid.html,/100 W/);
  assert.equal(f.gridWrites(),1);
  const initialScrollRestores = f.scrollRestores();
  f.row.state = '150';
  f.render();
  assert.equal(f.value.textContent,'150 W');
  assert.equal(f.line.d,f.card.sparkPath());
  assert.equal(f.gridWrites(),1);
  assert.equal(f.scrollRestores(),initialScrollRestores,'same-size updates avoid the scroll restoration path');

  const amendedPrice = {pence:20,text:'20 p/kWh'};
  f.card.energyRate = () => amendedPrice;
  f.card.pressed = {el:{isConnected:true},at:Date.now()};
  f.grid.contains = el=>el === f.card.pressed?.el;
  f.render();
  assert.equal(f.details.innerHTML,undefined);
  assert.equal(f.card.heldBack,true);
  f.card.pressed = null;
  f.render();
  assert.match(f.details.innerHTML,/20 p\/kWh/);
  assert.equal(f.gridWrites(),1);
  assert.equal(f.scrollRestores(),initialScrollRestores+1);

  f.card.powerLog = [];
  f.row.state = 'unavailable';
  f.render();
  assert.equal(f.value.textContent,'—');
  assert.equal(f.tile.active,false);
  assert.equal(f.graph.innerHTML,'');
  assert.equal(f.gridWrites(),1);
});

test('Home layout changes still replace the grid with current energy data', () => {
  const f = setup();
  f.render();
  f.card.config.overview = ['energy','climate'];
  f.row.state = '260';
  f.render();
  assert.equal(f.gridWrites(),2);
  assert.match(f.grid.html,/260 W/);
  assert.match(f.grid.html,/data-card="climate"/);
});

test('Home shows the grid direction next to the unchanged signed reading and patches it in place', () => {
  const f = setup({grid_power:meter,home_power:'sensor.house'});
  f.render();
  assert.match(f.grid.html,/100 W<\/span><div data-home-energy-part="direction"><small>importing<\/small>/);
  for (const [state,power,direction] of [['-38','-38 W','<small>exporting</small>'],['0','0 W',''],['unavailable','—','']]) {
    f.row.state = state;
    f.render();
    assert.equal(f.value.textContent,power);
    assert.equal(f.direction.innerHTML,direction);
    assert.equal(f.gridWrites(),1);
  }
  f.row.state = 'n/a';
  f.render();
  assert.equal(f.direction.innerHTML,'');
});

test('Home uses the Energy configuration for inverted or export-only readings', () => {
  for (const config of [{grid_power:meter,home_power:'sensor.house',invert:[meter]}, {grid_export_power:meter}]) {
    const f = setup(config);
    f.render();
    assert.match(f.grid.html,/100 W<\/span><div data-home-energy-part="direction"><small>exporting<\/small>/);
  }
  const f = setup();
  f.render();
  assert.match(f.grid.html,/100 W<\/span><div data-home-energy-part="direction"><\/div>/);
});
