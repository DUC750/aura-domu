import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';

const st = (entity_id, state, attributes = {}, last_changed = new Date(Date.now() - 3600e3).toISOString()) => ({entity_id, state, attributes, last_changed});
const phone = () => {
  const states = {
    'person.anna': st('person.anna','home',{friendly_name:'Anna',device_trackers:['device_tracker.router_anna','device_tracker.pixel_8'],source:'device_tracker.pixel_8'}),
    'person.ben': st('person.ben','not_home',{friendly_name:'Ben',device_trackers:['device_tracker.bens_phone']}),
    'device_tracker.pixel_8': st('device_tracker.pixel_8','home',{battery_level:51}),
    'device_tracker.router_anna': st('device_tracker.router_anna','home'),
    'device_tracker.bens_phone': st('device_tracker.bens_phone','not_home',{battery_level:9}),
    'sensor.pixel_8_battery_level': st('sensor.pixel_8_battery_level','84',{device_class:'battery',unit_of_measurement:'%'}),
    'sensor.pixel_8_battery_state': st('sensor.pixel_8_battery_state','charging'),
    'sensor.pixel_8_geocoded_location': st('sensor.pixel_8_geocoded_location','Musterstraße 12, 10115 Berlin, Deutschland',{Thoroughfare:'Musterstraße','Sub Thoroughfare':'12',Locality:'Berlin',Country:'Deutschland'}),
    'sensor.bens_phone_geocoded_location': st('sensor.bens_phone_geocoded_location','Hauptstr. 5, 80331 München, Deutschland',{Country:'Deutschland'}),
    'sensor.anna_heart_rate': st('sensor.anna_heart_rate','62',{unit_of_measurement:'bpm',friendly_name:'Anna Herzfrequenz'}),
    'sensor.anna_steps': st('sensor.anna_steps','4312',{friendly_name:'Anna Schritte'}),
  };
  const entities = {
    'device_tracker.pixel_8':{entity_id:'device_tracker.pixel_8',device_id:'dev1',platform:'mobile_app'},
    'device_tracker.router_anna':{entity_id:'device_tracker.router_anna',platform:'fritz'},
    'sensor.pixel_8_battery_level':{entity_id:'sensor.pixel_8_battery_level',device_id:'dev1',platform:'mobile_app'},
    'sensor.pixel_8_battery_state':{entity_id:'sensor.pixel_8_battery_state',device_id:'dev1',platform:'mobile_app'},
    'sensor.pixel_8_geocoded_location':{entity_id:'sensor.pixel_8_geocoded_location',device_id:'dev1',platform:'mobile_app'},
  };
  return {language:'de', states, entities, devices:{}, areas:{}, config:{time_zone:'Europe/Berlin'}, user:{name:'Anna'}};
};

test('Personen: Auto-Erkennung von Akku, Ladezustand und Adresse aus der Companion-App', () => {
  const c = cardWith(phone());
  const list = c.personCards();
  assert.deepEqual([...list.map(p=>p.row.id)], ['person.anna','person.ben']);
  const [anna, ben] = list;
  assert.equal(anna.battery, 'sensor.pixel_8_battery_level');
  assert.equal(anna.battery_state, 'sensor.pixel_8_battery_state');
  assert.equal(anna.location, 'sensor.pixel_8_geocoded_location');
  assert.deepEqual(JSON.parse(JSON.stringify(c.personBattery(anna))), {pct:84,id:'sensor.pixel_8_battery_level'});
  assert.equal(c.personCharging(anna), true);
  assert.equal(c.personAddress(anna).street, 'Musterstraße 12');
  assert.equal(c.personAddress(anna).city, 'Berlin');
  // ohne Geräteregister: Sensor nach Namen, Akku aus dem Tracker-Attribut, Adresse aus dem Text
  assert.equal(ben.location, 'sensor.bens_phone_geocoded_location');
  assert.deepEqual(JSON.parse(JSON.stringify(c.personBattery(ben))), {pct:9,id:'device_tracker.bens_phone'});
  assert.deepEqual([c.personAddress(ben).street, c.personAddress(ben).city], ['Hauptstr. 5','80331 München']);
  assert.equal(c.tabAvailable('persons'), true);
});

test('Personen: YAML überschreibt, false blendet aus, Gesundheitswerte nur wenn konfiguriert', () => {
  const c = cardWith(phone(), {persons:[{entity:'person.anna', name:'Mama', battery:false, location:'sensor.bens_phone_geocoded_location',
    health:[{entity:'sensor.anna_heart_rate'},{entity:'sensor.anna_steps', name:'Schritte', unit:'Schritte', icon:'steps'},{entity:'sensor.missing'}]}]});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  const [p] = c.personCards();
  assert.equal(c.personCards().length, 1);
  assert.equal(p.name, 'Mama');
  assert.equal(p.battery, '');
  assert.equal(p.health.length, 2);
  c.renderPersons();
  const body = html['#persons-body'];
  assert.match(body, /Mama/);
  assert.match(body, /Zuhause<\/b><small>80331 München, Hauptstr\. 5/);
  assert.match(body, /62 bpm/);
  assert.match(body, /4\.312 Schritte/);
  assert.doesNotMatch(body, /Handy-Akku · 84/);
  // die Tracker-Batterie (51 %) bleibt aus, weil battery: false gesetzt ist
  assert.doesNotMatch(body, /Handy-Akku/);
  assert.match(html['#persons-scene-copy'], /page-scene-value">Zu Hause 1\/1<\/strong>.*Zuhause: Mama<\/span>/s);
});

test('Personen: ohne person.* oder mit persons: false kein Reiter; hidden_tabs blendet aus', () => {
  const none = cardWith({language:'de', states:{}, entities:{}, devices:{}, areas:{}});
  assert.equal(none.tabAvailable('persons'), false);
  assert.equal(cardWith(phone(), {persons:false}).tabVisible('persons'), false);
  assert.equal(cardWith(phone(), {hidden_tabs:['persons']}).tabVisible('persons'), false);
  assert.equal(cardWith(phone()).tabVisible('persons'), true);
});

test('Personen: Karte zeigt Akku mit Ladehinweis, Ort und Zeitpunkt', () => {
  const c = cardWith(phone(), {persons_address:true});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  const body = html['#persons-body'];
  assert.match(body, /Handy-Akku · 84 %/);
  assert.match(body, /Lädt/);
  assert.match(body, /data-level="low"/);
  assert.match(body, /Handy-Akku.*Zuhause<\/b><small>Berlin, Musterstraße 12/);
  assert.doesNotMatch(body, /seit/i);
  const c2 = cardWith(phone(), {persons_since:true, persons_address:true}); const h2 = {}; c2.setHTML = (id, v) => { h2[id] = v; }; c2.renderPersons();
  assert.match(h2['#persons-body'], /Abwesend seit [^<]*\d\d:\d\d<\/span>/);
  assert.match(body, /Abwesend/);
  assert.doesNotMatch(html['#persons-scene-copy'], /Akku/);
  assert.match(html['#persons-scene-copy'], /page-scene-value">Zu Hause 1\/2<\/strong>.*>Zuhause: Anna<\/span><span class="state-chip away">.*>Unterwegs: Ben<\/span>/s);
  assert.doesNotMatch(html['#persons-scene-copy'], /\d Person/);
});

test('Personen: ohne Geocoding-Sensor ein Hinweis mit dem Sensornamen, Klick öffnet die Person (Karte)', () => {
  const h = phone();
  delete h.states['sensor.bens_phone_geocoded_location'];
  const c = cardWith(h, {persons_address:true});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  assert.match(html['#persons-body'], /data-id="person\.ben" title="person\.ben">.*Kein Standort-Sensor<\/b><small>In der HA-App aktivieren: sensor\.bens_phone_geocoded_location/);
  assert.match(html['#persons-body'], /data-id="person\.anna" title="sensor\.pixel_8_geocoded_location"/);
});

test('Personen: persons_header summary/none', () => {
  const one = {persons:['person.ben']};
  const c = cardWith(phone(), {...one, persons_header:'summary'});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  assert.match(html['#persons-scene-copy'], /page-scene-value">Zu Hause 0\/1</);
  assert.doesNotMatch(html['#persons-scene-copy'], /state-chip/);
  assert.equal(cardWith(phone(), {...one, persons_header:'none'}).pageHeroSize('persons'), 'hidden');
  assert.equal(cardWith(phone(), one).pageHeroSize('persons'), 'large');
});

test('Personen: viele Namen im Kopf werden gekürzt', () => {
  const h = phone();
  for (const n of ['carl','dora','emil','fria']) h.states[`person.${n}`] = st(`person.${n}`,'not_home',{friendly_name:n[0].toUpperCase() + n.slice(1)});
  const c = cardWith(h);
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  assert.match(html['#persons-scene-copy'], /Zu Hause 1\/6.*>Zuhause: Anna<\/span>.*>Unterwegs: Ben, Carl \+3<\/span>/s);
});

test('Personen: in einer Zone steht der Zonenname, sonst PLZ und Ort', () => {
  const h = phone();
  h.states['person.anna'].state = 'Schule';
  h.states['zone.schule'] = st('zone.schule','0',{friendly_name:'Schule'});
  const c = cardWith(h, {persons_address:true});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  assert.match(html['#persons-body'], /Schule<\/b><small>Berlin, Musterstraße 12/);
  assert.match(html['#persons-body'], /80331 München<\/b><small>Hauptstr\. 5/);
});

test('Personen: niemand zu Hause – kein Zuhause-Chip, nur gedämpftes Unterwegs', () => {
  const c = cardWith(phone(), {persons:[{entity:'person.ben'}]});
  const html = {}; c.setHTML = (id, v) => { html[id] = v; };
  c.renderPersons();
  assert.doesNotMatch(html['#persons-scene-copy'], /Zuhause:/);
  assert.match(html['#persons-scene-copy'], /state-chip away.*Unterwegs: Ben/s);
});

test('People: the address is hidden by default and turned on in Settings or YAML', () => {
  const render = (cfg, ui) => {
    const c = cardWith(phone(), cfg);
    if (ui) c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui});
    const html = {}; c.setHTML = (id, v) => { html[id] = v; };
    c.renderPersons();
    return html['#persons-body'];
  };
  const off = render();
  assert.match(off, /Handy-Akku · 84 %/);
  assert.doesNotMatch(off, /Musterstraße|München|Standort/);
  assert.match(render(undefined, {persons_address:true}), /Musterstraße 12/);
  assert.doesNotMatch(render({persons_address:true}, {persons_address:false}), /Musterstraße/);
  // a person with its own location in YAML always shows it
  assert.match(render({persons:[{entity:'person.ben', location:'sensor.bens_phone_geocoded_location'}]}), /80331 München/);
});

const preference = 'person_device:person.anna';
const workTracker = 'device_tracker.work_phone';
const workLocation = 'sensor.work_geocoded_location';
const secondPixelTracker = 'device_tracker.pixel_app_2';

function linkedPhones() {
  const h = phone();
  h.states['person.anna'].attributes.device_trackers.push(workTracker,secondPixelTracker);
  Object.assign(h.states,{
    [workTracker]:st(workTracker,'not_home',{friendly_name:'Work tracker',battery_level:37}),
    [workLocation]:st(workLocation,'Work street, Work town'),
    'sensor.work_battery_state':st('sensor.work_battery_state','charging'),
    [secondPixelTracker]:st(secondPixelTracker,'home'),
  });
  Object.assign(h.entities,{
    [workTracker]:{entity_id:workTracker,device_id:'work',platform:'mobile_app'},
    [workLocation]:{entity_id:workLocation,device_id:'work'},
    'sensor.work_battery_state':{entity_id:'sensor.work_battery_state',device_id:'work'},
    [secondPixelTracker]:{entity_id:secondPixelTracker,device_id:'dev1',platform:'mobile_app'},
  });
  h.devices = {dev1:{name:'Pixel 8'},work:{name:'Phone',name_by_user:'Work <phone>'}};
  return h;
}

function preferredCard(h = linkedPhones(),config = {}) {
  const c = cardWith(h,config);
  c.queue = () => {};
  c.toast = () => {};
  return c;
}

const anna = c => c.personCards().find(p=>p.row.id === 'person.anna');
const options = c => c.pickOptions('person-device','person.anna');
const choose = (c,val) => {
  c.picking = {kind:'person-device',id:'person.anna'};
  c.choosePicked(val);
};
const renderPeople = c => {
  const html = {};
  c.setHTML = (key,value) => { html[key] = value; };
  c.renderPersons();
  return html;
};

test('preferred devices are deduplicated and restricted to a person’s eligible trackers', () => {
  const c = preferredCard();
  const p = anna(c), picker = options(c);
  assert.deepEqual([...picker.options.map(([id])=>id)],['','device:dev1','device:work']);
  assert.equal(p.tracker,'device_tracker.pixel_8','Companion app remains first');
  assert.equal(c.personBattery(p).pct,84);
  assert.equal(c.pickOptions('person-device','person.ben'),null);
  assert.match(picker.options[2][1],/Work <phone>.*37 %.*Standort verfügbar/);
  assert.doesNotMatch(picker.options[2][1],/Work street|Work town/);
  const html = renderPeople(c)['#persons-body'];
  assert.doesNotMatch(html,/data-pick="person-device"|Work street|Musterstraße/,'preferred device picker lives in Settings -> People, not on the person tile');
  const settingsHtml = {};
  c.setHTML = (key,value) => { settingsHtml[key] = value; };
  c.renderSettings([], []);
  const settingsOut = Object.values(settingsHtml).join('');
  assert.match(settingsOut,/Anna – .*data-pick="person-device" data-id="person\.anna"/);
  assert.doesNotMatch(settingsOut,/data-pick="person-device" data-id="person\.ben"/);
  const noTracker = preferredCard(phone(),{persons:[{entity:'person.ben'}]});
  noTracker.hass = {...noTracker._hass,states:{...noTracker._hass.states,'person.ben':st('person.ben','not_home')}};
  assert.equal(noTracker.personCards()[0].tracker,'');
  assert.equal(noTracker.pickOptions('person-device','person.ben'),null);
});

test('manual selection switches only display sources and Automatic still combines sensors in tracker order', () => {
  const h = linkedPhones();
  delete h.states['sensor.pixel_8_geocoded_location'];
  h.states['sensor.work_battery_state'].state = 'not_charging';
  const c = preferredCard(h,{persons_address:true});
  assert.equal(anna(c).location,workLocation,'Automatic combines data across trackers');
  assert.equal(c.personCharging(anna(c)),true);
  const original = renderPeople(c)['#persons-scene-copy'];

  choose(c,'device:dev1');
  assert.equal(options(c).value,'device:dev1');
  assert.equal(anna(c).location,'','Pixel has no location, so the work phone is not used');
  assert.equal(c.personBattery(anna(c)).pct,84);
  choose(c,'device:work');
  const p = anna(c);
  assert.equal(c.personBattery(p).pct,37);
  assert.equal(p.battery,'');
  assert.equal(c.personCharging(p),false);
  assert.equal(c.personAddress(p).street,'Work street');
  assert.equal(c.atHome(p.row),true);
  assert.equal(p.row.attrs.source,'device_tracker.pixel_8');
  assert.equal(renderPeople(c)['#persons-scene-copy'],original);
  assert.equal(c.personBattery(c.personCards()[1]).pct,9);
  c.hass = {...h,states:{...h.states,[workTracker]:st(workTracker,'not_home',{battery_level:41})}};
  assert.equal(c.personBattery(anna(c)).pct,41);
  choose(c,'');
  assert.equal(c.uiPrefs()[preference],undefined);
  assert.equal(c.personBattery(anna(c)).pct,84);
});

test('manual selection survives offline devices and registry delays, with Automatic available when a tracker is removed', () => {
  const h = linkedPhones(), c = preferredCard(h);
  choose(c,'device:work');
  const states = {...h.states};
  for (const id of [workTracker,workLocation,'sensor.work_battery_state']) states[id] = {...states[id],state:'unavailable'};
  c.hass = {...h,states};
  assert.equal(options(c).value,'device:work');
  assert.match(options(c).options[2][1],/Gerät nicht verfügbar/);
  assert.equal(c.personBattery(anna(c)),null);
  assert.equal(c.personAddress(anna(c)),null);
  assert.equal(c.personCharging(anna(c)),false);

  c.hass = {...h,entities:{}};
  assert.equal(options(c).value,'','a device ID cannot be resolved until the registry is loaded');
  assert.equal(c.uiPrefs()[preference],'device:work');
  c.hass = h;
  assert.equal(options(c).value,'device:work');
  assert.equal(c.personBattery(anna(c)).pct,37);

  const changed = {...h.states['person.anna'],attributes:{...h.states['person.anna'].attributes,device_trackers:['device_tracker.pixel_8']}};
  c.hass = {...h,states:{...h.states,'person.anna':changed}};
  assert.deepEqual([...options(c).options.map(([id])=>id)],['','device:dev1']);
  assert.equal(options(c).value,'');
  assert.equal(c.personBattery(anna(c)).pct,84);
  choose(c,'');
  assert.equal(options(c),null,'after clearing the old choice the single-device layout returns');
});

test('tracker IDs remain usable when registry data arrives, disabled sensors cannot qualify a device', () => {
  const h = linkedPhones();
  const routerBattery = 'sensor.router_anna_battery_level';
  h.states[routerBattery] = st(routerBattery,'98');
  h.entities[routerBattery] = {entity_id:routerBattery,disabled_by:'user'};
  const c = preferredCard({...h,entities:{[routerBattery]:h.entities[routerBattery]}});
  assert.deepEqual([...options(c).options.map(([id])=>id)],['','device_tracker.pixel_8',workTracker]);
  choose(c,workTracker);
  assert.equal(c.personBattery(anna(c)).pct,37);
  c.hass = h;
  assert.equal(options(c).value,'device:work');
  assert.equal(c.uiPrefs()[preference],workTracker);
});

test('location-only and battery-only devices remain selectable without borrowing data', () => {
  const h = linkedPhones(), bike = 'device_tracker.bike';
  h.states['person.anna'].attributes.device_trackers.push(bike);
  h.states[bike] = st(bike,'not_home',{friendly_name:'Bike',battery:null});
  h.states['sensor.bike_geocoded_location'] = st('sensor.bike_geocoded_location','Bike street, Town');
  delete h.states[workLocation];
  const c = preferredCard(h);
  choose(c,bike);
  assert.equal(anna(c).location,'sensor.bike_geocoded_location');
  assert.equal(c.personBattery(anna(c)),null);
  assert.equal(c.personCharging(anna(c)),false);
  choose(c,'device:work');
  assert.equal(c.personBattery(anna(c)).pct,37);
  assert.equal(c.personAddress(anna(c)),null);
});

test('YAML overrides take priority per field and the selector does not reveal addresses', () => {
  const item = {entity:'person.anna',battery:'sensor.pixel_8_battery_level',battery_state:false};
  const c = preferredCard(linkedPhones(),{persons:[item]});
  choose(c,'device:work');
  const p = anna(c);
  assert.equal(p.battery,item.battery);
  assert.equal(c.personBattery(p).pct,84);
  assert.equal(c.personCharging(p),false);
  assert.equal(p.location,workLocation);
  assert.doesNotMatch(renderPeople(c)['#persons-body'],/Work street|Musterstraße/);
  assert.equal(options(preferredCard(linkedPhones(),{persons:[{...item, location:false}]})),null);
  const override = preferredCard(linkedPhones(),{persons:[{...item,battery:false,battery_state:'sensor.pixel_8_battery_state',location:'sensor.pixel_8_geocoded_location'}]});
  assert.equal(options(override),null);
  assert.equal(anna(override).location,'sensor.pixel_8_geocoded_location');
  assert.equal(c.personAddressOn(p.item),false);
  assert.equal(preferredCard(linkedPhones(),{persons:false}).personCards().length,0);
});

test('account preferences round-trip independently, support restore and undo, and reject malformed entries', async () => {
  const h = linkedPhones(), c = preferredCard(h);
  let written;
  h.callWS = async msg => {
    if (msg.type === 'frontend/set_user_data') written = msg.value;
    return {};
  };
  choose(c,'device:work');
  c.setPrefs(p=>{
    p.ui['person_device:person.ben'] = 'device_tracker.bens_phone';
    p.ui['person_device:person.bad'] = ['device:work'];
    p.ui['person_device:person.large'] = 'device:' + 'x'.repeat(129);
    p.ui['person_device:sensor.other'] = 'device:work';
  });
  await c.savePrefs();
  assert.equal(written.ui[preference],'device:work');
  assert.equal(written.ui['person_device:person.ben'],'device_tracker.bens_phone');
  assert.deepEqual(Object.keys(written.ui).sort(),[preference,'person_device:person.ben']);
  const reloaded = preferredCard();
  assert.ok(reloaded.importPrefs(c.backupText()));
  assert.equal(options(reloaded).value,'device:work');
  assert.ok(reloaded.importPrefs('{"ui":{"persons_address":false}}'));
  assert.equal(options(reloaded).value,'');
  reloaded.undoImport();
  assert.equal(options(reloaded).value,'device:work');
  reloaded.wake = () => {};
  reloaded.resetScreen();
  assert.equal(options(reloaded).value,'device:work','screen reset does not delete account preferences');
  choose(reloaded,'');
  assert.equal(reloaded.uiPrefs()['person_device:person.ben'],'device_tracker.bens_phone');
  await reloaded.savePrefs();
});
