import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

const plain = value => JSON.parse(JSON.stringify(value));
const all = 512 | 131072 | 2097152 | 4194304;
const first = 'media_player.first';
const second = 'media_player.second';
const third = 'media_player.third';
const item = (title, overrides = {}) => ({title,media_content_id:'media-source://media_source/local/song.mp3',
  media_content_type:'music',can_play:true,...overrides});
const response = (entity,data) => ({response:{[entity]:data}});
const deferred = () => {
  let resolve;
  const promise = new Promise(done=>{ resolve = done; });
  return {resolve,promise};
};
function setup() {
  const {AuraDomu,run} = loadCard(), c = new AuraDomu(), sends = [], actions = [];
  const rows = new Map([
    [first,{id:first,state:'idle',attrs:{supported_features:all}}],
    [second,{id:second,state:'idle',attrs:{supported_features:all,device_class:'speaker'}}],
    [third,{id:third,state:'idle',attrs:{supported_features:all,device_class:'speaker'}}],
  ]);
  const readonly = new Set();
  c.playerRow = id=>rows.get(id);
  c.readOnly = id=>readonly.has(id);
  c.layoutPrefs = ()=>({});
  c.toast = ()=>{};
  c.renderPlayer = ()=>{};
  c.renderPlayerLibrary = ()=>{};
  c.closePlayer = ()=>{ c.player = null; };
  c.call = async (...args)=>{ actions.push(plain(args)); return true; };
  const handles = new Map();
  const hass = {
    user:{id:'initial'},connection:{},connected:true,states:{},entities:{},
    services:{media_player:{browse_media:{},search_media:{},play_media:{}}},
    callWS: msg=>{
      sends.push(plain(msg));
      const key = msg.service ?? msg.type;
      assert.ok(handles.has(key),key);
      return handles.get(key)(msg);
    },
  };
  c._hass = hass;
  const mkPlayer = id => ({id,dlg:{scrollTop:0,querySelector:()=>null},libraryView:{querySelector:()=>null}});
  c.player = mkPlayer(first);
  return {c,rows,readonly,sends,actions,handles,hass,run,mkPlayer};
}

test('library capabilities follow each player and read-only access independently', () => {
  const {c,rows,readonly,hass} = setup();
  const row = rows.get(first);
  assert.equal(c.playerLibraryFeatures(row).browse,true);
  assert.equal(c.playerLibraryFeatures(row).search,true);
  assert.equal(c.playerLibraryFeatures(row).queue,false);
  readonly.add(first);
  assert.equal(c.playerLibraryFeatures(row).play,false);
  assert.equal(c.playerLibraryFeatures(row).enqueue,false);
  rows.get(second).attrs.supported_features = 131072;
  assert.equal(c.playerLibraryFeatures(rows.get(second)).search,false);
  rows.get(third).attrs.supported_features = 512;
  assert.equal(c.playerLibraryFeatures(rows.get(third)).browse,false);
  row.state = 'unavailable';
  assert.deepEqual(plain(c.playerLibraryFeatures(row)),{});
  row.state = 'idle';
  hass.connected = false;
  assert.deepEqual(plain(c.playerLibraryFeatures(row)),{});
});

test('browse HA categories, navigate back, and dispatch supported actions to the active player', async () => {
  const {c,handles,sends,actions,readonly} = setup();
  handles.set('browse_media',msg=>response(first,{title:'Media sources',children:msg.service_data.media_content_id
    ? [item('Station')]
    : [item('Internet radio',{media_content_id:'media-source://radio_browser',can_expand:true,can_play:false})]}));
  await c.playerLibraryCommand('open');
  assert.equal(c.player.library.items[0].title,'Internet radio');
  c.player.dlg.scrollTop = 42;
  await c.playerLibraryCommand('expand','0');
  assert.equal(c.player.library.items[0].title,'Station');
  assert.deepEqual(sends[1].service_data,{media_content_id:'media-source://radio_browser',media_content_type:'music'});
  for (const cmd of ['play','next','add']) await c.playerLibraryCommand(cmd,'0');
  assert.deepEqual(actions.map(action=>action.slice(1,4)),['play','next','add'].map(cmd=>['media_player','play_media',{
    entity_id:first,media_content_id:'media-source://media_source/local/song.mp3',media_content_type:'music',...(cmd === 'play' ? {} : {enqueue:cmd}),
  }]));
  await c.playerLibraryCommand('back');
  assert.equal(c.player.library.items[0].title,'Internet radio');
  assert.equal(c.player.dlg.scrollTop,42);
  readonly.add(first);
  await c.playerLibraryCommand('play','0');
  assert.equal(c.player,null);
  assert.equal(actions.length,3);
});

test('search reads the HA result list, ignores duplicate pending searches and drops an out-of-order response', async () => {
  const {c,rows,handles,sends} = setup();
  const slow = deferred();
  handles.set('search_media',msg=>msg.service_data.search_query === 'slow' ? slow.promise : response(first,{result:[item('New result')]}));
  rows.get(first).attrs.supported_features = all & ~131072;
  await c.playerLibraryCommand('open');
  assert.equal(sends.length,0);
  c.player.library.query = ' slow ';
  const pending = c.playerLibraryCommand('search');
  await c.playerLibraryCommand('search');
  assert.equal(sends.length,1);
  c.player.library.query = 'new';
  await c.playerLibraryCommand('search');
  assert.equal(c.player.library.items[0].title,'New result');
  slow.resolve(response(first,{result:[item('Old result')]}));
  await pending;
  assert.equal(c.player.library.items[0].title,'New result');
  handles.set('search_media',()=>response(first,{result:[]}));
  await c.playerLibraryCommand('search');
  assert.equal(c.player.library.loaded,true);
  assert.equal(c.player.library.items.length,0);
  handles.set('search_media',()=>response(first,{result:{incorrect:'shape'}}));
  await c.playerLibraryCommand('search');
  assert.equal(c.player.library.error,true);
});

test('legacy HA media commands still use the standard media-player WebSocket path', async () => {
  const {c,hass,handles,sends} = setup();
  delete hass.services.media_player.browse_media;
  delete hass.services.media_player.search_media;
  handles.set('media_player/browse_media',()=>({title:'Empty folder',can_expand:true,children:null}));
  handles.set('media_player/search_media',()=>({result:[item('Result')]}));
  await c.playerLibraryCommand('open');
  assert.equal(c.player.library.loaded,true);
  c.player.library.query = 'Music';
  await c.playerLibraryCommand('search');
  assert.deepEqual(sends,[{type:'media_player/browse_media',entity_id:first},
    {type:'media_player/search_media',entity_id:first,search_query:'Music'}]);
});

test('pending results cannot cross player, user, connection or unsupported feature changes', async () => {
  for (const change of ['switch','user','connection','disconnect','feature']) {
    const {c,hass,rows,handles} = setup();
    const slow = deferred();
    handles.set('browse_media',msg=>msg.target.entity_id === first ? slow.promise : response(second,{children:[item('Second player')]}));
    const pending = c.playerLibraryCommand('open');
    const original = c.player.library;
    if (change === 'switch') {
      c.player.id = second;
      await c.playerLibraryCommand('switch');
    }
    if (change === 'user') hass.user = {id:'other'};
    if (change === 'connection') hass.connection = {};
    if (change === 'disconnect') hass.connected = false;
    if (change === 'feature') rows.get(first).attrs.supported_features &= ~131072;
    slow.resolve(response(first,{children:[item('Private result')]}));
    await pending;
    assert.equal(original.items.length,0,change);
    if (change === 'switch') assert.equal(c.player.library.items[0].title,'Second player');
  }
});

test('MA favorites use the selected entry and official queue navigation uses queue item IDs', async () => {
  const {c,hass,handles,sends,actions,rows} = setup();
  hass.services.music_assistant = {get_library:{fields:{media_type:{selector:{select:{options:['track','radio','album']}}}}},
    get_queue:{fields:{limit:{}}},play_queue_item:{}};
  hass.entities[second] = {platform:'music_assistant',config_entry_id:'ma-instance-a',device_id:'device-a'};
  hass.entities[third] = {platform:'music_assistant',config_entry_id:'ma-instance-b',device_id:'device-b'};
  handles.set('browse_media',()=>response(second,{children:[]}));
  handles.set('get_library',()=>({response:{items:[{name:'Radio',uri:'library://radio/1'}]}}));
  const playing = {queue_item_id:'a',name:'Current recording'};
  const upcoming = {queue_item_id:'b',name:'Next recording'};
  handles.set('get_queue',msg=>response(msg.target.entity_id,{queue_id:'q',queue_items:[playing,upcoming],current_item:playing}));
  c.player.id = second;
  await c.playerLibraryCommand('open');
  await c.playerLibraryCommand('favourites','radio');
  assert.deepEqual(sends.at(-1),{type:'call_service',domain:'music_assistant',service:'get_library',
    service_data:{config_entry_id:'ma-instance-a',media_type:'radio',favorite:true,limit:50,offset:0},return_response:true});
  await c.playerLibraryCommand('add','0');
  assert.equal(actions.at(-1)[3].entity_id,second);
  c.player.id = third;
  await c.playerLibraryCommand('switch');
  await c.playerLibraryCommand('favourites','track');
  assert.equal(sends.at(-1).service_data.config_entry_id,'ma-instance-b');
  await c.playerLibraryCommand('queue');
  assert.equal(c.player.library.items[0].current,true);
  assert.equal(sends.at(-1).target.entity_id,third);
  await c.playerLibraryCommand('jump','1');
  assert.deepEqual(actions.at(-1).slice(1,4),['music_assistant','play_queue_item',{entity_id:third,queue_item_id:'b'}]);
  delete hass.entities[third].config_entry_id;
  assert.equal(c.playerLibraryFeatures(rows.get(third)).favourites,'');
  delete hass.services.music_assistant.play_queue_item;
  assert.equal(c.playerLibraryFeatures(rows.get(third)).jump,false);
});

test('MA favorite button must match the selected device and respect read-only and permissions', async () => {
  const {c,hass,rows,actions,readonly,handles} = setup();
  hass.entities[second] = {platform:'music_assistant',config_entry_id:'entry',device_id:'device'};
  hass.entities['button.favorite'] = {platform:'music_assistant',device_id:'device',translation_key:'favorite_now_playing'};
  handles.set('config/entity_registry/get_entries',()=>({
    [second]:{config_entry_id:'entry'},'button.favorite':{config_entry_id:'other-entry'},
  }));
  hass.states['button.favorite'] = {state:'unknown'};
  hass.services.button = {press:{}};
  rows.get(second).state = 'playing';
  c.player.id = second;
  // Button states are unknown before their first press in HA.
  assert.equal(c.playerLibraryFeatures(rows.get(second)).favorite,'button.favorite');
  await c.playerLibraryCommand('favorite');
  assert.equal(actions.length,0);
  handles.set('config/entity_registry/get_entries',()=>({
    [second]:{config_entry_id:'entry'},'button.favorite':{config_entry_id:'entry'},
  }));
  await c.playerLibraryCommand('favorite');
  assert.deepEqual(actions[0].slice(1,4),['button','press',{entity_id:'button.favorite'}]);
  readonly.add('button.favorite');
  await c.playerLibraryCommand('favorite');
  assert.equal(actions.length,1);
  handles.set('browse_media',()=>Promise.reject({code:'unauthorized'}));
  await c.playerLibraryCommand('open');
  assert.equal(c.player,null);
});

test('media responses preserve opaque HA IDs and reject incomplete items and malformed queues', () => {
  const {run} = setup(), parse = run('mediaLibraryResult');
  const media = parse('browse',{children:[item('<img src=x>',{media_content_id:'library://radio/1'}),
    item('Missing type',{media_content_type:null}),null]});
  assert.equal(media.items.length,2);
  assert.equal(media.items[0].title,'<img src=x>');
  assert.equal(media.items[0].id,'library://radio/1');
  assert.equal(media.items[1].canPlay,false);
  assert.throws(()=>parse('queue',{queue_items:[]}),/Invalid queue response/);
  const old = parse('queue',{queue_id:'queue',current_item:{name:'Current'},next_item:{name:'Next'}});
  assert.deepEqual(plain(old.items.map(i=>[i.title,i.current])),[['Current',true],['Next',false]]);
});

test('the compact HA registry resolves only the selected MA player and drops stale lookups', async () => {
  const {c,hass,handles,sends} = setup();
  const slow = deferred();
  hass.services.music_assistant = {get_library:{}};
  hass.entities[second] = {platform:'music_assistant',device_id:'shared'};
  hass.entities[third] = {platform:'music_assistant',device_id:'shared'};
  handles.set('config/entity_registry/get',msg=>msg.entity_id === second ? slow.promise
    : {entity_id:third,platform:'music_assistant',config_entry_id:'entry-b'});
  handles.set('browse_media',msg=>response(msg.target.entity_id,{children:[]}));
  handles.set('get_library',()=>({response:{items:[]}}));
  c.player.id = second;
  await c.playerLibraryCommand('open');
  c.player.id = third;
  await c.playerLibraryCommand('switch');
  slow.resolve({entity_id:second,platform:'music_assistant',config_entry_id:'entry-a'});
  await c.playerLibraryCommand('favourites','track');
  assert.equal(sends.at(-1).service_data.config_entry_id,'entry-b');
  assert.deepEqual(sends.filter(msg=>msg.type === 'config/entity_registry/get').map(msg=>msg.entity_id),[second,third]);
});

test('existing media settings survive backup and restore, and a library session stays transient', () => {
  const {c} = setup();
  // Use the real backup and store methods with a local HA model.
  c._hass = {user:{id:'fixture'},states:{},language:'en'};
  c.config = {};
  c.queue = c.toast = ()=>{};
  c.idleDelay = ()=>1;
  const existing = {v:1,entities:{[first]:{readonly:true,media_audio:second,kind:'tv'}},screen:{mediapins:[first]}};
  assert.equal(c.importPrefs(JSON.stringify(existing)),true);
  c.player = {id:first,library:{query:'private search text',items:[item('Private recording')]}};
  const text = c.backupText();
  assert.ok(!text.includes('private search text'));
  assert.ok(!text.includes('Private recording'));
  const {c:other} = setup();
  other._hass = {user:{id:'other-fixture'},states:{},language:'en'};
  other.config = {};
  other.queue = other.toast = ()=>{};
  other.idleDelay = ()=>1;
  assert.equal(other.importPrefs(text),true);
  const restored = JSON.parse(other.backupText());
  assert.deepEqual(restored.entities[first],existing.entities[first]);
  assert.deepEqual(restored.screen.mediapins,[first]);
});

test('library pictures come from HA, and addresses the page cannot load safely are left out', () => {
  const {run} = setup(), parse = run('mediaLibraryResult');
  const cover = 'https://i.scdn.co/image/cover';
  const picture = (thumbnail,id = 'library://album/1') =>
    parse('search',{result:[item('Album',{thumbnail,media_content_id:id})]}).items[0].picture;
  assert.equal(picture(cover),cover);
  assert.equal(picture('/local/logo.png'),'/local/logo.png');
  assert.equal(picture('/api/media_player_proxy/media_player.a?token=x'),'/api/media_player_proxy/media_player.a?token=x');
  assert.equal(picture('/api/image_proxy/a?authSig=x'),'/api/image_proxy/a?authSig=x');
  for (const url of [null,undefined,'','javascript:alert(1)','data:image/png;base64,AA','//example.test/a.png',
    '/api/brands/integration/tts/logo.png']) assert.equal(picture(url),'',String(url));
  assert.equal(picture(cover,'radiobrowser://radio/1'),'');
  assert.equal(picture(cover,'media-source://radio_browser/1'),'');
  assert.equal(picture(cover,'media-source://media_source/local/a.mp3'),cover);
  assert.equal(parse('favourites',{items:[{name:'Station',uri:'library://radio/1',image:cover}]},'radio').items[0].picture,cover);
  assert.equal(parse('queue',{queue_id:'q',queue_items:[{name:'Song',queue_item_id:'1',media_item:{uri:'library://track/1',image:cover}}]})
    .items[0].picture,cover);
  const http = 'http://192.0.2.1:8095/imageproxy/a';
  run('location.protocol = "http:"');
  assert.equal(picture(http),http);
  run('location.protocol = "https:"');
  assert.equal(picture(http),'');
});

test('a list with pictures keeps one column for them, a list without pictures stays text only', () => {
  const {c,rows,run} = setup();
  const render = run('customElements.get("aura-domu")').prototype.renderPlayerLibrary;
  const node = () => ({innerHTML:'',querySelector:()=>null}), children = [node(),node(),node()];
  c.playerChoices = ()=>[];
  c.$ = ()=>null;
  const library = {mode:'browse',path:[],items:[],shown:50,loaded:true,query:''};
  const p = {library,dlg:{toggleAttribute(){}},libraryView:{childElementCount:3,children,contains:()=>false,querySelector:()=>null}};
  const html = items => { library.items = items; render.call(c,rows.get(first),p,{browse:true,play:true,types:[]}); return children[2].innerHTML; };
  assert.doesNotMatch(html([{title:'Artists',canExpand:true}]),/mp-library-art/);
  const mixed = html([{title:'Cover',picture:'https://example.test/a.png?x="1"',canPlay:true},{title:'None',id:'library://radio/5',canPlay:true}]);
  assert.equal(mixed.match(/class="mp-library-art"/g).length,2);
  assert.equal(mixed.match(/<img /g).length,1);
  assert.match(mixed,/loading="lazy"[^>]*data-media-art data-glyph="sound"[^>]*src="https:\/\/example\.test\/a\.png\?x=&quot;1&quot;"/);
});

test('the size of the covers is chosen per device: hidden shows no picture, medium is the default', () => {
  const {c,rows,run} = setup();
  const proto = run('customElements.get("aura-domu")').prototype;
  const node = () => ({innerHTML:'',querySelector:()=>null}), children = [node(),node(),node()];
  c.playerChoices = ()=>[];
  c.$ = ()=>null;
  const library = {mode:'browse',path:[],items:[{title:'Cover',picture:'https://example.test/a.png',canPlay:true}],shown:50,loaded:true,query:''};
  const p = {library,dlg:{toggleAttribute(){}},libraryView:{childElementCount:3,children,contains:()=>false,querySelector:()=>null}};
  const html = size => { c.libraryCovers = ()=>size; proto.renderPlayerLibrary.call(c,rows.get(first),p,{browse:true,play:true,types:[]}); return children[2].innerHTML; };
  for (const size of ['small','medium','large']) assert.match(html(size),new RegExp('class="mp-library-art" data-size="'+size+'"'));
  assert.doesNotMatch(html('hidden'),/mp-library-art|<img/);
  delete c.libraryCovers;
  const read = value => { run('localStorage.setItem("aura-domu:media-covers",'+JSON.stringify(value)+')'); return proto.libraryCovers.call(c); };
  assert.equal(proto.libraryCovers.call(c),'medium');
  assert.equal(read('small'),'small');
  assert.equal(read('hidden'),'hidden');
  assert.equal(read('constructor'),'medium');
  c.libraryCovers = ()=>'small';
  c.maSpeakers = ()=>[first];
  const setting = proto.libraryCoversSetting.call(c);
  assert.equal(setting.match(/data-act="media-covers"/g).length,4);
  assert.match(setting,/data-mode="small" aria-pressed="true"/);
  c.maSpeakers = ()=>[];
  c._hass = {states:{}};
  assert.equal(proto.libraryCoversSetting.call(c),'','no player with a media library: no setting');
});

test('search results get a heading per kind, a list of one kind and the other lists get none', () => {
  const {c,rows,run} = setup();
  const proto = run('customElements.get("aura-domu")').prototype, parse = run('mediaLibraryResult');
  const node = () => ({innerHTML:'',querySelector:()=>null}), children = [node(),node(),node()];
  c.playerChoices = ()=>[];
  c.$ = ()=>null;
  const show = (mode,result) => {
    const library = {mode,path:[],items:parse(mode,mode === 'search' ? {result} : {title:'Folder',children:result}).items,shown:50,loaded:true,query:'x'};
    children[2].mediaLibraryHtml = undefined;
    proto.renderPlayerLibrary.call(c,rows.get(first),{library,dlg:{toggleAttribute(){}},
      libraryView:{childElementCount:3,children,contains:()=>false,querySelector:()=>null}},{browse:true,play:true,types:[]});
    return children[2].innerHTML;
  };
  const headings = html => [...html.matchAll(/<h3 class="mp-library-group">([^<]*)<\/h3>/g)].map(m=>m[1]);
  const mixed = [
    item('Band',{media_class:'artist',media_content_id:'spotify--x://artist/1'}),
    item('Album 1',{media_class:'album',media_content_id:'library://album/1'}),
    item('Album 2',{media_class:'album',media_content_id:'library://album/2'}),
    item('Station',{media_class:'music',media_content_id:'library://radio/1'}),
    item('Book',{media_class:'directory',media_content_id:'storytel://audiobook/1'}),
  ];
  const html = show('search',mixed), names = run('MEDIA_FAVOURITES'), t = run('T');
  assert.deepEqual(headings(html),['artist','album','radio','audiobook'].map(k=>t(names[k])));
  assert.equal(html.match(/<ul>/g).length,4);
  assert.equal(html.match(/<\/ul>/g).length,4);
  assert.doesNotMatch(html,/<ul>\s*<\/ul>/);
  assert.match(html,/data-library-cmd="play" data-val="4"/,'the buttons keep the position in the whole list');
  assert.deepEqual(headings(show('search',mixed.slice(1,3))),[]);
  assert.deepEqual(headings(show('browse',mixed)),[]);
  assert.deepEqual(headings(show('search',[item('File',{media_class:'constructor'}),mixed[1]])),[t(names.album)]);
  assert.match(show('search',[mixed[1],item('File',{media_class:'app'})]),/<\/ul><ul><li[^>]*>\s*<span>File/,'an entry of an unknown kind leaves the group before it');
});

test('next and add are icon buttons that keep their full name, open and play stay written out', () => {
  const {c,rows,run} = setup();
  const proto = run('customElements.get("aura-domu")').prototype, t = run('T');
  const node = () => ({innerHTML:'',querySelector:()=>null}), children = [node(),node(),node()];
  c.playerChoices = ()=>[];
  c.$ = ()=>null;
  const items = run('mediaLibraryResult')('search',{result:[item('Album "1"',{can_expand:true})]}).items;
  proto.renderPlayerLibrary.call(c,rows.get(first),{library:{mode:'search',path:[],items,shown:50,loaded:true,query:'x'},dlg:{toggleAttribute(){}},
    libraryView:{childElementCount:3,children,contains:()=>false,querySelector:()=>null}},{browse:true,play:true,enqueue:true,types:[]});
  const buttons = Object.fromEntries([...children[2].innerHTML.matchAll(/<button ([^>]*data-library-cmd="(\w+)"[^>]*)>(.*?)<\/button>/gs)].map(m=>[m[2],{attrs:m[1],body:m[3]}]));
  assert.equal(buttons.expand.body,t('Otwórz'));
  assert.equal(buttons.play.body,t('Graj'));
  for (const [cmd,label] of [['next','Odtwórz jako następny'],['add','Dodaj do kolejki']]) {
    assert.match(buttons[cmd].body,/^<svg/);
    assert.ok(buttons[cmd].attrs.includes(`title="${t(label)}"`));
    assert.ok(buttons[cmd].attrs.includes(`aria-label="${t(label)} · Album &quot;1&quot;"`));
    assert.match(buttons[cmd].attrs,/data-val="0"/);
  }
});
