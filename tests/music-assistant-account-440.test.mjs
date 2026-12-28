// #440: favourites of a chosen Music Assistant account
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const ID = 'media_player.sonos', OTHER = 'media_player.garage';
const unknown = {code:'service_validation_error', message:'The username does not exist', translation_domain:'music_assistant', translation_key:'invalid_username'};
const speaker = id => ({id, name:id, state:'idle', attrs:{supported_features:512, device_class:'speaker'}});

function setup({username = {selector:{text:{}}}, library, entries = {[ID]:'ma-1', [OTHER]:'ma-1'}} = {}) {
  const hass = makeHass({language:'en', entities:[speaker(ID), speaker(OTHER)]});
  for (const id of [ID, OTHER]) hass.entities[id] = {...hass.entities[id], entity_id:id, platform:'music_assistant', device_id:id, config_entry_id:entries[id]};
  hass.user = {id:'anna', name:'Anna from HA'};
  hass.connected = true;
  hass.services = {media_player:{play_media:{}}, music_assistant:{get_library:{fields:{media_type:{}, ...(username ? {username} : {})}}}};
  const sends = [], toasts = [];
  hass.callWS = async msg => {
    if (msg.type === 'config/entity_registry/get_entries') return Object.fromEntries(msg.entity_ids.map(id => [id, {config_entry_id:entries[id]}]));
    if (msg.service !== 'get_library') return {};
    sends.push(plain(msg.service_data));
    return library ? library(msg.service_data) : {response:{items:[{name:'Evening', uri:'library://playlist/1'}]}};
  };
  const c = cardWith(hass, {language:'en'});
  c.queue = () => {};
  c.toast = text => toasts.push(text);
  const favourites = async () => {
    c.player = {id:ID, dlg:{scrollTop:0, querySelector:() => null}, libraryView:{querySelector:() => null}};
    c.renderPlayer = c.renderPlayerLibrary = () => {};
    await c.playerLibraryCommand('open');
    return c.player.library;
  };
  return {c, hass, sends, toasts, favourites};
}
const BASE = {config_entry_id:'ma-1', media_type:'track', favorite:true, limit:50, offset:0};

test('without a choice the request is the same as before and never uses the Home Assistant name', async () => {
  const {sends, favourites} = setup();
  assert.equal((await favourites()).items.length, 1);
  assert.deepEqual(sends, [BASE]);
});

test('the chosen account is checked, saved and sent on every page; Default brings the old list back', async () => {
  const {c, sends, toasts, favourites} = setup({library:data => ({response:{items:Array.from({length:data.limit}, (_, i) => ({name:`P${i}`, uri:`library://playlist/${i}`}))}})});
  await c.pickMaUser('  Anna.MA ');
  assert.deepEqual(sends, [{config_entry_id:'ma-1', media_type:'playlist', favorite:true, limit:1, offset:0, username:'Anna.MA'}], 'one check for one server, not one for each speaker');
  assert.equal(c.uiPrefs().ma_user, 'Anna.MA');
  assert.match(toasts[0], /Anna\.MA/);
  sends.length = 0;
  await favourites();
  await c.playerLibraryCommand('page');
  assert.deepEqual(sends, [{...BASE, username:'Anna.MA'}, {...BASE, offset:50, username:'Anna.MA'}]);
  c.setMaUser('');
  sends.length = 0;
  await favourites();
  assert.deepEqual(sends, [BASE]);
});

test('an unknown name is not saved, stays in the field and gets a clear message', async () => {
  const {c, toasts} = setup({library:() => Promise.reject(unknown)});
  c.setMaUser('anna');
  await c.pickMaUser('<ana>');
  assert.equal(c.uiPrefs().ma_user, 'anna');
  assert.match(toasts[0], /does not know the account “<ana>”.*Settings → Devices → Music Assistant account/);
  const html = c.maUserTile();
  assert.match(html, /value="&lt;ana&gt;"/);
  assert.match(html, /role="status">Music Assistant does not know/);
  assert.doesNotMatch(html, /<ana>/);
  c._hass.user = {id:'other'};
  assert.doesNotMatch(c.maUserTile(), /&lt;ana&gt;/, 'another person does not see the typed name');
});

test('when Music Assistant cannot answer, nothing is saved and the message does not blame the name alone', async () => {
  const {c, toasts} = setup({library:() => Promise.reject({code:'home_assistant_error', message:'not connected'})});
  await c.pickMaUser('anna');
  assert.equal(c.uiPrefs().ma_user, undefined);
  assert.match(toasts[0], /^Could not check the account/);
});

test('with two servers the account is enough on one of them', async () => {
  const {c, sends} = setup({entries:{[ID]:'ma-1', [OTHER]:'ma-2'}, library:d => d.config_entry_id === 'ma-2' ? {response:{items:[]}} : Promise.reject(unknown)});
  await c.pickMaUser('anna');
  assert.deepEqual(sends.map(d => d.config_entry_id), ['ma-1', 'ma-2']);
  assert.equal(c.uiPrefs().ma_user, 'anna');
});

test('an account removed later is explained in the library; other errors keep the general message', async () => {
  let error = unknown;
  const {c, favourites} = setup({library:() => Promise.reject(error)});
  c.setMaUser('anna');
  assert.match((await favourites()).error, /does not know the account “anna”/);
  error = {code:'home_assistant_error'};
  assert.equal((await favourites()).error, true);
});

test('an action without the username field: no setting, and a saved name is not sent', async () => {
  const {c, sends, favourites} = setup({username:null});
  c.setMaUser('anna');
  assert.equal(c.maUserTile(), '');
  await favourites();
  assert.deepEqual(sends, [BASE]);
});

test('the setting is shown only with a Music Assistant speaker', () => {
  const {c, hass} = setup();
  assert.match(c.maUserTile(), /id="ma-user-settings"/);
  for (const id of [ID, OTHER]) hass.entities[id].platform = 'sonos';
  assert.equal(c.maUserTile(), '');
});

test('an answer that comes after the Home Assistant account changed saves nothing', async () => {
  let done;
  const {c, hass} = setup({library:() => new Promise(resolve => { done = resolve; })});
  const pending = c.pickMaUser('anna');
  await new Promise(resolve => setTimeout(resolve, 5));
  c._hass = {...hass, user:{id:'other'}};
  done({response:{items:[]}});
  await pending;
  assert.equal(c.uiPrefs().ma_user, undefined);
  assert.equal(c.maUserCheck, null);
});

test('a backup keeps only a plain name', () => {
  const {run} = loadCard();
  const clean = v => run(`normPrefs({ui:{ma_user:${JSON.stringify(v)}}}).ui.ma_user`);
  assert.equal(clean('anna'), 'anna');
  for (const bad of ['', ' anna', 'x'.repeat(101), 'a\nb', 5, true, {a:1}]) assert.equal(clean(bad), undefined, JSON.stringify(bad));
});
