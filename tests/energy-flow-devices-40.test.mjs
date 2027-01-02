// #40: własne odbiorniki (np. grzałka PV Ohmpilot) jako gałęzie domu na diagramie przepływu
// i dodatkowy odczyt (np. temperatura wody) na kafelkach urządzeń energii
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const w = (id, state, name = id) => ({id, name, state:String(state), attrs:{unit_of_measurement:'W', device_class:'power'}});
const ENT = [
  w('sensor.grid_power', 800, 'Grid power'), w('sensor.pv_power', 3200, 'PV power'),
  w('sensor.ohmpilot_power', 1500, 'Ohmpilot power'), w('sensor.heat_pump_power', 900, 'Heat pump power'),
  w('sensor.pool_pump_power', 300, 'Pool pump power'), w('sensor.sauna_power', 0, 'Sauna power'), w('sensor.garage_power', 'unavailable', 'Garage power'),
  {id:'sensor.boiler_temp', name:'Boiler temperature', state:'48.3', attrs:{unit_of_measurement:'°C', device_class:'temperature'}},
  {id:'sensor.boiler_offline', name:'Boiler offline', state:'unavailable'},
  {id:'sensor.ohmpilot_today', name:'Ohmpilot today', state:'4.2', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
  {id:'sensor.dishwasher_energy', name:'Dishwasher energy', state:'120.5', attrs:{unit_of_measurement:'kWh', device_class:'energy', state_class:'total_increasing'}},
];
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function card({energyPage = {}, prefs, solar = true, deviceConsumption = []} = {}) {
  const c = cardWith(makeHass({entities:ENT}), {language:'en', energy_page:energyPage});
  c.energyPrefs = {device_consumption:deviceConsumption, energy_sources:[{type:'grid', stat_rate:'sensor.grid_power'}, ...(solar ? [{type:'solar', stat_rate:'sensor.pv_power'}] : [])]};
  c.queue = () => {};
  if (prefs) c.setPrefs(p => { Object.assign(p.energy, prefs); });
  return c;
}
function render(c) {
  const html = {}, nodes = {};
  c.loadEnergyPrefs = async () => {};
  c.loadEnergyDay = async () => {};
  c.fillDiagram = () => {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = sel => nodes[sel] ??= {};
  c.renderEnergy(c.getModel().rows);
  return {html, nodes};
}

test('#40: YAML flow_devices i wybór w Ustawieniach razem, bez powtórzeń; nazwa i ikona z YAML', () => {
  const c = card({
    energyPage:{flow_devices:[{name:'Ohmpilot', power:'sensor.ohmpilot_power', icon:'mdi:water-boiler'}, 'sensor.heat_pump_power', {name:'Bad', power:'light.x'}, {power:'sensor.x y'}]},
    prefs:{flow_devices:['sensor.ohmpilot_power', 'sensor.pool_pump_power']},
  });
  const list = JSON.parse(JSON.stringify(c.flowDevices().map(d => [d.id, d.name, d.icon])));
  assert.deepEqual(list, [
    ['sensor.ohmpilot_power', 'Ohmpilot', 'mdi:water-boiler'],
    ['sensor.heat_pump_power', 'Heat pump power', 'bolt'],
    ['sensor.pool_pump_power', 'Pool pump power', 'bolt'],
  ]);
  const now = c.energyNow();
  assert.deepEqual(JSON.parse(JSON.stringify(now.devices.map(d => d.power))), [1500, 900, 300]);
});

test('#40: diagram ma gałąź każdego odbiornika (najwyżej 4), a kafelki są dla wszystkich', () => {
  const c = card({energyPage:{flow_devices:[
    {name:'Ohmpilot', power:'sensor.ohmpilot_power', icon:'mdi:water-boiler'}, {name:'Heat pump', power:'sensor.heat_pump_power', icon:'fire'},
    {name:'Pool pump', power:'sensor.pool_pump_power'}, {name:'Sauna', power:'sensor.sauna_power'}, {name:'Garage', power:'sensor.garage_power'},
  ]}});
  const d = c.energyDiagram(c.energyNow());
  assert.match(d.html, /viewBox="0 0 640 420"/);
  for (const k of ['d0', 'd1', 'd2', 'd3']) assert.match(d.html, new RegExp(`data-k="${k}"`), k);
  assert.doesNotMatch(d.html, /data-k="d4"/);
  assert.match(d.html, /<foreignObject[^>]*><ha-icon icon="mdi:water-boiler"/);
  assert.equal(d.labels.d0, '1.5 kW');
  assert.equal(d.labels['d0-s'], 'Ohmpilot');
  assert.equal(d.labels.d3, '0 W');
  assert.match(d.labels.aria, /Ohmpilot 1\.5 kW/);
  // kropki: sieć, PV i trzy odbiorniki z poborem (Sauna 0 W = bez kropek); dom to poświata, bez własnej linii
  assert.equal((d.html.match(/<animateMotion/g) || []).length, 3 * 5);
  const {html} = render(c);
  const tiles = html['#energy-body'].match(/class="tile flow-dev[^"]*"/g) || [];
  assert.equal(tiles.length, 5);
  assert.match(text(html['#energy-body']), /Garage —/);
});

test('#40: bez odbiorników diagram jest jak dawniej; sam odbiornik przy sieci też go pokazuje', () => {
  const plain = card();
  const d = plain.energyDiagram(plain.energyNow());
  assert.match(d.html, /viewBox="0 0 640 330"/);
  assert.doesNotMatch(d.html, /data-k="d0"/);
  assert.equal(card({solar:false}).energyDiagram(card({solar:false}).energyNow()), null);
  const own = card({solar:false, prefs:{flow_devices:['sensor.ohmpilot_power']}});
  assert.match(own.energyDiagram(own.energyNow()).html, /data-k="d0"/);
});

test('#40: Ustawienia → Czujniki energii: wiersz „Consumers in the diagram” bez przycisku odwrócenia, lista czujników mocy', () => {
  const c = card({prefs:{flow_devices:['sensor.ohmpilot_power']}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderDevList = () => {};
  c.renderSettings([], []);
  const body = html['#settings-body'];
  assert.match(body, /Consumers in the diagram/);
  assert.match(body, /The diagram fits 4/);
  assert.match(body, /data-act="energy-add" data-key="flow_devices"/);
  assert.doesNotMatch(body, /data-act="energy-flip" data-id="sensor\.ohmpilot_power"/);
  const opts = c.pickOptions('energy', 'flow_devices');
  assert.ok(opts.multi);
  assert.ok(opts.options.some(([v]) => v === 'sensor.sauna_power'));
  assert.ok(!opts.options.some(([v]) => v === 'sensor.boiler_temp'));
});

test('#40: dodatkowy odczyt na kafelku urządzenia energii: YAML extra i chipy z okna urządzenia', () => {
  const c = card({energyPage:{devices:[{name:'Ohmpilot', today:'sensor.ohmpilot_today', power:'sensor.ohmpilot_power', extra:['sensor.boiler_temp', 'sensor.boiler_offline']}]}});
  let {html} = render(c);
  const tile = () => html['#energy-body'].match(/<article class="entity[^]*?<\/article>/g).find(t => /Ohmpilot/.test(t));
  assert.match(tile(), /class="chips tile-chips"[^]*48\.3 °C/);
  // chip bez odczytu znika
  assert.equal((tile().match(/state-chip/g) || []).length, 1);
  // okno urządzenia ma sekcję chipów, a dodany chip trafia na kafelek
  const dlg = {open:true, close(){}};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? dlg : $(sel);
  c.editing = {type:'entity', id:'sensor.ohmpilot_today'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /data-pick="chip" data-id="sensor\.ohmpilot_today"/);
  c.editEntity('sensor.ohmpilot_today', o => { o.chips = [{e:'sensor.pool_pump_power'}]; });
  ({html} = render(c));
  assert.match(tile(), /48\.3 °C[^]*300 W/);
});

test('#40: chipy na urządzeniu z panelu Energia HA', () => {
  const c = card({deviceConsumption:[{stat_consumption:'sensor.dishwasher_energy', name:'Dishwasher'}]});
  assert.ok(c.energyDeviceIds().has('sensor.dishwasher_energy'));
  c.editEntity('sensor.dishwasher_energy', o => { o.chips = [{e:'sensor.boiler_temp'}]; });
  const {html} = render(c);
  assert.match(html['#energy-body'], /Dishwasher[^]*tile-chips[^]*48\.3 °C/);
});

test('a pencil in the list of energy sensors opens the name, and the list comes back with the new one', () => {
  const c = card({prefs:{flow_devices:['sensor.ohmpilot_power']}}), id = 'sensor.ohmpilot_power', opened = [];
  let html = '', open = false;
  const list = {scrollTop:0}, search = {value:'', dispatchEvent(ev) { this.sent = ev.type; }};
  const dlg = {dataset:{}, get open() { return open; }, set innerHTML(v) { html = v; }, showModal() { open = true; }, close() { open = false; },
    querySelector:sel => sel === '.pick-list' ? list : sel === '.pick-search' ? search : null};
  c.$ = sel => sel === '.pick-dialog' ? dlg : null;
  c.openEditor = what => opened.push(what);
  c.ui.page = 'settings';
  Object.defineProperty(c,'isConnected',{value:true});
  c.openPicker('energy','flow_devices');
  assert.match(html, /data-act="pick-edit" data-id="sensor\.ohmpilot_power"[^>]*aria-label="Rename: Ohmpilot power"/);
  // every sensor is a closed row of its own, otherwise the list falls apart
  const rows = html.match(/<div class="pick-row"><button class="pick-opt"(?:(?!<div).)*?<\/button><button class="round"(?:(?!<div).)*?<\/button><\/div>/gs);
  assert.equal(rows.length, html.match(/data-act="pick-edit"/g).length);
  list.scrollTop = 120; search.value = 'ohm';
  c.pickEdit(id);
  assert.equal(open, false);
  assert.deepEqual(JSON.parse(JSON.stringify(opened)), [{type:'entity', id, pickBack:{id:'flow_devices', text:'ohm', top:120}}]);
  c.editEntity(id, o => { o.name = 'Heater'; });
  list.scrollTop = 0; search.value = '';
  c.pickReturn(opened[0].pickBack);
  assert.equal(open, true);
  assert.match(html, /<span>Heater · /);
  assert.equal(list.scrollTop, 120);
  assert.equal(search.value, 'ohm');
  assert.equal(c.flowDevices()[0].name, 'Heater');
  assert.doesNotMatch(c.sensorPen('sensor.not_there'), /button/);
});

test('the note below the list of energy sensors does not cover the last row', async () => {
  const {readFile} = await import('node:fs/promises'), css = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(css, /\.pick-note\{margin:\d/);
});
