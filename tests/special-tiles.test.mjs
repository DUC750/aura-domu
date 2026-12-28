import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v=>JSON.parse(JSON.stringify(v));
const id = 't' + 'a'.repeat(32), key = 'tile:' + id;
const future = {type:'future',options:{name:'<img src=x>',values:[1,true,null,{nested:'ok'}]}};
const prefs = tiles=>({v:1,own:{own1:{icon:'tree',tiles}}});
function setup(tiles = {}) {
  const {AuraDomu,run} = loadCard({specialTileCreation:true}), c = new AuraDomu();
  c.config = {};
  c._hass = makeHass({entities:[{id:'sensor.temp',state:'21'}]});
  c.applyLang();
  c.queue = c.toast = c.renderPageScene = ()=>{};
  c.$ = ()=>null;
  c.setHTML = (sel,html)=>{ if (sel === '#own1-body') c.body = html; };
  c.gotPrefs('user',prefs(tiles));
  c.ui.page = c.tabEdit = 'own1';
  return {c,run};
}

test('unknown types survive entity and group edits, export, restore and undo without rendering',()=>{
  const {c} = setup({special:{[id]:future},order:['sep:s1',key],sep:[{id:'s1',name:'Group'}]});
  c.editTabTile('own1','add','sensor.temp');
  c.ownSepEdit('own1','rename','sep:s1','New');
  c.renderOwnTab('own1');
  assert.doesNotMatch(c.body,/img src=x|future|tile:t|data-act="special-/);
  const text = c.backupText(), b = setup().c;
  assert.equal(b.importPrefs(text),true);
  assert.deepEqual(plain(b.tabCustom('own1').special[id]),future);
  assert.deepEqual(plain(b.ownLayout('own1')[1].keys),[key]);
  const older = JSON.stringify(prefs({add:['sensor.temp']}));
  assert.equal(b.importPrefs(older),false);
  assert.equal(b.importPrefs(older),true);
  assert.equal(b.tabCustom('own1').special,undefined);
  b.undoImport();
  assert.deepEqual(plain(b.tabCustom('own1').special[id]),future);
});

test('only own tabs accept bounded special instances and keep valid references',()=>{
  const {run} = setup();
  const clean = run('cleanTabTileEntry');
  const input = {special:{[id]:future,bad:future},order:['ent:sensor.temp','tile:bad',key],hide:['tile:bad',key],show:['tile:bad']};
  assert.equal(clean(input).special,undefined);
  assert.deepEqual(plain(clean(input,false,true)),{special:{[id]:future},order:['ent:sensor.temp',key],hide:[key]});
  const validate = run('cleanSpecialTile');
  for (const x of [null,{},[],{type:'<script>',options:{}},{type:'constructor',options:null},
    ...[[],{a:Infinity},{x:'x'.repeat(4090)},JSON.parse('{"a":{"__proto__":{}}}'),{constructor:1},{fn:()=>1}].map(options=>({type:'future',options}))]) assert.equal(validate(x),null);
  const add = Array.from({length:30},(_,i)=>'sensor.t'+i);
  assert.deepEqual(plain(clean({add,special:{[id]:future}},false,true)),{add});
  const {c} = setup({add:add.slice(1),special:{[id]:future}});
  c.editTabTile('own1','add',add[0]);
  assert.deepEqual(plain(c.tabCustom('own1').add),add.slice(1));
  assert.deepEqual(plain(c.tabCustom('own1').special[id]),future);
});

test('secure ID allocation retries a collision and fails closed without randomness',()=>{
  const {run} = setup();
  const allocate = run('newSpecialId');
  assert.equal(allocate({}),null);
  run('globalThis.crypto = {n:170,getRandomValues(a){return a.fill(this.n++)}}');
  assert.equal(allocate({[id]:future}),'t'+'ab'.repeat(16));
  run('crypto.getRandomValues = a=>a.fill(170)');
  assert.equal(allocate({[id]:future}),null);
});

// Inject the type in this VM only. Production has no test types or registration API.
const sample = (name = 'Station',entity = 'sensor.temp')=>({type:'sample',options:{name,entity}});
function fixture(tiles = {}) {
  const x = setup();
  x.run(`specialTileType = type => type !== 'sample' ? null : {
  clean(o) {
    return Object.keys(o).every(k=>k === 'name' || k === 'entity') &&
      typeof o.name === 'string' && o.name.length <= 120 && typeof o.entity === 'string' && ENTITY_REF.test(o.entity) ? o : null;
  },
  label:o=>o.name,
  render(o,ctx) {
    const row = this.row(o.entity);
    const text = available(row) ? row.state : '—';
    return {wide:true,html:'<article class="tile wide-tile">' + escapeHTML(o.name) + ' ' + escapeHTML(text) + (ctx.editing ? '' : '<button>Open</button>') + '</article>'};
  }
};
  globalThis.crypto = {n:0,getRandomValues(a){return a.fill(++this.n)}};`);
  x.c.gotPrefs('user',prefs(tiles));
  return x.c;
}

test('type validation, immutable identity, stale drafts and inactive tabs',()=>{
  const c = fixture();
  let writes = 0;
  const save = c.setPrefs.bind(c);
  c.setPrefs = f=>{ writes++; save(f); };
  const edit = (op,id,instance,expected)=>c.editSpecialTile('own1',op,id,{instance,expected});
  for (const bad of [future,sample('x'.repeat(121)),sample('bad','not an entity'),{type:'sample',options:{...sample().options,service:'test'}}])
    assert.equal(edit('add',null,bad).ok,false);
  assert.equal(writes,0);
  const a = edit('add',null,sample()), b = edit('add',null,sample());
  assert.match(a.id,/^t[0-9a-f]{32}$/);
  assert.notEqual(a.id,b.id);
  const order = plain(c.tabCustom('own1').order);
  assert.equal(edit('update',a.id,future,sample()).ok,false);
  assert.equal(edit('update',a.id,sample('changed'),sample()).id,a.id);
  assert.equal(edit('update',a.id,sample('lost'),sample()).reason,'conflict');
  assert.deepEqual(plain(c.tabCustom('own1').order),order);
  c.tabEdit = null;
  assert.equal(edit('hide',a.id).ok,false);
  c.tabEdit = 'own1'; c.ui.page = 'home';
  assert.equal(edit('remove',a.id).ok,false);
  assert.equal(writes,3);
});

test('group placement, visibility, escaping, removal and reset preserve entity and unknown data',()=>{
  const opaque = 't'+'f'.repeat(32);
  const c = fixture({add:['sensor.temp'],sep:[{id:'s1',name:'Group'}],special:{[opaque]:future},order:['sep:s1','tile:'+opaque,'ent:sensor.temp']});
  const a = c.editSpecialTile('own1','add',null,{instance:sample('<img>','sensor.missing')});
  const k = 'tile:'+a.id;
  assert.equal(c.editSpecialTile('own1','add',null,{instance:sample(),group:'s2'}).ok,false);
  const b = c.editSpecialTile('own1','add',null,{instance:sample(),group:'s1'});
  assert.deepEqual(plain(c.ownLayout('own1').map(g=>g.keys)),[[k],['tile:'+opaque,'ent:sensor.temp','tile:'+b.id]]);
  c.renderOwnTab('own1');
  assert.match(c.body,/&lt;img&gt; —/);
  assert.match(c.body,/tile-edit-item wide/);
  assert.doesNotMatch(c.body,/<img>|<button>Open|future/);
  c.ownSepEdit('own1','next',k);
  assert.equal(c.ownLayout('own1')[1].keys[0],k);
  c.editTabTile('own1','down',k);
  assert.equal(c.ownLayout('own1')[1].keys[2],k);
  const order = plain(c.tabCustom('own1').order);
  c.editTabTile('own1','hide',k);
  c.renderOwnTab('own1');
  assert.match(c.body,/data-act="tab-tile-show"[^>]+&lt;img&gt;|data-act="tab-tile-show"[^>]+>\+ &lt;img&gt;/);
  assert.doesNotMatch(c.body,/&lt;img&gt; —/);
  c.editTabTile('own1','show',k);
  assert.deepEqual(plain(c.tabCustom('own1').order),order);
  assert.ok(c.ownSepEdit('own1','move-to',k,''));
  assert.ok(c.ownSepEdit('own1','remove','sep:s1'));
  assert.equal(c.editSpecialTile('own1','remove',opaque).ok,false);
  assert.equal(c.editSpecialTile('own1','remove',a.id).reason,'confirm');
  assert.equal(c.editSpecialTile('own1','remove',a.id).ok,true);
  assert.doesNotMatch(c.backupText(),new RegExp(a.id));
  assert.deepEqual(plain(c.tabCustom('own1').special[opaque]),future);
  assert.deepEqual(plain(c.tabCustom('own1').add),['sensor.temp']);
  assert.match(c.tabEditTools('own1'), /data-act="tab-reset" data-val="own1">[^]*?Wyczyść zakładkę<\/button>/);
  c.editTabTile('own1','reset');
  assert.ok(c.tabCustom('own1').special);
  c.editTabTile('own1','reset');
  assert.equal(c.ownTabs().own1.tiles,undefined);
});

test('specialised tile reset and Home layout reset stay scoped to their tabs', t=>{
  const c = fixture({special:{[id]:sample()}});
  c._hass.locale.language = 'en';
  c.applyLang();
  t.after(()=>clearTimeout(c.prefsTimer));
  c.setPrefs(q=>{
    q.ui.tab_tiles = {home:{show:['lights']}};
    q.ui.sections_security = ['windows','locks'];
  });
  assert.match(c.tabEditTools('home'), /data-act="tab-reset" data-val="home">[^]*?Reset tile layout<\/button>/);

  c.editTabTile('home','reset');
  assert.equal(c.uiPrefs().tab_tiles,undefined);
  assert.deepEqual(plain(c.tabCustom('own1').special[id]),sample());
  c.editTabTile('own1','reset');
  assert.deepEqual(plain(c.tabCustom('own1').special[id]),sample());
  c.editTabTile('own1','reset');
  assert.equal(c.ownTabs().own1.tiles,undefined);
  assert.deepEqual(plain(c.uiPrefs().sections_security),['windows','locks']);
});

test('typed layout appends a separately sortable group and counts only visible instances',()=>{
  const c = fixture({special:{[id]:sample()}});
  let hero;
  c.setPrefs(q=>{ q.own.own1.hero = 'rooms'; });
  c.renderPageScene = (tab,title,text)=>{ hero = text; };
  const b = c.editSpecialTile('own1','add',null,{instance:sample('Second')});
  c.editTabTile('own1','up','tile:'+b.id,[]);
  c.renderOwnTab('own1');
  assert.match(hero,/2$/);
  assert.ok(c.body.indexOf('Second') < c.body.indexOf('Station'));
  c.editSpecialTile('own1','hide',b.id);
  c.editSpecialTile('own1','hide',id);
  c.tabEdit = null;
  c.renderOwnTab('own1');
  assert.match(c.body,/own-empty/);
  assert.match(hero,/0$/);
  c.tabEdit = 'own1';
  c.renderOwnTab('own1');
  assert.equal((c.body.match(/tab-tile-show/g)||[]).length,2);
  c.editSpecialTile('own1','restore',id);
  c._hass.states['sensor.temp'].state = 'unavailable';
  c.invalidate();
  c.tabEdit = null;
  c.renderOwnTab('own1');
  assert.match(c.body,/Station —/);
  assert.doesNotMatch(c.body,/Second/);
});

test('malformed backup requires confirmation before replacing any preferences',()=>{
  const c = fixture({add:['sensor.temp']});
  const text = JSON.stringify(prefs({special:{[id]:future,invalid:sample()},order:[key,'tile:invalid']}));
  assert.equal(c.importPrefs(text),false);
  assert.deepEqual(plain(c.tabCustom('own1').add),['sensor.temp']);
  assert.equal(c.importPrefs(text),true);
  assert.deepEqual(plain(c.tabCustom('own1').special),{[id]:future});
  assert.equal(c.importPrefs(' '.repeat(512001)),false);
  assert.deepEqual(plain(c.tabCustom('own1').order),[key]);
});

test('HA user data round trip, independent tabs and a remote update before save',async()=>{
  const a = fixture(), b = fixture();
  let remote = {...prefs({}),own:{own1:{icon:'tree'},own2:{icon:'spark',tiles:{special:{[id]:future}}}}};
  for (const c of [a,b]) c._hass.callWS = async msg=>{
    if (msg.type === 'frontend/get_user_data') return {value:plain(remote)};
    assert.equal(msg.type,'frontend/set_user_data');
    remote = plain(msg.value);
  };
  const created = a.editSpecialTile('own1','add',null,{instance:sample()});
  await a.savePrefs();
  b.gotPrefs('user',remote);
  assert.deepEqual(plain(b.tabCustom('own2').special[id]),future);
  const draft = plain(b.tabCustom('own1').special[created.id]);
  a.editSpecialTile('own1','update',created.id,{expected:draft,instance:sample('remote')});
  await a.savePrefs();
  b.gotPrefs('user',remote);
  assert.equal(b.editSpecialTile('own1','update',created.id,{expected:draft,instance:sample('local')}).reason,'conflict');
  assert.equal(b.tabCustom('own1').special[created.id].options.name,'remote');
  remote.own.own1.tiles = {};
  b.gotPrefs('user',remote);
  assert.equal(b.editSpecialTile('own1','update',created.id,{expected:draft,instance:sample('late')}).ok,false);
});

test('30 instances and 20 headers fit without displacing an entity or a hidden tile',()=>{
  const c = fixture({add:['sensor.temp']});
  for (let i=0;i<20;i++) assert.equal(c.ownSepEdit('own1','add','','Group '+i),true);
  assert.equal(c.ownSepEdit('own1','add','','Extra'),false);
  for (let i=0;i<29;i++) {
    const {ok,id} = c.editSpecialTile('own1','add',null,{instance:sample('Item '+i),group:'s20'});
    assert.ok(ok);
    if (!i) assert.ok(c.editSpecialTile('own1','hide',id).ok);
  }
  assert.equal(c.editSpecialTile('own1','add',null,{instance:sample()}).reason,'limit');
  const tc = c.tabCustom('own1');
  assert.equal(tc.order.length,50);
  assert.equal(tc.hide.length,1);
  assert.equal(tc.add[0],'sensor.temp');
  assert.equal(c.ownLayout('own1').at(-1).keys.length,29);
});

test('five full tabs round trip and an oversized addition leaves the account intact',()=>{
  const c = fixture(), own = {};
  for (let i=1;i<=5;i++) {
    const special = {};
    for (let j=0;j<30;j++) special['t'+j.toString(16).padStart(32,'0')] = sample('N'.repeat(120));
    own['own'+i] = {tiles:{special}};
  }
  c.gotPrefs('user',{own});
  const text = c.backupText();
  const b = fixture();
  assert.ok(b.importPrefs(text));
  assert.deepEqual(plain(b.ownTabs()),plain(c.ownTabs()));
  c.gotPrefs('user',{...prefs({}),external:'x'.repeat(511900)});
  const before = c.backupText();
  assert.equal(c.editSpecialTile('own1','add',null,{instance:sample('N'.repeat(120))}).reason,'size');
  assert.equal(c.backupText(),before);
});

test('invalid known types are isolated and hidden groups never invoke a renderer',()=>{
  const other = 't'+'b'.repeat(32);
  const c = fixture({special:{[id]:sample(),[other]:sample('invalid','bad')},sep:[{id:'s1',name:'Hidden'}],
    order:['sep:s1',key,'tile:'+other],hide:['sep:s1'],show:[key]});
  assert.deepEqual(Object.keys(c.tabCustom('own1').special),[id]);
  c.renderSpecialTile = ()=>assert.fail('hidden group rendered');
  c.renderOwnTab('own1');
  c.editSpecialTile('own1','remove',id);
  c.editSpecialTile('own1','remove',id);
  assert.deepEqual(plain(c.tabCustom('own1').show),[]);
  assert.deepEqual(plain(c.tabCustom('own1').order),['sep:s1']);
});

test('auto hero preserves switch state and counts visible specialised tiles separately',()=>{
  const c = fixture({add:['switch.pump'],special:{[id]:sample()}});
  c._hass = makeHass({entities:[{id:'switch.pump',state:'on'}]});
  c.setPrefs(q=>{ q.own.own1.hero = 'rooms'; });
  const scenes = [];
  c.renderPageScene = (...args)=>scenes.push(args);
  c.renderOwnTab('own1');
  c.editSpecialTile('own1','hide',id);
  c.renderOwnTab('own1');
  assert.equal(scenes[0][2],scenes[1][2]);
  assert.match(scenes[0][3],/2$/);
  assert.equal(scenes[1][3],'');
  assert.equal(scenes[0][5],true);
});

test('UTF-8 file backups fall back to compact JSON when indentation exceeds the byte limit',()=>{
  const c = fixture(), own = {};
  for (let i=1;i<=5;i++) {
    const special = {};
    for (let j=0;j<30;j++) special['t'+j.toString(16).padStart(32,'0')] = {type:'future',options:{name:'家'.repeat(1100)}};
    own['own'+i] = {tiles:{special}};
  }
  c.gotPrefs('user',{own});
  const text = c.backupText();
  assert.ok(Buffer.byteLength(JSON.stringify(JSON.parse(text),null,2)) > 512e3);
  assert.ok(Buffer.byteLength(text) <= 512e3);
  const b = fixture();
  assert.ok(b.importPrefs(text));
  assert.deepEqual(plain(b.ownTabs()),plain(c.ownTabs()));
});

test('an edit that would exceed the UTF-8 backup limit cannot overwrite the account',()=>{
  const c = fixture();
  c.gotPrefs('user',{...prefs({}),external:'家'.repeat(170600)});
  const before = c.backupText();
  assert.ok(Buffer.byteLength(before) <= 512e3);
  assert.equal(c.editSpecialTile('own1','add',null,{instance:sample('家'.repeat(120))}).reason,'size');
  assert.equal(c.backupText(),before);
});

test('media tile uses the shared card, editing state and backup',()=>{
  const {c,run} = setup();
  const entity = 'media_player.lounge_tv';
  const id = 't' + 'c'.repeat(32);
  const instance = {type:'media',options:{entity}};
  const hidden = 'media_player.mobile';
  c._hass = makeHass({entities:[
    {id:entity,name:'Lounge TV',state:'playing',attrs:{device_class:'tv',media_title:'News'}},
    {id:hidden,name:'Alexa Mobile',state:'idle',attrs:{device_class:'speaker'}}
  ]});
  c.invalidate();
  c.gotPrefs('user',prefs({special:{[id]:instance},order:['tile:'+id]}));
  c.renderOwnTab('own1');
  assert.match(c.body,/News/);
  assert.doesNotMatch(c.body,/data-act="media-open"/);
  assert.equal(c.specialTileItem('own1',id,instance).label,'Lounge TV');
  assert.equal(c.specialTileItem('own1',id,{type:'media',options:{entity:'media_player.missing'}}).label,'media_player.missing');
  c.editTabTile('own1','hide','tile:'+id);
  c.renderOwnTab('own1');
  assert.match(c.body, /data-act="tab-tile-show"[^>]+>\+ Lounge TV<\/button>/);
  c.editTabTile('own1','show','tile:'+id);
  c.tabEdit = null;
  c.renderOwnTab('own1');
  assert.match(c.body,/data-act="media-open"/);
  assert.equal(c.playerRow(entity).id,entity);
  const picker = run('specialTileType')('media').editor.picker('entity',{},c);
  assert.equal(picker.accept(c.row(entity)),true);
  assert.equal(picker.accept(c.row(hidden)),false);
  const backup = c.backupText();
  const restored = setup().c;
  assert.equal(restored.importPrefs(backup),true);
  assert.deepEqual(plain(restored.tabCustom('own1').special[id]),instance);
  assert.equal(run('cleanSpecialTile')({type:'media',options:{entity:'sensor.bad'}}),null);
});

test('media, parcel and departure tiles can share one tab and one backup',()=>{
  const {c,run} = setup();
  const ids = ['a','b','c'].map(suffix=>'t'+suffix.repeat(32));
  const instances = {
    [ids[0]]:{type:'media',options:{entity:'media_player.lounge'}},
    [ids[1]]:{type:'parcels',options:{entities:['sensor.parcels']}},
    [ids[2]]:{type:'departures',options:{departure:['sensor.departure']}}
  };
  c._hass = makeHass({entities:[
    {id:'media_player.lounge',state:'playing',attrs:{media_title:'Evening news'}},
    {id:'sensor.parcels',state:'0',attrs:{parcels:[]}},
    {id:'sensor.departure',state:'20:13'}
  ]});
  c.invalidate();
  c.gotPrefs('user',prefs({special:instances,order:ids.map(id=>'tile:'+id)}));
  const types = [...run('specialTileTypes')().map(def=>def.type)];
  assert.deepEqual(types.sort(),['departures','events','history','link','media','parcels','tasks']);
  c.renderOwnTab('own1');
  for (const selector of ['media-card','parcel-tile','transport-card']) {
    assert.match(c.body,new RegExp(selector));
  }
  const restored = setup().c;
  assert.equal(restored.importPrefs(c.backupText()),true);
  assert.deepEqual(Object.keys(restored.tabCustom('own1').special).sort(),ids);
});
