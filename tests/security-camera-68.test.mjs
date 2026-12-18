import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

function securityCameras({loaded = true} = {}) {
  const {AuraDomu,run} = loadCard();
  run(`
    globalThis.IntersectionObserver = class {
      constructor(callback) { this.callback = callback; }
      observe() {}
      unobserve() {}
      disconnect() { this.closed = true; }
      emit(...visible) {
        this.callback(tiles.map(target=>({target,isIntersecting:visible.includes(target),
          intersectionRatio:visible.includes(target) ? 1 : 0})),this);
      }
    };
    globalThis.tiles = ['camera.front','camera.back'].map(id=>({
      isConnected:true,dataset:{id},
      append(host) { this.host = host; host.isConnected = true; }
    }));
    document.createElement = tag => {
      if (tag === 'hui-picture-entity-card') return {setConfig(config) { this.config = config; }};
      const listeners = {};
      return {
        dataset:{}, setAttribute(){},
        addEventListener(type,listener) { listeners[type] = listener; },
        emit(type,detail) { listeners[type]?.({detail}); },
        append(card) { this.card = card; },
        remove() { this.isConnected = false; }
      };
    };
  `);
  if (loaded) run("customElements.define('hui-picture-entity-card', class {})");
  const card = new AuraDomu();
  card._hass = {connected:true};
  card.ui.page = 'security';
  Object.defineProperty(card,'isConnected',{value:true});
  const tiles = run('tiles');
  card.$ = () => ({querySelectorAll:()=>tiles});
  card.observeSecurityCameras(true);
  return {card,run,tiles,observer:card.securityCameraObserver};
}

test('only one visible Security camera plays and leaving stops it', t => {
  const {card,tiles:[front,back],observer} = securityCameras();
  t.after(()=>card.stopSecurityCameras());
  assert.equal(front.host,undefined);
  observer.emit(front,back);
  assert.equal(front.host.card.config.entity,'camera.front');
  assert.equal(front.host.card.config.camera_view,'live');
  assert.equal(front.host.card.config.tap_action.action,'none');
  assert.equal(front.host.dataset.playing,undefined);
  assert.equal(back.host,undefined);
  front.host.emit('load');
  assert.equal(front.host.dataset.playing,'');
  card.observeSecurityCameras(true);
  assert.equal(card.securityCamera.card,front.host.card);
  observer.emit(back);
  assert.equal(front.host.isConnected,false);
  assert.equal(back.host.card.config.entity,'camera.back');
  card.ui.page = 'home';
  card.stopLiveCameras();
  assert.equal(back.host.isConnected,false);
  assert.equal(observer.closed,true);
  observer.emit(front,back);
  assert.equal(card.securityCamera,null);
});

test('stream failure removes the player without restarting it on unrelated HA updates', t => {
  const {card,tiles:[front],observer} = securityCameras();
  t.after(()=>card.stopSecurityCameras());
  observer.emit(front);
  front.host.emit('load');
  front.host.emit('camera-stream-status-changed',{disconnected:'stream_failed'});
  const failed = front.host;
  assert.equal(failed.isConnected,false);
  card.observeSecurityCameras(true);
  assert.equal(front.host,failed);
  observer.emit();
  observer.emit(front);
  assert.notEqual(front.host,failed);
});

test('leaving while HA lazily loads the card never mounts the late player', async t => {
  const {card,run,tiles:[front],observer} = securityCameras({loaded:false});
  t.after(()=>card.stopSecurityCameras());
  run(`
    window.loadCardHelpers = async () => ({createCardElement:()=>{}});
    customElements.whenDefined = () => new Promise(resolve=>{ globalThis.finishImport = resolve; });
  `);
  observer.emit(front);
  await Promise.resolve();
  await Promise.resolve();
  const host = front.host;
  assert.equal(host.isConnected,true);
  assert.equal(host.card,undefined);
  run('document.hidden = true');
  card.stopLiveCameras(true);
  run('finishImport()');
  await Promise.resolve();
  assert.equal(host.isConnected,false);
  assert.equal(host.card,undefined);
  assert.equal(card.securityCamera,null);
});

test('startup timeout leaves the preview in place when HA never provides video', t => {
  const {card,run,tiles:[front],observer} = securityCameras();
  t.after(()=>card.stopSecurityCameras());
  run('globalThis.setTimeout = callback => { globalThis.expireStartup = callback; };');
  observer.emit(front);
  assert.equal(front.host.isConnected,true);
  assert.equal(front.host.dataset.playing,undefined);
  run('expireStartup()');
  assert.equal(front.host.isConnected,false);
  assert.equal(card.securityCamera.card,null);
});
