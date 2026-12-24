import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard, withTileTools} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('Sport: kolejne renderFootball w odliczaniu PRE nie przebudowuje #football-body (logo nie skacze)', () => {
  const kickoff = new Date(Date.now() + 2 * 36e5 + 15000).toISOString();
  const c = cardWith(makeHass({
    entities:[
      {id:'sensor.bills', state:'PRE', name:'Bills', attrs:{
        team_name:'Bills', team_abbr:'BUF', team_logo:'https://example.com/buf.png',
        opponent_name:'Bears', opponent_abbr:'CHI', opponent_logo:'https://example.com/chi.png',
        date:kickoff, sport:'football', league:'NFL',
      }},
    ],
  }));
  c.gotPrefs('user', {ui:{football:{crest:'logo'}}});
  c.ui.page = 'football';
  const els = {'#football-pills':{innerHTML:'',contains:()=>false}, '#football-body':{innerHTML:'',contains:()=>false}};
  c.$ = sel => els[sel] || null;
  let setCalls = 0;
  const origSetHTML = c.setHTML.bind(c);
  c.setHTML = (sel, val, sig = val) => {
    const prev = c.signatures[sel];
    origSetHTML(sel, val, sig);
    if (sel === '#football-body' && c.signatures[sel] !== prev) setCalls++;
  };
  c.renderFootball();
  assert.equal(setCalls, 1);
  // Symulacja kolejnego tyknięcia po zmianie Date.now() (przez zmianę zegara/encji HA)
  const origNow = Date.now;
  Date.now = () => origNow() + 2000;
  try {
    c.renderFootball();
  } finally {
    Date.now = origNow;
  }
  assert.equal(setCalls, 1);
});

test('#352: kafelek Wczoraj rozdziela Pobór z sieci od Poboru domu i ma angielskie tłumaczenie', () => {
  const c = cardWith(makeHass({
    entities:[
      {id:'sensor.grid_import', state:'1.57', attrs:{unit_of_measurement:'kWh'}},
      {id:'sensor.solar', state:'4.07', attrs:{unit_of_measurement:'kWh'}},
      {id:'sensor.bat_in', state:'2.70', attrs:{unit_of_measurement:'kWh'}},
      {id:'sensor.bat_out', state:'1.76', attrs:{unit_of_measurement:'kWh'}},
    ],
  }), {lang:'en'});
  c.config.language = 'en';
  c.applyLang();
  c.energyPrefs = {
    energy_sources:[
      {type:'grid', flow_from:[{stat_energy_from:'sensor.grid_import', number_energy_price:0.269}], flow_to:[]},
      {type:'solar', stat_energy_from:'sensor.solar'},
      {type:'battery', stat_energy_from:'sensor.bat_in', stat_energy_to:'sensor.bat_out'},
    ],
  };
  c.energyCostSummary = () => ({
    yesterday:{value:0.42, currency:'EUR', estimate:false},
    gridYesterday:1.57,
    totalYesterday:4.70,
  });
  const rows = c.yesterdayHomeData();
  assert.ok(rows);
  const gridRow = rows.find(([k])=>k === 'Pobór z sieci');
  const homeRow = rows.find(([k])=>k === 'Pobór domu');
  assert.ok(gridRow);
  assert.ok(homeRow);
  assert.match(gridRow[1], /1[.,]6/);
  assert.match(homeRow[1], /4[.,]7/);
  const html = c.yesterdayHomeCard(rows);
  assert.match(html, /Grid import/);
  assert.match(html, /Home use/);
});

test('#350: kafelek-link do innego pulpitu HA działa na zakładce Ogrzewanie z trybikiem Dostosuj', () => {
  const {AuraDomu} = loadCard({specialTileCreation:true, fetchLanguage:()=>null});
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({entities:[]});
  c.applyLang();
  c.queue = c.toast = ()=>{};
  c.$ = ()=>null;
  withTileTools(c);
  c.ui.page = 'heating';
  c.tabEdit = 'heating';
  const res = c.editSpecialTile('heating', 'add', null, {
    instance:{type:'link', options:{name:'Wykresy pompy', path:'/pompa-ciepla', icon:'thermo'}},
  });
  assert.equal(res.ok, true, res.reason);
  const extra = c.tabExtraBlock('heating', false);
  assert.match(extra, /Wykresy pompy/);
  assert.match(extra, /data-act="menu-link"/);
  assert.match(extra, /data-path="\/pompa-ciepla"/);
  const extraEdit = c.tabExtraBlock('heating', true);
  assert.match(extraEdit, /data-act="special-edit"/);
  assert.match(extraEdit, /data-act="special-remove"/);
});

test('#351: zmiana nazwy i ukrywanie nagłówka sekcji w block() działa w pokoju i na zakładkach', () => {
  const c = cardWith(makeHass({entities:[]}));
  c.ui.page = 'rooms';
  c.editSectionTitle('rooms', 'Dodatkowe kafelki', 'Budzik');
  assert.match(c.block('Dodatkowe kafelki', 'spark', '<div>ok</div>'), /Budzik/);
  c.editSectionTitle('rooms', 'Dodatkowe kafelki', false);
  const hiddenHtml = c.block('Dodatkowe kafelki', 'spark', '<div>ok</div>');
  assert.doesNotMatch(hiddenHtml, /<div class="block-head">/);
  assert.match(hiddenHtml, /<div>ok<\/div>/);
  c.tabEdit = 'rooms';
  const editHtml = c.block('Dodatkowe kafelki', 'spark', '<div>ok</div>');
  assert.match(editHtml, /data-act="sec-title-toggle"/);
});

test('#351: kliknięcie sec-title-edit i sec-title-toggle w trybie edycji pokoju nie jest blokowane', () => {
  const c = cardWith(makeHass({entities:[]}));
  c.ui.page = 'room';
  c.ui.area = 'salon';
  c.editMode = true;
  let opened = null;
  c.openEditor = ed => { opened = ed; };
  const btnEdit = {dataset:{act:'sec-title-edit', tab:'room:salon', val:'Urządzenia'}, closest:()=>null};
  const btnToggle = {dataset:{act:'sec-title-toggle', tab:'room:salon', val:'Dodatkowe kafelki'}, closest:()=>null};
  const roomBody = {contains: el => el === btnEdit || el === btnToggle};
  c.$ = sel => sel === '#room-body' ? roomBody : null;

  c.click({preventDefault(){}, stopPropagation(){}, target:{closest: sel => sel === 'button' ? btnEdit : null}});
  assert.deepEqual({...opened}, {type:'sectitle', tab:'room:salon', key:'Urządzenia'});

  c.click({preventDefault(){}, stopPropagation(){}, target:{closest: sel => sel === 'button' ? btnToggle : null}});
  assert.equal(c.tabCustom('room:salon').titles?.['Dodatkowe kafelki'], false);

  // Ponowne kliknięcie „Pokaż nagłówek” (sec-title-toggle) przywraca nagłówek
  c.click({preventDefault(){}, stopPropagation(){}, target:{closest: sel => sel === 'button' ? btnToggle : null}});
  assert.equal(c.tabCustom('room:salon').titles?.['Dodatkowe kafelki'], undefined);

  // Zapis nowej nazwy przez edytor (ed-sectitle-save)
  c.editing = {type:'sectitle', tab:'room:salon', key:'Urządzenia'};
  c.toast = () => {};
  c.$ = sel => sel === '.sec-title-name' ? {value:'Moje sprzęty'} : sel === '.aura-dialog' ? {close(){}} : null;
  c.editorAction('ed-sectitle-save');
  assert.equal(c.tabCustom('room:salon').titles?.['Urządzenia'], 'Moje sprzęty');
});
