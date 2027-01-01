// Settings as topics, and hiding a tab from the tab itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const make = (config = {}) => {
  const c = cardWith(makeHass({language:'pl', areas:[{id:'s', name:'Salon'}], entities:[
    {id:'media_player.tv', name:'TV', area:'s', state:'playing'}, {id:'weather.dom', name:'Pogoda', state:'sunny'},
    {id:'camera.brama', name:'Brama', area:'s', state:'idle'}, {id:'calendar.dom', name:'Dom', state:'off'}]}), config);
  c.queue = () => {}; c.toasts = []; c.toast = t => c.toasts.push(t); c.went = []; c.navigate = p => { c.went.push(p); c.ui.page = p; };
  return c;
};
const settings = c => { let html = ''; c.setHTML = (sel, v) => { if (sel === '#settings-body') html = v; }; const m = c.getModel(); c.renderSettings(m.rooms, m.rows); return html; };
const section = (html, key) => html.match(new RegExp(`<section data-settings-section="${key}"[\\s\\S]*?</section>`))[0];
const topics = html => [...html.matchAll(/data-topic="([^"]+)"/g)].map(m => m[1]);

test('Menu and appearance: short topics, the tabs first with how many are on', () => {
  const c = make(), part = section(settings(c), 'appearance');
  assert.deepEqual(topics(part).slice(0, 5), ['tabs', 'menu', 'screen', 'saver', 'language']);
  const all = part.match(/Zakładki w menu: (\d+)\/(\d+)/);
  assert.equal(all[1], all[2]);
  c.toggleTab('media');
  assert.match(section(settings(c), 'appearance'), new RegExp(`Zakładki w menu: ${all[1] - 1}/${all[2]}`));
});

test('the cameras are one topic and no setting is lost', () => {
  const part = section(settings(make()), 'devices');
  assert.ok(topics(part).includes('cameras'));
  for (const label of ['Kamera po dzwonku', 'Przyciski przy kamerze', 'Ruch kamery przez skrypty']) assert.match(part, new RegExp(label));
});

test('Energy is a list of topics and every tile is in one', () => {
  const part = section(settings(make()), 'energy');
  assert.deepEqual(topics(part), ['energy-sensors', 'energy-daily', 'energy-price', 'energy-peak', 'energy-charging']);
  assert.equal(part.match(/<article class="tile/g).length, 5);
  for (const label of ['Czujniki energii', 'Liczniki dzienne', 'Cena prądu', 'Szczyt mocy', 'Statystyki ładowania']) assert.match(part, new RegExp(`<b>${label}</b>`));
  const c = make(); c.evPictureSettings = () => '<article class="tile">car</article>'; c.evChargeSettings = () => '<article class="tile">charging</article>'; c.pvForecastSettings = () => '<article class="tile">pv</article>';
  assert.deepEqual(topics(section(settings(c), 'energy')).slice(4), ['energy-car', 'energy-charging', 'energy-forecast']);
});

test('a tab is hidden from its own page, with the way back', () => {
  const c = make();
  assert.match(c.tabEditTools('media'), /data-act="tab-hide-page" data-val="media"/);
  c.ui.page = 'media'; c.hideTabPage('media');
  assert.ok(c.hiddenTabs().includes('media'));
  assert.deepEqual(c.went, ['home']);
  assert.match(c.toasts[0], /Multimedia.*Ustawienia → Menu i wygląd → Zakładki w menu/);
  assert.match(settings(c), /data-tab="media" aria-pressed="false"/);
  c.toggleTab('media');
  assert.ok(!c.hiddenTabs().includes('media'));
});

test('Home cannot be hidden, nor Bins shown inside Calendar, nor a tab set by the administrator', () => {
  const c = make();
  assert.doesNotMatch(c.tabEditTools('home'), /tab-hide-page/);
  c.binsInCalendar = () => true;
  assert.equal(c.tabHideButton('bins'), '');
  c.sharedArea = area => area === 'navigation' ? {hidden:{}} : undefined;
  assert.equal(c.tabHideButton('media'), '');
  c.hideTabPage('media');
  assert.deepEqual(c.went, []);
});

test('an unsaved layout of the page is kept when its tab is hidden', () => {
  const c = make();
  c.ui.page = 'media'; c.tabEdit = 'media'; c.openDraft('media');
  c.activeDraft().changes.set('x', 1);
  c.hideTabPage('media');
  assert.ok(c.layoutDrafts.has('media'));
  const d = make(); d.ui.page = 'media'; d.tabEdit = 'media'; d.openDraft('media'); d.hideTabPage('media');
  assert.ok(!d.layoutDrafts.has('media'));
  assert.equal(d.tabEdit, null);
});
