// Sport tab: every sport gets its own match card drawing (light and dark); soccer keeps its picture,
// a sport without a drawing gets the general stadium.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
const team = sport => ({id:'sensor.team_tracker_ncl', name:'Northfield', state:'PRE', attrs:{sport, league:'X', league_name:'League', team_abbr:'NCL', team_name:'Northfield',
  team_homeaway:'home', opponent_abbr:'HBR', opponent_name:'Harbour City', date:new Date(Date.now() + 3 * 36e5).toISOString()}});
function hero(sport) {
  const k = loadCard(), c = new k.AuraDomu();
  c._hass = makeHass({entities:[team(sport)]}); c.config = {}; c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  c.renderFootball();
  return html['#football-body'] || '';
}

test('each known sport shows its own drawing in light and dark', () => {
  for (const sport of ['football','basketball','hockey','baseball','volleyball','australian-football','cricket','tennis','golf','mma','racing']) {
    const body = hero(sport);
    assert.match(body, new RegExp(`class="f1-art fb-art"><img class="wx-scene illustration scene-img scene-light" data-scene-img="sport-${sport}"`), sport);
    assert.match(body, /scene-img scene-dark" src="data:image\/svg\+xml;base64,/, sport);
  }
});

test('soccer keeps its picture and an unknown sport gets the general drawing', () => {
  assert.match(hero('soccer'), /data-scene-img="football"/);
  assert.match(hero('rugby'), /data-scene-img="sport-generic"/);
});

test('sport drawings are not offered as custom tab pictures', () => {
  const heroes = src.match(/const OWN_HEROES = \[([^\]]*)\]/)[1];
  assert.doesNotMatch(heroes, /sport-/);
});
