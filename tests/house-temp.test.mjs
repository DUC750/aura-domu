// 0.18.3: temperatura domu — termostat (domyślnie), jedno pomieszczenie, średnia wszystkich albo wybranych;
// kafelek Klimat na Domu bez termostatu; ta sama logika dla Domu, pigułki i zakładki Klimat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const t = (id, state, unit = '°C') => ({id, name:id, state:String(state), attrs:{device_class:'temperature', unit_of_measurement:unit}});
const rooms = [{id:'living', name:'Living', temperature:'sensor.t_living'}, {id:'bed', name:'Bedroom', temperature:'sensor.t_bed'},
  {id:'balcony', name:'Balcony', temperature:'sensor.t_balcony'}, {id:'cellar', name:'Cellar', temperature:'sensor.t_cellar'}, {id:'office', name:'Office', temperature:'sensor.t_office'}];
const sensors = [t('sensor.t_living', 21), t('sensor.t_bed', 19), t('sensor.t_balcony', 4), t('sensor.t_cellar', 9), t('sensor.t_office', 'unavailable')];
const thermo = {id:'climate.nest', name:'Nest', state:'heat', attrs:{current_temperature:22.5, temperature:21, hvac_modes:['off','heat'], hvac_action:'idle'}};
function home(entities, config = {rooms}) {
  const c = cardWith(makeHass({entities}), config);
  const m = c.getModel();
  return {c, tile:() => { c.invalidate(); return c.overview(c.getModel().rows, c.getModel().rooms); }, m};
}

test('z termostatem: kafelek i pigułka jak dotąd (termostat z przyciskami), zakładka – średnia pomieszczeń', () => {
  const {c, tile} = home([...sensors, thermo]);
  const html = tile();
  assert.match(html, /data-act="temp" data-step="-1"/);
  assert.ok(c.snapshot.chips.some(([g, x]) => g === 'thermo' && x.startsWith('22,5')), JSON.stringify(c.snapshot.chips));
  assert.equal(c.houseTemp().mode, 'thermostat');
});

test('bez termostatu: kafelek pokazuje średnią dostępnych pomieszczeń i ich liczbę, bez przycisków −/+', () => {
  const {c, tile} = home(sensors);
  const html = tile();
  const h = c.houseTemp();
  assert.equal(h.mode, 'auto');
  assert.equal(h.count, 4);
  assert.equal(h.value, (21 + 19 + 4 + 9) / 4);
  assert.match(html, /średnia · 4 pomieszczenia/);
  assert.doesNotMatch(html, /data-act="temp"/);
  assert.doesNotMatch(html, /Brak termostatu/);
});

test('średnia wybranych: balkon i piwnica wyłączone, ale nadal są w pokojach', () => {
  const {c, tile} = home([...sensors, thermo]);
  c.setPrefs(p=>{ p.rooms['@climate'] = {mode:'selected'}; p.rooms.balcony = {avg:false}; p.rooms.cellar = {avg:false}; });
  const html = tile();
  const h = c.houseTemp();
  assert.equal(h.count, 2);
  assert.equal(h.value, 20);
  assert.match(html, /20 °C|20°C|20,0/);
  assert.doesNotMatch(html, /data-act="temp"/);
  assert.deepEqual(c.getModel().rooms.map(r=>r.id).filter(id=>['balcony','cellar'].includes(id)), ['balcony','cellar']);
  assert.ok(c.snapshot.chips.some(([g, x]) => g === 'thermo' && /średnia/.test(x)));
});

test('jedno pomieszczenie: nazwa i temperatura; brak wybranego pokoju wraca do automatu', () => {
  const {c, tile} = home(sensors);
  c.setPrefs(p=>{ p.rooms['@climate'] = {mode:'room', room:'bed'}; });
  assert.match(tile(), /<small>Bedroom<\/small>/);
  assert.equal(c.houseTemp().value, 19);
  c.setPrefs(p=>{ p.rooms['@climate'] = {mode:'room', room:'gone'}; });
  c.invalidate();
  assert.equal(c.houseTemp().mode, 'auto');
});

test('niedostępne i błędne odczyty są pomijane; bez żadnej temperatury jest komunikat', () => {
  const {c} = home([t('sensor.t_living', 'unknown'), t('sensor.t_bed', 999), t('sensor.t_balcony', ''), t('sensor.t_cellar', 'abc'), t('sensor.t_office', 'unavailable')]);
  const h = c.houseTemp();
  assert.equal(h.value, null);
  assert.equal(h.count, 0);
  assert.match(c.houseTempBody(h), /—.*Brak odczytów temperatury/s);
});

test('°F: wartości w stopniach Fahrenheita są przyjmowane', () => {
  const hass = makeHass({entities:[t('sensor.t_living', 70, '°F'), t('sensor.t_bed', 66, '°F')]});
  hass.config.unit_system.temperature = '°F';
  const c = cardWith(hass, {rooms:rooms.slice(0, 2)});
  assert.equal(c.houseTemp().value, 68);
});

test('ustawienia przetrwają odświeżenie: zapis na koncie HA przechodzi przez walidację', () => {
  const {c} = home(sensors);
  c.setPrefs(p=>{ p.rooms['@climate'] = {mode:'selected', room:'bed'}; p.rooms.balcony = {avg:false, pos:2}; });
  const saved = JSON.parse(JSON.stringify(c.ensureStore().user));
  const d = cardWith(makeHass({entities:sensors}), {rooms});
  d.ensureStore().user = saved; d.prefsCache = null; d.invalidate();
  assert.equal(d.climatePref().mode, 'selected');
  assert.equal(d.roomInAvg('balcony'), false);
  assert.equal(d.roomInAvg('living'), true);
});

test('Ustawienia: kafelek Temperatura domu z trybami i listą pomieszczeń do zaznaczania', () => {
  const {c} = home(sensors);
  c.setPrefs(p=>{ p.rooms['@climate'] = {mode:'selected'}; p.rooms.cellar = {avg:false}; });
  const html = c.houseTempTile();
  assert.equal((html.match(/data-act="clim-mode"/g) || []).length, 4);
  assert.match(html, /data-act="clim-avg" data-val="cellar" aria-pressed="false"/);
  assert.match(html, /data-act="clim-avg" data-val="living" aria-pressed="true"/);
});

test('kafelek Klimat bez termostatu: do 4 pomieszczeń z temperaturą pod liczbą, bez pustego miejsca', () => {
  const {tile} = home(sensors);
  const html = tile();
  const card = html.slice(html.indexOf('data-card="climate"')).split('</article>')[0];
  assert.match(card, /<div class="tags"><span class="tag">Living 21°<\/span><span class="tag">Bedroom 19°<\/span><span class="tag">Balcony 4°<\/span><span class="tag">Cellar 9°<\/span><\/div>/);
  assert.doesNotMatch(card, /Office/);
});

test('Home temperature help uses the visible climate names and escapes custom labels', () => {
  const {c} = home([...sensors,thermo],{rooms,language:'en'});
  const description = () => c.houseTempTile().match(/<p class="note-line">([^<]*)<\/p>/)[1];
  assert.ok(description().includes('“'+c.tabLabel('climate')+'”'));
  c.setPrefs(p=>{ p.ui.tab_names = {climate:'Comfort <Home>',heating:'Heat & water'}; });
  assert.equal((description().match(/Comfort &lt;Home&gt;/g) || []).length,2);
  c.tabVisible = key => key === 'heating';
  assert.match(description(),/“Heat &amp; water” tile.*“Comfort &lt;Home&gt;” tab/);
});
