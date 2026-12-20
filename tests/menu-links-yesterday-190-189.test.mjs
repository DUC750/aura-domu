import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));

test('Skróty w menu Aury: zapis, kolejność, walidacja ścieżki i nawigacja (#190 cz. 2)', () => {
  const c = cardWith(makeHass({entities:[{id:'light.salon', name:'Lampa', state:'on'}]}));
  c.queue = () => {};
  assert.deepEqual(plain(c.menuLinks()), []);

  // niepoprawna ścieżka bez / nie przechodzi normalizacji
  c.setPrefs(q=>{
    q.ui.menu_links = [
      {name:'Zły', path:'http://example.com', icon:'spark'},
      {name:'Music', path:'/music-assistant', icon:'mdi:music'},
      {name:'Plan', path:'/lovelace/plan', icon:'home'},
    ];
  });
  assert.deepEqual(plain(c.menuLinks()), [
    {name:'Music', path:'/music-assistant', icon:'mdi:music'},
    {name:'Plan', path:'/lovelace/plan', icon:'home'},
  ]);

  // przesunięcie i usunięcie z poziomu click()
  const btn = (act, val) => ({dataset:{act, val}, closest: sel => sel === 'button' ? {dataset:{act, val}} : null});
  c.click({target:btn('menu-link-up', '1'), preventDefault(){}, stopPropagation(){}});
  assert.deepEqual(plain(c.menuLinks().map(x=>x.name)), ['Plan', 'Music']);

  let navigatedTo = null;
  c.openHaPage = p => { navigatedTo = p; };
  c.navOpen = true;
  const linkBtn = {dataset:{act:'menu-link', path:'/lovelace/plan'}, closest: sel => sel === 'button' ? linkBtn : sel === '.nav' ? {} : null};
  c.click({target:linkBtn, preventDefault(){}, stopPropagation(){}});
  assert.equal(navigatedTo, '/lovelace/plan');
  assert.equal(c.navOpen, false);

  c.click({target:btn('menu-link-del', '0'), preventDefault(){}, stopPropagation(){}});
  assert.deepEqual(plain(c.menuLinks().map(x=>x.name)), ['Music']);
});

test('Kafelek Wczoraj na Domu: dane z energyCostData i czujnika COP, brak bez danych (#189 pkt 3)', () => {
  const hEmpty = makeHass({entities:[{id:'light.salon', name:'Lampa', state:'on'}]});
  const cEmpty = cardWith(hEmpty);
  cEmpty.queue = () => {};
  assert.equal(cEmpty.yesterdayHomeData(), null);
  assert.doesNotMatch(cEmpty.overview(cEmpty.getModel().rows, cEmpty.getModel().rooms), /data-card="yesterday"/);

  const h = makeHass({
    entities:[
      {id:'light.salon', name:'Lampa', state:'on'},
      {id:'sensor.grid_import', name:'Pobór z sieci', state:'1200', attrs:{unit_of_measurement:'kWh'}},
      {id:'sensor.grid_cost', name:'Koszt sieci', state:'500', attrs:{unit_of_measurement:'PLN'}},
      {id:'sensor.pompa_cop_yesterday', name:'Pompa COP yesterday', state:'3.7', attrs:{}},
    ],
  });
  h.config.currency = 'PLN';
  const c = cardWith(h, {overview:['lights','energy','yesterday']});
  c.queue = () => {};
  c.setCostStat('home', 'sensor.grid_import');
  c.setCostStat('cost', 'sensor.grid_cost');
  c.energyCostData = {
    key:JSON.stringify(c.energyCostPlan({})),
    day:c.dayKey(Date.now()),
    connection:h.connection,
    at:Date.now(),
    currency:{'sensor.grid_cost':'PLN'},
    energy:{day:{}, month:{}, yesterday:{'sensor.grid_import':38.4}},
    costs:{day:{}, month:{}, yesterday:{'sensor.grid_cost':18.5}},
  };

  const data = c.yesterdayHomeData();
  assert.ok(data && data.length === 3);
  assert.equal(data[0][0], 'Prąd');
  assert.equal(data[1][0], 'Pobór domu');
  assert.equal(data[2][0], 'COP');

  const html = c.overview(c.getModel().rows, c.getModel().rooms);
  assert.match(html, /data-card="yesterday"/);
  assert.match(html, /Wczoraj/);
  assert.match(html, /38[,.]4\s*kWh/);
  assert.match(html, /3[,.]7/);

  let dest = null;
  c.navigate = tab => { dest = tab; };
  c.openGroup('yesterday');
  assert.equal(dest, 'energy');
});

test('Skróty w menu Aury: puste ui.menu_links nie blokuje YAML oraz mount() zeruje stan paska (#363)', () => {
  const c = cardWith(
    makeHass({entities:[{id:'light.salon', name:'Lampa', state:'on'}]}),
    {menu_links:[{name:'Smart #1', path:'/aura-test/smart-1', icon:'spark'}]},
  );
  c.queue = () => {};
  c.setPrefs(q=>{ q.ui.menu_links = []; });
  assert.deepEqual(plain(c.menuLinks()), [{name:'Smart #1', path:'/aura-test/smart-1', icon:'spark'}]);

  const noopEl = {addEventListener(){}};
  c.shadowRoot = {innerHTML:'', querySelector:() => noopEl};
  c.navLinksSig = JSON.stringify(c.menuLinks());
  c.navOrder = 'home,rooms';
  c.revealedTab = {};
  c.mount();
  assert.equal(c.navLinksSig, null);
  assert.equal(c.navOrder, null);
  assert.equal(c.revealedTab, null);
});
