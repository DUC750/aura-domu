import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, withTileTools} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));

function setup() {
  const c = cardWith(makeHass({
    entities:[
      {id:'sensor.aral', name:'Aral', state:'1.75', attrs:{unit_of_measurement:'€'}},
      {id:'sensor.shell', name:'Shell', state:'1.79', attrs:{unit_of_measurement:'€'}},
      {id:'sensor.esso', name:'Esso', state:'1.81', attrs:{unit_of_measurement:'€'}},
      {id:'light.lampa', name:'Lampa', state:'on'},
    ],
  }), {});
  withTileTools(c);
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderPageScene = () => {};
  c.setPrefs(q => { q.own.own1 = {name:'Tanken', icon:'spark', tiles:{add:['sensor.aral', 'sensor.shell', 'sensor.esso', 'light.lampa']}}; });
  const tiles = () => c.ownTabs().own1.tiles;
  const order = () => [...html['#own1-body'].matchAll(/data-act="tab-tile-hide" data-tab="own1" data-val="([^"]+)"/g)].map(m => m[1]);
  return {c, html, tiles, order};
}

test('#191: headers on a custom tab: add, rename, group tiles, saved with the tab', () => {
  const {c, html, tiles} = setup();
  c.tabEdit = 'own1';
  c.renderOwnTab('own1');
  // without headers: grouped by type as before, with the "+ Add header" button
  assert.match(html['#own1-body'], /data-act="own-sep-add" data-val="own1"/);
  assert.match(html['#own1-body'], /<h2>[^<]*<svg|<h2><svg/);
  assert.doesNotMatch(html['#own1-body'], /Przenieś do…/);

  assert.equal(c.ownSepEdit('own1', 'add', '', '   '), false);
  assert.equal(c.ownSepEdit('own1', 'add', '', 'Offen'), true);
  assert.equal(c.ownSepEdit('own1', 'add', '', 'Geschlossen'), true);
  assert.deepEqual(plain(tiles().sep), [{id:'s1', name:'Offen'}, {id:'s2', name:'Geschlossen'}]);
  // the order the tab showed (lights first, then sensors) is kept, headers come last
  assert.deepEqual(plain(tiles().order), ['ent:light.lampa', 'ent:sensor.aral', 'ent:sensor.shell', 'ent:sensor.esso', 'sep:s1', 'sep:s2']);

  c.renderOwnTab('own1');
  const body = html['#own1-body'];
  assert.match(body, /data-sep="s1"><div class="block-head own-sep-head"><h2>Offen<\/h2>/);
  assert.match(body, /data-act="own-sep-rename" data-tab="own1" data-val="sep:s1"/);
  assert.match(body, /data-act="own-sep-remove" data-tab="own1" data-val="sep:s2"/);
  assert.match(body, /data-act="tab-tile-hide" data-tab="own1" data-val="sep:s1"/);
  assert.match(body, /data-act="own-sep-moveto" data-tab="own1" data-val="ent:sensor\.esso"/);
  assert.match(body, /Pusta grupa/);

  // Move to…
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.aral', 's1');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.shell', 's1');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.esso', 's2');
  assert.deepEqual(plain(tiles().order), ['ent:light.lampa', 'sep:s1', 'ent:sensor.aral', 'ent:sensor.shell', 'sep:s2', 'ent:sensor.esso']);

  // rename
  assert.equal(c.ownSepEdit('own1', 'rename', 'sep:s2', 'Geschl.'), true);
  assert.equal(tiles().sep[1].name, 'Geschl.');

  // outside Customise: headers without edit bars, empty groups hidden
  c.tabEdit = null;
  c.renderOwnTab('own1');
  assert.match(html['#own1-body'], /<h2>Offen<\/h2>/);
  assert.match(html['#own1-body'], /<h2>Geschl\.<\/h2>/);
  assert.doesNotMatch(html['#own1-body'], /own-sep-bar|tile-edit/);
  assert.ok(html['#own1-body'].indexOf('sensor.aral') < html['#own1-body'].indexOf('Geschl.'));
  assert.ok(html['#own1-body'].indexOf('sensor.esso') > html['#own1-body'].indexOf('Geschl.'));
});

test('#191: arrows move tiles across headers; headers move as whole groups', () => {
  const {c, tiles} = setup();
  c.ownSepEdit('own1', 'add', '', 'A');
  c.ownSepEdit('own1', 'add', '', 'B');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.aral', 's1');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.shell', 's2');
  // [lampa, esso] | A: [aral] | B: [shell]
  assert.deepEqual(plain(tiles().order), ['ent:light.lampa', 'ent:sensor.esso', 'sep:s1', 'ent:sensor.aral', 'sep:s2', 'ent:sensor.shell']);

  // ◀ on the first tile of a group: to the end of the group above (through the same editTabTile as other tabs)
  c.editTabTile('own1', 'up', 'ent:sensor.aral', []);
  assert.deepEqual(plain(tiles().order), ['ent:light.lampa', 'ent:sensor.esso', 'ent:sensor.aral', 'sep:s1', 'sep:s2', 'ent:sensor.shell']);
  // ▶ on the last tile: to the start of the next group
  c.editTabTile('own1', 'down', 'ent:sensor.aral', []);
  assert.deepEqual(plain(tiles().order), ['ent:light.lampa', 'ent:sensor.esso', 'sep:s1', 'ent:sensor.aral', 'sep:s2', 'ent:sensor.shell']);
  // inside a group: plain swap
  c.editTabTile('own1', 'up', 'ent:sensor.esso', []);
  assert.deepEqual(plain(tiles().order).slice(0, 2), ['ent:sensor.esso', 'ent:light.lampa']);

  // header B up: the whole group B goes above A; the top group without header stays first
  c.ownSepEdit('own1', 'group-up', 'sep:s2');
  assert.deepEqual(plain(tiles().order), ['ent:sensor.esso', 'ent:light.lampa', 'sep:s2', 'ent:sensor.shell', 'sep:s1', 'ent:sensor.aral']);
  assert.equal(c.ownSepEdit('own1', 'group-up', 'sep:s2'), false);

  // hidden group: hidden with its tiles, skipped by the arrows, restored from the hidden list
  c.editTabTile('own1', 'hide', 'sep:s2');
  assert.deepEqual(plain(tiles().hide), ['sep:s2']);
  assert.deepEqual(plain(tiles().sep).map(x => x.id), ['s1', 's2']);
  c.tabEdit = 'own1';
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderOwnTab('own1');
  assert.doesNotMatch(html['#own1-body'], /sensor\.shell/);
  assert.match(html['#own1-body'], /data-act="tab-tile-show" data-tab="own1" data-val="sep:s2"[^>]*>\+ B</);
  c.editTabTile('own1', 'down', 'ent:light.lampa', []);
  assert.deepEqual(plain(tiles().order), ['ent:sensor.esso', 'sep:s2', 'ent:sensor.shell', 'sep:s1', 'ent:light.lampa', 'ent:sensor.aral']);
  c.editTabTile('own1', 'show', 'sep:s2');
  assert.equal(tiles().hide, undefined);
  assert.equal(tiles().sep.length, 2);

  // remove header: its tiles join the group above
  c.ownSepEdit('own1', 'remove', 'sep:s1');
  assert.deepEqual(plain(tiles().order), ['ent:sensor.esso', 'sep:s2', 'ent:sensor.shell', 'ent:light.lampa', 'ent:sensor.aral']);
  c.ownSepEdit('own1', 'remove', 'sep:s2');
  assert.equal(tiles().sep, undefined);
  assert.deepEqual(plain(tiles().order), ['ent:sensor.esso', 'ent:sensor.shell', 'ent:light.lampa', 'ent:sensor.aral']);
});

test('#191: a new tile lands in the top group; removing a tile keeps the headers', () => {
  const {c, tiles} = setup();
  c.ownSepEdit('own1', 'add', '', 'Offen');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.aral', 's1');
  c.editTabTile('own1', 'add', 'sensor.neu');
  assert.deepEqual(c.ownLayout('own1')[0].keys.at(-1), 'ent:sensor.neu');
  c.editTabTile('own1', 'hide', 'ent:sensor.aral');
  assert.deepEqual(plain(tiles().sep), [{id:'s1', name:'Offen'}]);
  assert.ok(!tiles().add.includes('sensor.aral'));
});

test('#191: saved headers are checked when loaded', () => {
  const {c} = setup();
  c.setPrefs(q => { q.own.own2 = {name:'X', tiles:{add:['sensor.aral'], sep:[{id:'s1', name:'Ok'}, {id:'bad', name:'No'}, {id:'s2', name:''}, {id:'s1', name:'Dup'}, {id:'s3', name:'x'.repeat(41)}, 'junk']}}; });
  assert.deepEqual(plain(c.tabCustom('own2').sep), [{id:'s1', name:'Ok'}]);
});
