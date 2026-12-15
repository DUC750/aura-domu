import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const account = {v:1,entities:{'light.a':{hidden:true}}};
const screen = {
  theme:'dark', lang:'de', nav:'side', header:'compact', scale:'110', 'home-cols':'4', clock:'24',
  anim:'off', roommenu:'on', kiosk:'on', saver:'300', 'saver-style':'oled', 'hero-size:rooms':'small',
  tabs:{energy:true}, taborder:['media','rooms'], cards:{order:['lights'],on:{lights:false}},
  mediapins:['media_player.tv'], sechero:'hidden', camlive:'off', 'calendar-details-hidden':'true',
  secsections:{order:['locks'],off:{people:true}}, football:{team:'sensor.team',off:['soccer'],spoil:true,crest:'logo'},
  'energy-costs':{currency:'EUR',price:0.23,grid:'sensor.grid',home:null,cost:'',since:123},
};
function setup() {
  const {AuraDomu,storage,run} = loadCard();
  const c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({});
  c.idleDelay = () => 1;
  c.queue = c.toast = () => {};
  c.applyLang();
  return {c,storage,run};
}

test('screen backup survives a browser reset and stays separate from account data', () => {
  const {c,storage} = setup();
  c.setPrefs(()=>account);
  for (const [k,v] of Object.entries(screen)) storage.set('aura-domu:'+k,typeof v === 'string' ? v : JSON.stringify(v));
  for (const k of ['token','aura-domu:done-memo','aura-domu:track:url','aura-domu:token']) storage.set(k,'secret');
  const text = c.backupText();
  assert.deepEqual(JSON.parse(text).screen,screen);
  assert.ok(!text.includes('secret'));
  const {c:other} = setup();
  assert.equal(other.importPrefs(text),true);
  assert.deepEqual(JSON.parse(other.backupText()).screen,screen);
  assert.equal(other.lang,'de');
  assert.equal(other.themeMode,'dark');
  assert.equal(other.homeCols(),'4');
  assert.ok(other.ensureStore().user.entities['light.a'].hidden);
  assert.equal(other.store.user.screen,undefined);
  other.resetScreen();
  assert.equal(other.themeMode,'auto');
  assert.equal(other.pageHeroSize('rooms'),'large');
  assert.ok(other.store.user.entities['light.a'].hidden);
});

test('account only, legacy and partial backups preserve omitted screen settings and support undo', () => {
  const {c,storage} = setup();
  storage.set('aura-domu:theme','light');
  storage.set('aura-domu:nav','bottom');
  c.backupScreen = false;
  assert.equal(JSON.parse(c.backupText()).screen,undefined);
  assert.ok(c.importPrefs(JSON.stringify({...account,screen})));
  assert.equal(storage.get('aura-domu:theme'),'light');
  assert.equal(c.ensureStore().user.screen,undefined);
  c.backupScreen = true;
  assert.ok(c.importPrefs(JSON.stringify(account)));
  assert.ok(c.importPrefs(JSON.stringify({...account,screen:{theme:'dark',clock:'12',token:'bad',['__proto__']:{}}})));
  assert.deepEqual(JSON.parse(c.backupText()).screen,{theme:'dark',nav:'bottom',clock:'12'});
  assert.equal(storage.has('aura-domu:token'),false);
  c.undoImport();
  assert.deepEqual(JSON.parse(c.backupText()).screen,{theme:'light',nav:'bottom'});
});

test('invalid input cannot change either settings store', () => {
  const {c} = setup();
  const before = c.backupText();
  for (const bad of [null,[],{scale:110},{lang:'xx'},{saver:'10'},{tabs:{rooms:1}},{taborder:['rooms','rooms']},
    {cards:{on:{fake:true}}},{mediapins:['sensor.a']},{football:{team:[]}}, {'energy-costs':{price:-1}},{'hero-size:rooms':'bad'}]) {
    assert.equal(c.importPrefs(JSON.stringify({...account,screen:bad})),false);
    assert.equal(c.backupText(),before);
  }
  assert.equal(c.importPrefs('{"entities":'),false);
  assert.equal(c.backupText(),before);
});

test('storage failure rolls back prior writes before account replacement', () => {
  const {c,storage,run} = setup();
  storage.set('aura-domu:theme','light');
  const before = c.backupText();
  run("const save = localStorage.setItem; localStorage.setItem = (k,v) => { if (k === 'aura-domu:nav') throw Error('quota'); save(k,v); }");
  assert.equal(c.importPrefs(JSON.stringify({...account,screen})),false);
  assert.equal(c.backupText(),before);
});

test('partial screen data retains other tab choices and never reaches the HA write', async () => {
  const {c,storage} = setup();
  storage.set('aura-domu:tabs','{"rooms":true}');
  const writes = [];
  c._hass.callWS = async msg => {
    if (msg.type === 'frontend/set_user_data') writes.push(msg.value);
    return {};
  };
  assert.ok(c.importPrefs(JSON.stringify({...account,screen:{tabs:{energy:false}}})));
  assert.deepEqual(JSON.parse(storage.get('aura-domu:tabs')),{rooms:true,energy:false});
  await c.savePrefs();
  assert.equal(writes.length,1);
  assert.equal(writes[0].screen,undefined);
  assert.ok(writes[0].entities['light.a'].hidden);
});

const local = {
  cards:{order:['lights'],on:{lights:true,energy:false}},
  secsections:{order:['locks'],off:{locks:true,people:false}},
  'energy-costs':{price:1,devices:{'sensor.a':'sensor.x','sensor.b':'sensor.y'}},
  football:{spoil:true,crest:'logo'}, tabs:{rooms:true},
};
const subset = {
  cards:{on:{lights:false}}, secsections:{off:{locks:false}},
  'energy-costs':{devices:{'sensor.a':'sensor.z'}}, football:{spoil:false}, tabs:{energy:true},
};
function withScreen(values) {
  const {c,storage} = setup();
  for (const [k,v] of Object.entries(values)) storage.set('aura-domu:'+k,JSON.stringify(v));
  return c;
}

test('partial screen import merges known nested maps and undo restores them', () => {
  const c = withScreen(local);
  assert.ok(c.importPrefs(JSON.stringify({...account,screen:subset})));
  assert.deepEqual(JSON.parse(c.backupText()).screen,{
    cards:{order:['lights'],on:{lights:false,energy:false}},
    secsections:{order:['locks'],off:{locks:false,people:false}},
    'energy-costs':{price:1,devices:{'sensor.a':'sensor.z','sensor.b':'sensor.y'}},
    football:{spoil:false,crest:'logo'}, tabs:{rooms:true,energy:true},
  });
  c.undoImport();
  assert.deepEqual(JSON.parse(c.backupText()).screen,local);
});

test('navigation appearance is local, independent of position, validated and reversible', () => {
  const {c,storage} = setup();
  assert.equal(c.navIcons(),false);
  for (const mode of ['top','side','bottom']) {
    storage.set('aura-domu:nav',mode);
    for (const style of ['icons','standard']) {
      const button = {dataset:{act:'nav-style',mode:style},closest:()=>null};
      c.click({target:{closest:s=>s === 'button' ? button : null},preventDefault(){},stopPropagation(){}});
      assert.equal(c.navMode(),mode);
      assert.equal(c.navIcons(),style === 'icons');
      assert.equal(JSON.parse(c.backupText()).screen['nav-style'],style);
    }
  }
  assert.equal(c.importPrefs(JSON.stringify({...account,screen:{'nav-style':'bad'}})),false);
  const icons = JSON.stringify({...account,screen:{'nav-style':'icons'}});
  assert.ok(c.importPrefs(icons));
  assert.equal(c.navIcons(),true);
  assert.equal(c.navMode(),'bottom');
  c.undoImport();
  assert.equal(c.navIcons(),false);
  assert.ok(c.importPrefs(icons));
  c.resetScreen();
  assert.equal(storage.has('aura-domu:nav-style'),false);
  assert.equal(c.navIcons(),false);
});

test('a full export replaces sparse maps without retaining stale entries and supports undo', () => {
  const source = withScreen(subset), target = withScreen(local);
  assert.ok(target.importPrefs(source.backupText()));
  assert.equal(target.ensureStore().user.screenComplete,undefined);
  assert.deepEqual(JSON.parse(target.backupText()).screen,subset);
  target.undoImport();
  assert.deepEqual(JSON.parse(target.backupText()).screen,local);
});

test('Calendar list and month round-trip through screen backups and undo refreshes the open calendar', () => {
  const {c,storage} = setup();
  const target = setup();
  assert.equal(target.c.calView(),'list');
  storage.set('aura-domu:calendar-view','month');
  assert.equal(JSON.parse(c.backupText()).screen['calendar-view'],'month');
  assert.ok(target.c.importPrefs(c.backupText()));
  assert.equal(target.c.calView(),'month');
  target.c.undoImport();
  assert.equal(target.c.calView(),'list');

  storage.set('aura-domu:calendar-view','list');
  target.storage.set('aura-domu:calendar-view','month');
  target.c.calViewMode = undefined;
  assert.equal(target.c.calView(),'month');
  assert.ok(target.c.importPrefs(c.backupText()));
  assert.equal(target.c.calView(),'list');
  target.c.undoImport();
  assert.equal(target.c.calView(),'month');
});

test('Calendar mode stays local with old, partial and account-only backups', () => {
  const {c,storage} = setup();
  storage.set('aura-domu:calendar-view','month');
  assert.equal(c.calView(),'month');
  for (const input of [account,{...account,screen:{theme:'dark'}},{...account,screenComplete:true,screen:{}}]) {
    assert.ok(c.importPrefs(JSON.stringify(input)));
    assert.equal(c.calView(),'month');
  }
  assert.equal(c.importPrefs(JSON.stringify({...account,screen:{'calendar-view':'week'}})),false);
  assert.equal(c.calView(),'month');
  c.backupScreen = false;
  assert.equal(JSON.parse(c.backupText()).screen,undefined);
  assert.ok(c.importPrefs(JSON.stringify({...account,screen:{'calendar-view':'list'}})));
  assert.equal(c.calView(),'month');
});

test('screen saver agenda options round-trip as screen settings and reset to off', () => {
  const {c,storage} = setup();
  const target = setup();
  storage.set('aura-domu:saver-calendar','on');
  storage.set('aura-domu:saver-bins','on');
  assert.ok(target.c.importPrefs(c.backupText()));
  for (const key of ['calendar','bins']) assert.equal(target.c.saverInfoOn(key),true);
  target.c.resetScreen();
  for (const key of ['calendar','bins']) assert.equal(target.c.saverInfoOn(key),false);
});
