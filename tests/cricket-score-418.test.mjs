// #418: Team Tracker sends cricket scores as text ("108/2 (41 ov)"). They are shown as they are, never as 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const aus = (state, extra = {}) => ({id:'sensor.team_tracker_aus', name:'Australia', platform:'teamtracker', state, attrs:{sport:'cricket', league:'XXX', league_name:'Test', team_abbr:'AUS', team_name:'Australia',
  team_homeaway:'home', opponent_abbr:'ENG', opponent_name:'England', date:new Date(Date.now() - 36e5).toISOString(), team_score:'108/2 (41 ov)', opponent_score:'384', ...extra}});
function card(entity) {
  const k = loadCard(), c = new k.AuraDomu(), html = {};
  c._hass = makeHass({entities:[entity]}); c.config = {}; c.applyLang();
  c.setHTML = (sel, v) => { html[sel] = v; }; c.queue = () => {};
  c.renderFootball();
  return {c, body:html['#football-body']};
}
const big = body => body.match(/<b class="fb-big[^"]*">(.*?)<\/b>/)[1];

test('live cricket: the big score shows runs and wickets, overs underneath', () => {
  const {body} = card(aus('IN'));
  assert.equal(big(body), '108/2 – 384');
  assert.match(body, /<small class="fb-overs">41 ov<\/small>/);
});

test('away team: both the score and the overs change sides', () => {
  const {body} = card(aus('IN', {team_homeaway:'away', opponent_score:'167/7 (20 ov)'}));
  assert.equal(big(body), '167/7 – 108/2');
  assert.match(body, /<small class="fb-overs">20 ov – 41 ov<\/small>/);
});

test('Home tile, chip and team strip show the short score', () => {
  const {c} = card(aus('IN')), row = c.footballTeam();
  assert.match(c.footballHomeCard(row), /108\/2 – 384/);
  assert.match(c.footballChip(), /108\/2 – 384/);
  assert.equal(c.sportTeamWhen(row), '108/2 – 384');
});

test('a side that has not batted yet shows a dash, not 0 or null', () => {
  for (const missing of ['', null, undefined]) {
    const {c, body} = card(aus('IN', {opponent_score:missing}));
    assert.equal(big(body), '108/2 – –');
    assert.equal(c.sportTeamWhen(c.footballTeam()), '108/2 – –');
  }
  const {c, body} = card(aus('IN', {team_score:'', opponent_score:'50/1 (9 ov)'}));
  assert.equal(big(body), '– – 50/1');
  assert.equal(c.sportTeamWhen(c.footballTeam()), '– – 50/1');
});

test('finished match: score as text, and text scores are never compared to pick a winner', () => {
  const {c, body} = card(aus('POST', {team_score:'99/9 (20 ov)', opponent_score:'100/2 (12 ov)'}));
  assert.equal(big(body), '99/9 – 100/2');
  const m = c.fbMatch(c.footballTeam());
  assert.equal(c.fbResult(m.ts, m.os), '');
  assert.equal(c.fbOutcome(m), '');
  const won = card(aus('POST', {team_winner:true, opponent_winner:false}));
  assert.equal(won.c.fbOutcome(won.c.fbMatch(won.c.footballTeam())), 'w');
  const lost = card(aus('POST', {team_winner:false, opponent_winner:true}));
  assert.equal(lost.c.fbOutcome(lost.c.fbMatch(lost.c.footballTeam())), 'l');
});

test('text from the sensor is escaped, and text without a digit is not a score', () => {
  const {body} = card(aus('IN', {team_score:'1<img src=x onerror=alert(1)>/2 (3<i>x</i> ov)'}));
  assert.doesNotMatch(body, /<img src=x|<i>x/);
  const {c} = card(aus('IN', {team_score:'n/a', opponent_score:'unknown'})), m = c.fbMatch(c.footballTeam());
  assert.equal(m.ts, null); assert.equal(m.os, null);
});

test('plain numbers work as before', () => {
  const {c, body} = card(aus('IN', {sport:'soccer', team_score:'2', opponent_score:1}));
  assert.equal(big(body), '2 – 1');
  assert.doesNotMatch(body, /fb-overs/);
  const m = c.fbMatch(c.footballTeam());
  assert.equal(m.ts, 2); assert.equal(c.fbOutcome(m), 'w');
  assert.equal(c.sportTeamWhen(c.footballTeam()), '2:1');
});
