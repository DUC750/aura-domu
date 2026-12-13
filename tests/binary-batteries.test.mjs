// Baterie bez procentów: binary_sensor z device_class battery (np. termostaty tado) — on = słaba, off = w porządku.
// Liczą się na Domu (chip, okno, komunikat) i w Ochronie; urządzenie z baterią w % nie jest liczone drugi raz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pct = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}, ...extra});
const bin = (id, state, extra = {}) => ({id, name:id, state, attrs:{device_class:'battery'}, ...extra});
const plain = v => JSON.parse(JSON.stringify(v));

function setup(entities, devices = [], areas = []) {
  const c = cardWith(makeHass({areas, devices, entities}), {});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);
  const chip = g => { c.overview(c.getModel().rows, c.getModel().rooms); return plain(c.snapshot.chips.find(([x]) => x === g) || null); };
  return {c, html, chip};
}

test('binarna bateria „on” liczy się jako słaba, „off” jako w porządku; słabe najpierw, w porządku na końcu', () => {
  const {c, chip} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), bin('binary_sensor.tado_kueche_batterie', 'off'), pct('sensor.dimmer_battery', 13), pct('sensor.door_battery', 80)]);
  const rows = c.getModel().rows;
  assert.deepEqual(plain(c.allBatteries(rows).map(r=>r.id)), ['binary_sensor.tado_bad_batterie','sensor.dimmer_battery','sensor.door_battery','binary_sensor.tado_kueche_batterie']);
  assert.deepEqual(plain(c.lowBatteries(rows).map(r=>r.id)), ['binary_sensor.tado_bad_batterie','sensor.dimmer_battery']);
  assert.deepEqual(chip('bolt'), ['bolt', '2 słabe baterie', 'battery-list']);
  assert.match(c.snapshot.brief, /binary_sensor\.tado_bad_batterie/);
  assert.equal(c.stateText(c.row('binary_sensor.tado_bad_batterie')), 'Niska');
  assert.equal(c.stateText(c.row('binary_sensor.tado_kueche_batterie')), 'OK');
});

test('okno baterii pokazuje „Niska” / „OK” zamiast procentów, wyciszenie działa jak dla procentów', () => {
  const {c, html, chip} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), bin('binary_sensor.tado_kueche_batterie', 'off'), pct('sensor.door_battery', 80)]);
  c.editing = {type:'batteries'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /binary_sensor\.tado_bad_batterie<\/b><small>Niska/);
  assert.match(html['.aura-dialog'], /data-act="ed-batmute" data-val="binary_sensor\.tado_bad_batterie"/);
  assert.doesNotMatch(html['.aura-dialog'], /NaN/);
  c.batDlgAll = true; c.renderEditor();
  assert.match(html['.aura-dialog'], /binary_sensor\.tado_kueche_batterie<\/b><small>OK/);
  c.editorAction('ed-batmute', 'binary_sensor.tado_bad_batterie');
  assert.equal(chip('bolt'), null);
  // tryb „Zawsze (wszystkie)”: najsłabsza bez procentów nie daje „NaN%”
  c.setPrefs(q=>{ q.ui.battery_chip = 'all'; });
  assert.deepEqual(chip('battery'), ['battery', 'Baterie · Niska', 'battery-list']);
});

test('komunikat baterii: same binarne dają ostrzeżenie „Niska”, z procentami zostaje najniższy %', () => {
  const {c} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), pct('sensor.door_battery', 80)]);
  c.setPrefs(q=>{ q.ui.notice_battery = true; });
  let n = c.noticeList(c.getModel().rows).find(x=>x.kind === 'battery');
  assert.equal(n.title, '1 słaba bateria · Niska');
  assert.equal(n.sev, 'warn');
  const d = setup([bin('binary_sensor.tado_bad_batterie', 'on'), pct('sensor.door_battery', 7)]).c;
  d.setPrefs(q=>{ q.ui.notice_battery = true; });
  n = d.noticeList(d.getModel().rows).find(x=>x.kind === 'battery');
  assert.equal(n.title, '2 słabe baterie · 7%');
  assert.equal(n.sev, 'alert');
});

test('urządzenie z baterią w % i dodatkowym „battery low” (Zigbee2MQTT) liczy się raz; bez odczytu i ukryte pomijane', () => {
  const {c} = setup([pct('sensor.motion_battery', 90, {device:'d1'}), bin('binary_sensor.motion_battery_low', 'on', {device:'d1'}),
    bin('binary_sensor.tado_x', 'unavailable', {device:'d2'}), bin('binary_sensor.tado_y', 'on', {device:'d3', hidden:true})],
    [{id:'d1'}, {id:'d2'}, {id:'d3'}]);
  assert.deepEqual(plain(c.allBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.motion_battery']);
});

test('Ochrona: binarna bateria czujnika okna trafia do „Baterie czujników” (bez dubla przy baterii w %)', () => {
  const {c, html} = setup([
    {id:'binary_sensor.okno', name:'Okno', state:'off', attrs:{device_class:'window'}, device:'w1', area:'bed'}, bin('binary_sensor.okno_battery', 'on', {device:'w1', area:'bed'}),
    {id:'binary_sensor.drzwi', name:'Drzwi', state:'off', attrs:{device_class:'door'}, device:'w2', area:'bed'}, pct('sensor.drzwi_battery', 50, {device:'w2', area:'bed'}), bin('binary_sensor.drzwi_battery_low', 'off', {device:'w2', area:'bed'}),
  ], [{id:'w1', area:'bed'}, {id:'w2', area:'bed'}], [{id:'bed', name:'Sypialnia'}]);
  c.getModel();
  assert.deepEqual(plain(c.auto.security_page.batteries.map(b=>b.entity)), ['sensor.drzwi_battery','binary_sensor.okno_battery']);
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.match(all, /data-warn="true"[^>]*><button class="entity-main" data-act="details" data-id="binary_sensor\.okno_battery"/);
  assert.match(all, /Niska/);
  assert.match(all, /Pokaż wszystkie \(2\)/);
});

test('bez baterii binarnych wszystko jak dotąd', () => {
  const {c, chip} = setup([pct('sensor.a', 8), pct('sensor.b', 50)]);
  assert.deepEqual(plain(c.allBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.a','sensor.b']);
  assert.deepEqual(chip('bolt'), ['bolt', '1 słaba bateria', 'battery-list']);
});

function batteryList(language = 'de') {
  const {c, html} = setup([
    pct('sensor.left',1,{device:'left',platform:'hue',name:'Hue Links Batterie'}),
    pct('sensor.right',39,{device:'right',platform:'hue',name:'Hue Rechts Batterie'}),
    bin('binary_sensor.tado','on',{device:'bath',platform:'tado',name:'tado Bad (Cloud) Batteriestatus'}),
  ],[{id:'left',name:'Hue Links',area:'bed'},{id:'right',name:'Hue Rechts',area:'bed'},{id:'bath',name:'tado Bad (Cloud)',area:'bath'}],
  [{id:'bed',name:'Schlafzimmer'},{id:'bath',name:'Bad'}]);
  c._hass.locale.language = language;
  c.applyLang();
  const reg = c._hass.entities;
  reg['sensor.left'].original_name = reg['sensor.right'].original_name = 'Batterie';
  reg['binary_sensor.tado'].original_name = 'Batteriestatus';
  c.editing = {type:'batteries'};
  const list = (all = true) => {
    c.batDlgAll = all;
    c.renderEditor();
    return [...html['.aura-dialog'].matchAll(/<b>(.*?)<\/b><small>/g)].map(m=>m[1]);
  };
  return {c,reg,list,html};
}

test('#164: single tado battery and two Hue dimmers in one room, including the low-only view', () => {
  const {c,list} = batteryList();
  assert.deepEqual(list(),['tado Bad (Cloud) Batteriestatus','Hue Links Batterie','Hue Rechts Batterie']);
  assert.deepEqual(list(false),['tado Bad (Cloud) Batteriestatus','Hue Links Batterie']);
  assert.equal(c.labelFor(c.row('sensor.left')),'Batterie');
  c.setPrefs(p=>{ p.ui.notice_battery = true; });
  const rows = c.getModel().rows;
  assert.match(c.noticeList(rows).find(n=>n.kind === 'battery').text,/tado Bad/);
  c.overview(rows,c.getModel().rooms);
  assert.match(c.snapshot.brief,/Hue Links/);
});

test('#164: use device names, then IDs if names still collide', () => {
  const {c,reg,list} = batteryList('fr');
  for (const id of ['sensor.left','sensor.right']) {
    reg[id].original_name = 'Niveau';
    c._hass.states[id].attributes.friendly_name = 'Niveau';
  }
  assert.deepEqual(list().slice(1),['Niveau · Hue Links','Niveau · Hue Rechts']);
  c._hass.devices.right.name = 'Hue Links';
  assert.deepEqual(list().slice(1),['Niveau · sensor.left','Niveau · sensor.right']);
  delete c._hass.devices.left;
  delete c._hass.devices.right;
  assert.deepEqual(list().slice(1),['Niveau · sensor.left','Niveau · sensor.right']);
});

test('#164: preserve distinctive names, aliases and room context', () => {
  const {c,reg,list} = batteryList('nl');
  reg['sensor.left'].original_name = reg['sensor.right'].original_name = 'Afstandsbediening';
  c._hass.devices.right.area_id = 'bath';
  reg['binary_sensor.tado'].name = 'Thermostaat';
  assert.deepEqual(list(),['Thermostaat','Afstandsbediening','Afstandsbediening']);
  c.setPrefs(p=>{ p.entities['sensor.left'] = {name:'Mijn <dimmer>'}; });
  assert.deepEqual(list(),['Thermostaat','Mijn &lt;dimmer&gt;','Afstandsbediening']);
});

test('#164: a single generic label can use a device even when HA omits the prefix', () => {
  const {c,list} = batteryList('en');
  const id = 'binary_sensor.tado';
  c._hass.states[id].attributes.friendly_name = 'Batteriestatus';
  c._hass.devices.bath.name_by_user = 'Bad <West>';
  assert.match(list()[0],/Bad &lt;West&gt;/);
  assert.equal(c.pickerNames([c.row(id)]).get(id),'Batteriestatus');
});

test('#164: manual security labels win and identically named devices use integration context', () => {
  const {c,reg,list,html} = batteryList();
  c.config.security_page = {batteries:[{entity:'binary_sensor.tado',name:'Heizkörper'},'sensor.left','sensor.right']};
  reg['sensor.right'].platform = 'mqtt';
  for (const id of ['sensor.left','sensor.right']) {
    c._hass.states[id].attributes.friendly_name = 'Batterie';
    delete reg[id].device_id;
    reg[id].area_id = 'bed';
  }
  assert.deepEqual(list(),['Heizkörper','Batterie · hue','Batterie · mqtt']);
  c.batAll = true;
  c.renderSecurity();
  const security = Object.values(html).filter(v=>v.includes('class="entity-name"')).join('');
  assert.match(security,/Heizkörper/);
  assert.match(security,/Batterie · hue/);
  assert.match(security,/Batterie · mqtt/);
});

test('#164: keep duplicate aliases and use the full HA name as a qualifier', () => {
  const {c,list} = batteryList('de');
  c.setPrefs(p=>{
    for (const id of ['sensor.left','sensor.right']) p.entities[id] = {name:'Dimmer'};
  });
  assert.deepEqual(list().slice(1),['Dimmer · Hue Links Batterie','Dimmer · Hue Rechts Batterie']);
});
