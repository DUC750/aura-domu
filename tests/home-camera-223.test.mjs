import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith,loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const front = 'camera.front';
const back = 'camera.back';
const picture = id => `/api/camera_proxy/${id}?token=example`;
const hass = () => makeHass({entities:[front,back].map(id=>({
  id, name:id, state:'idle', attrs:{entity_picture:picture(id)}
}))});

test('Home uses the entity picker and stores camera order and visibility in the existing backup', () => {
  const card = cardWith(hass());
  const group = () => card.resolveTabGroup('home',[],{includeAdd:true});
  assert.equal(group().visible.length,0);
  assert.ok(card.pickOptions('tab_add','home').options.some(([id])=>id === front));
  for (const id of [front,back]) card.editTabTile('home','add',id);
  const keys = group().visible.map(item=>item.key);
  assert.match(group().visible[0].html,/data-home-camera>/);
  assert.doesNotMatch(group().visible[0].html,/iframe|token=example/);
  card.editTabTile('home','down',keys[0],keys);
  card.editTabTile('home','hide',keys[0]);
  assert.equal(group().hidden[0].key,keys[0]);

  const backup = card.backupText();
  assert.doesNotMatch(backup,/token=example/);
  const restored = cardWith(hass());
  restored.toast = () => {};
  assert.equal(restored.importPrefs(backup),true);
  restored.editTabTile('home','show',keys[0]);
  const visible = restored.resolveTabGroup('home',[],{includeAdd:true}).visible;
  assert.equal(visible.map(item=>item.key).join(','),[keys[1],keys[0]].join(','));
  restored.ui.page = restored.tabEdit = 'home';
  const button = {dataset:{act:'tab-tile-remove',tab:'home',val:keys[0]},closest:sel=>sel === 'button' || sel === '.tile-edit-bar' ? button : null};
  restored.click({target:button,preventDefault(){},stopPropagation(){}});
  assert.ok(!restored.tabCustom('home').add.includes(front));
});

test('visible cameras run independently, offscreen cameras stop, and stale callbacks cannot restart them', () => {
  const {AuraDomu,run} = loadCard();
  run(`globalThis.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; }
    observe() {}
    unobserve() {}
    disconnect() { this.closed = true; }
    emit(target, shown) { this.callback([{target,isIntersecting:shown,intersectionRatio:shown ? 1 : 0}],this); }
  };`);
  const card = new AuraDomu();
  card._hass = hass();
  Object.defineProperty(card,'isConnected',{value:true});
  const tile = id => ({
    dataset:{id}, isConnected:true,
    querySelector() { return this.html ? {remove:()=>{ this.html = ''; }} : null; },
    insertAdjacentHTML(where,html) { this.html = html; }
  });
  const a = tile(front), b = tile(back);
  card.$ = () => ({querySelectorAll:()=>[a,b]});
  card.observeHomeCameras();
  const observer = card.homeCameraObserver;
  observer.emit(a,true);
  observer.emit(b,true);
  assert.match(a.html,/camera_proxy_stream\/camera.front/);
  assert.match(b.html,/camera_proxy_stream\/camera.back/);
  observer.emit(a,false);
  assert.equal(a.html,'');
  assert.ok(b.html);
  assert.match(card.cameraTile({entity:front},'',false,true),/iframe/);
  card.stopHomeCameras();
  assert.equal(b.html,'');
  assert.ok(observer.closed);
  observer.emit(a,true);
  assert.equal(a.html,'');
});
