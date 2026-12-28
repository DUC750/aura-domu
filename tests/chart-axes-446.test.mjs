import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hour = 3600000, entity = 'sensor.temp', key = `${entity}|24h|mean|°C`;
function setup(language = 'en') {
  const {AuraDomu,run} = loadCard(), card = new AuraDomu();
  card.config = {};
  card._hass = makeHass({language,entities:[{id:entity,state:'21',attrs:{unit_of_measurement:'°C',state_class:'measurement'}}]});
  card._hass.config = {...card._hass.config,time_zone:'Europe/Warsaw'};
  card.applyLang();
  return {card,run};
}

test('#446 axis values are round and contain every reading',()=>{
  const {run} = setup(), axis = run('chartAxis');
  assert.deepEqual([...axis([20.094,22.662],false).ticks],[20,21,22,23]);
  assert.deepEqual([...axis([7.4,9.5838],true).ticks],[0,5,10]);
  assert.equal(axis([0.012,0.031],false).digits,3);
  for (const [values,bars] of [[[21.5],false],[[0,0],false],[[0,0],true],[[-3.2,-1.1],true],[[-12,40],false],[[1e-7,3e-7],false],[[230000,980000],true],[[0.1,0.3],false]]) {
    const {ticks,y} = axis(values,bars);
    assert.ok(ticks.length >= 2 && ticks.length <= 8,`${values}: ${ticks}`);
    assert.equal(new Set(ticks).size,ticks.length);
    for (const v of values) assert.ok(y(v) >= -1e-6 && y(v) <= 100 + 1e-6,`${v} in ${ticks}`);
    if (bars) assert.ok(ticks.includes(0));
  }
});

test('#446 time marks stay on local clock hours, also when the clock changes',()=>{
  const {run} = setup(), marks = run('chartMarks');
  const local = (t,timeZone)=>new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t);
  for (const zone of ['Europe/Warsaw','Asia/Kolkata','Asia/Kathmandu','America/New_York','UTC']) {
    const end = Date.UTC(2026,11,28,14);
    const day = marks(end-24*hour,end,zone);
    assert.ok(day.length >= 4 && day.length <= 5);
    for (const t of day) assert.match(local(t,zone),/^(00|06|12|18):00$/);
    assert.equal(marks(end-168*hour,end,zone).length,7);
  }
  for (const end of [Date.UTC(2026,9,28,14),Date.UTC(2026,2,31,14)]) {
    const week = marks(end-168*hour,end,'Europe/Warsaw');
    assert.equal(week.length,7);
    for (const t of week) assert.equal(local(t,'Europe/Warsaw'),'00:00');
  }
});

test('#446 the nearest known reading is picked, by touch and with the arrow keys',()=>{
  const {card} = setup();
  const points = Array.from({length:24},(_,i)=>i === 5 || i === 6 ? null : 20 + i / 10), end = Date.UTC(2026,11,28,14);
  const data = {points,start:end-24*hour,end};
  card.historyMemo().set(key,{data});
  const tile = {dataset:{chart:key}}, svg = {closest:()=>tile,getBoundingClientRect:()=>({left:100,width:240}),matches:()=>true};
  svg.querySelector = ()=>svg;
  const target = {matches:()=>true,closest:s=>s === '.history-area' ? {querySelector:()=>svg} : null};
  card.root = {querySelectorAll:()=>[]};
  const hit = card.chartTarget({target});
  assert.equal(card.chartAt(hit,100),0);
  assert.equal(card.chartAt(hit,340),23);
  assert.equal(card.chartAt(hit,154),4,'a gap gives the closest reading');
  assert.equal(card.chartAt(hit,168),7);
  const index = ()=>Math.round((card.chartPick.t-data.start) / hour);
  const press = k=>card.chartKey({key:k,target,preventDefault(){}});
  card.pickChart(hit,4);
  press('ArrowRight'); assert.equal(index(),7);
  press('ArrowLeft'); assert.equal(index(),4);
  press('Home'); press('ArrowLeft'); assert.equal(index(),0);
  press('End'); press('ArrowRight'); assert.equal(index(),23);
  press('Escape'); assert.equal(card.chartPick,null);
  assert.equal(press('Escape'),false);
});

test('#446 the reading names the whole period it covers',()=>{
  const {card,run} = setup(), end = Date.UTC(2026,11,28,13), axis = run('chartAxis');
  const point = card.chartPoint({points:Array(24).fill(21.57),start:end-24*hour,end},23,'°C',axis([20,23],false));
  assert.equal(point.value,'21.6 °C');
  assert.equal(axis([7.4,9.5838],true).detail,2);
  assert.equal(axis([200,1900],false).detail,0);
  assert.match(point.time,/13:00.*14:00/);
});
