// Zakładka Piłka nożna (0.19.0): Team Tracker (ESPN) daje najbliższy mecz, wynik na żywo i stan po meczu;
// forma z historii HA; tabela i terminarz z dowolnej encji z listą; tryb bez spoilerów; wybór sportu w Ustawieniach.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const team = (state, extra = {}) => ({id:'sensor.team_tracker_ncl', name:'Northfield', state, attrs:{sport:'soccer', league:'EPL', league_name:'Premier League', team_abbr:'NCL', team_name:'Northfield',
  team_colors:['#d4553f','#ffffff'], team_homeaway:'home', opponent_abbr:'HBR', opponent_name:'Harbour City', opponent_colors:['5b8fd6'], date:new Date(Date.now() + 3 * 36e5).toISOString(), venue:'Riverside', ...extra}});
function card(entities, config = {}) {
  const k = loadCard(), c = new k.AuraDomu();
  c._hass = makeHass({entities}); c.config = config; c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  return {c, html, storage:k.storage};
}

test('drużyna z Team Tracker włącza zakładkę; inne czujniki nie', () => {
  assert.equal(card([team('PRE')]).c.tabAvailable('football'), true);
  assert.equal(card([{id:'sensor.x', state:'1', attrs:{team_abbr:'X', sport:'basketball'}}]).c.tabAvailable('football'), false);
});

test('przed meczem: monochromatyczne tarcze Aury ze skrótem, „Dzisiaj/Jutro”, godzina i odliczanie z sekundami; bez herbów klubów', () => {
  const {c, html} = card([team('PRE')]);
  c.renderFootball();
  const body = html['#football-body'];
  assert.match(body, /class="fb-shield" viewBox="0 0 40 46" width="64" aria-hidden="true"/);
  assert.doesNotMatch(body, /--tc:/);
  assert.match(body, />NCL<\/text>/);
  assert.match(body, />HBR<\/text>/);
  assert.match(body, /<small>(Dzisiaj|Jutro)<\/small><b class="fb-big">/);
  assert.match(body, /data-k="s"/);
  assert.match(body, /class="f1-cd fb-cd"/);
  assert.match(body, /data-scene-img="football"/);
  assert.doesNotMatch(body, /<img(?! class="wx-scene)/);
});

test('na żywo: wynik, minuta i pulsujące światła; bez spoilerów wynik jest ukryty', () => {
  const {c, html, storage} = card([team('IN', {team_score:'2', opponent_score:'1', clock:"67'"})]);
  c.renderFootball();
  assert.match(html['#football-body'], /fb-big">2 – 1</);
  assert.match(html['#football-body'], /67&#39;/);
  assert.match(html['#football-body'], /data-scene-img="football"/);
  assert.match(c.footballChip(), /Na żywo · NCL – HBR 2:1 · 67'/);
  storage.set('aura-domu:football', JSON.stringify({spoil:true}));
  c.renderFootball();
  assert.doesNotMatch(html['#football-body'], /2 – 1/);
  assert.doesNotMatch(c.footballChip(), /2:1/);
});

test('mecz na wyjeździe: gospodarz po lewej', () => {
  const {c, html} = card([team('IN', {team_homeaway:'away', team_score:'0', opponent_score:'3'})]);
  c.renderFootball();
  assert.match(html['#football-body'], /fb-big">3 – 0</);
});

test('forma z historii HA: ostatnie wyniki bez powtórzeń, W/R/P', async () => {
  const {c, html} = card([team('PRE')]);
  const now = Date.now(), at = d => new Date(now - d * 864e5).toISOString();
  const a = (d, ts, os) => ({...team('POST').attrs, date:at(d), team_score:String(ts), opponent_score:String(os)});
  c._hass.callWS = async () => ({'sensor.team_tracker_ncl':[{s:'POST', a:a(3, 2, 1)}, {s:'POST', a:a(3, 2, 1)}, {s:'PRE', a:a(1, 0, 0)}, {s:'POST', a:a(10, 1, 1)}, {s:'POST', a:a(17, 0, 2)}]});
  await c.loadFootballHistory('sensor.team_tracker_ncl');
  assert.equal(c.fbHist.length, 3);
  c.renderFootball();
  const body = html['#football-body'];
  assert.match(body, /Ostatni wynik/);
  const form = body.match(/<div class="fb-form">.*?<\/div><\/div>/s)[0];
  assert.equal((form.match(/<div class="w">/g) || []).length, 1);
  assert.equal((form.match(/<div class="d">/g) || []).length, 1);
  assert.equal((form.match(/<div class="l">/g) || []).length, 1);
});

test('tabela i terminarz z innej encji; bez nich podpowiedź', () => {
  const soon = d => new Date(Date.now() + d * 864e5).toISOString();
  const {c, html} = card([team('PRE'),
    {id:'sensor.table', state:'5', attrs:{standings:[{rank:1, team:'Northfield', played:15, points:36}, {rank:2, team:{name:'Harbour City'}, played:15, points:34}, {rank:3, team:'Kingsbridge', played:15, points:32}, {rank:4, team:'Ashford', played:15, points:27}]}},
    {id:'sensor.fix', state:'2', attrs:{fixtures:[{date:soon(7), home:'Northfield', away:'Kingsbridge'}, {date:soon(14), home:'Ashford', away:'Northfield'}, {date:soon(-3), home:'Northfield', away:'Old'}]}}]);
  c.renderFootball();
  const body = html['#football-body'];
  assert.equal((body.match(/class="fb-row(?: me)?"/g) || []).length, 3);
  assert.match(body, /fb-row head/);
  assert.match(body, /fb-row me/);
  assert.match(body, /Kingsbridge<\/span><span class="fb-where" title="u siebie" role="img" aria-label="u siebie"/);
  assert.match(body, /Ashford<\/span><span class="fb-where" title="na wyjeździe" role="img" aria-label="na wyjeździe"/);
  assert.match(body, /Kolejny mecz/);
  assert.doesNotMatch(body.replace(/src="data:[^"]*"/g,''), /Old/);
  const bare = card([team('PRE')]);
  bare.c.renderFootball();
  assert.match(bare.html['#football-body'], /Soccer Live/);
});

test('Ustawienia → Sport: wybór F1 / piłka / oba / żaden ukrywa zakładki na tym urządzeniu', () => {
  const {c} = card([team('PRE')]);
  c.setSport('football');
  assert.deepEqual(plain(c.hiddenTabs().filter(k=>['f1','football'].includes(k))), ['f1']);
  c.setSport('none');
  assert.deepEqual(plain(c.hiddenTabs().filter(k=>['f1','football'].includes(k))), ['f1','football']);
  c.setSport('both');
  assert.deepEqual(plain(c.hiddenTabs().filter(k=>['f1','football'].includes(k))), []);
  assert.match(c.sportTile(), /data-act="sport" data-mode="both" aria-pressed="true"/);
});

test('kafelek na Domu jest do włączenia, domyślnie wyłączony', () => {
  const {c} = card([team('PRE')]);
  assert.equal(c.homeCards().find(x=>x.key === 'football').on, false);
  assert.match(c.footballHomeCard(), /NCL – HBR/);
});

test('herby: domyślnie tarcze Aury; logo z integracji tylko po wybraniu w Ustawieniach', () => {
  const {c, html, storage} = card([team('PRE', {team_logo:'https://a.espncdn.com/i/teamlogos/soccer/500/1.png'})]);
  c.renderFootball();
  assert.doesNotMatch(html['#football-body'], /<img(?! class="wx-scene)/);
  storage.set('aura-domu:football', JSON.stringify({crest:'logo'}));
  c.renderFootball();
  assert.match(html['#football-body'], /<img class="fb-logo" src="https:\/\/a\.espncdn\.com/);
});

test('tabela: logo z integracji w wierszach, gdy włączone herby z integracji (#438)', () => {
  const logo = n => `https://a.espncdn.com/i/teamlogos/soccer/500/${n}.png`;
  const tableOf = body => {
    const start = body.indexOf('class="fb-table"');
    assert.ok(start >= 0, 'standings table missing');
    const end = body.indexOf('</article>', start);
    return body.slice(start, end < 0 ? body.length : end);
  };
  const soccer = {id:'sensor.soccer_live_eng_1_standings', state:'Standings', attrs:{league_name:'Premier League', standings_groups:[{name:'2026-27', standings:[
    {rank:1, team_name:'Harbour City', team_logo:logo(2), points:'31', games_played:'14'},
    {rank:2, team_name:'Northfield', team_logo:logo(1), points:'27', games_played:'14'},
    {rank:3, team_name:'Tottenham Hotspur', team_logo:'N/A', points:'25', games_played:'14'},
    {rank:4, team_name:'Leeds', team_logo:logo(4), points:'20', games_played:'14'}]}]}};
  const {c, html, storage} = card([team('PRE', {team_logo:logo(1), opponent_name:'Harbour City', opponent_logo:logo(2)}), soccer]);
  c.renderFootball();
  assert.doesNotMatch(tableOf(html['#football-body']), /class="fb-logo"/);
  assert.match(tableOf(html['#football-body']), /class="fb-shield"[^>]*width="26"/);
  storage.set('aura-domu:football', JSON.stringify({crest:'logo'}));
  c.renderFootball();
  const table = tableOf(html['#football-body']);
  assert.match(table, /class="fb-logo" src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/soccer\/500\/2\.png"[^>]*width="26"/);
  assert.match(table, /class="fb-logo" src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/soccer\/500\/1\.png"[^>]*width="26"/);
  assert.match(table, /Tottenham Hotspur/);
  assert.match(table, /class="fb-shield"[^>]*width="26"/);
  assert.doesNotMatch(table, /src="N\/A"/);

  const hub = {id:'sensor.football_hub_standings', state:'3', attrs:{table:[
    {rank:1, team:'Harbour City', logo:logo(2), played:14, points:31},
    {rank:2, team:'Northfield', logo:logo(1), played:14, points:27},
    {rank:3, team:'Leeds United', team:{name:'Leeds United', logos:[{href:logo(4)}]}, played:14, points:20}]}};
  const hubCard = card([team('PRE', {team_logo:logo(1), opponent_logo:logo(2)}), hub]);
  hubCard.storage.set('aura-domu:football', JSON.stringify({crest:'logo'}));
  hubCard.c.renderFootball();
  const hubTable = tableOf(hubCard.html['#football-body']);
  assert.match(hubTable, /class="fb-logo" src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/soccer\/500\/2\.png"/);
  assert.match(hubTable, /class="fb-logo" src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/soccer\/500\/1\.png"/);
  assert.match(hubTable, /class="fb-logo" src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/soccer\/500\/4\.png"/);
});

test('Soccer Live tej samej drużyny: terminarz z `upcoming_matches` (data DD-MM-YYYY HH:MM) i wyniki z `previous_matches`', () => {
  const d = n => { const t = new Date(Date.now() + n * 864e5); const p = v => String(v).padStart(2, '0'); return `${p(t.getDate())}-${p(t.getMonth() + 1)}-${t.getFullYear()} 17:30`; };
  const sl = {id:'sensor.soccer_live_ncl_next_match', state:'Next', attrs:{team_name:'Northfield',
    upcoming_matches:[{date:d(7), home_team:'Northfield', home_abbrev:'NCL', away_team:'Tottenham Hotspur', away_abbrev:'TOT'}, {date:d(14), home_team:'Hull City', home_abbrev:'HUL', away_team:'Northfield', away_abbrev:'NCL'}],
    previous_matches:[{date:d(-1), home_team:'Chelsea', home_abbrev:'CHE', home_score:'3', away_team:'Northfield', away_abbrev:'NCL', away_score:'0'}, {date:d(-4), home_team:'Northfield', home_abbrev:'NCL', home_score:'2', away_team:'Sunderland', away_abbrev:'SUN', away_score:'1'}]}};
  const {c, html} = card([team('PRE'), sl]);
  c.renderFootball();
  const body = html['#football-body'];
  assert.match(body, /Tottenham Hotspur<\/span><span class="fb-where" title="u siebie"/);
  assert.match(body, /Hull City<\/span><span class="fb-where" title="na wyjeździe"/);
  assert.match(body, />TOT<\/text>/);
  assert.match(body, /Ostatni wynik/);
  assert.match(body, /fb-pair-mid">3 – 0</);
  assert.match(body, /<div class="fb-form"><div class="l"><b>P<\/b><small>0–3<\/small><\/div><div class="w">/);
});

test('Soccer Live: tabela z `standings_groups`, skróty z meczów, kolejka = rozegrane + 1', () => {
  const tbl = {id:'sensor.soccer_live_eng_1_standings', state:'Standings', attrs:{league_name:'Premier League', standings_groups:[{name:'2026-27', standings:[
    {rank:1, team_name:'Harbour City', points:'31', games_played:'14'}, {rank:2, team_name:'Northfield', points:'27', games_played:'14'}, {rank:3, team_name:'Tottenham Hotspur', points:'25', games_played:'14'}, {rank:4, team_name:'Leeds', points:'20', games_played:'14'}]}]}};
  const sl = {id:'sensor.soccer_live_ncl_next_match', state:'Next', attrs:{team_name:'Northfield', upcoming_matches:[{date:'01-01-2099 15:00', home_team:'Northfield', home_abbrev:'NCL', away_team:'Tottenham Hotspur', away_abbrev:'TOT'}], previous_matches:[]}};
  const {c, html} = card([team('PRE'), tbl, sl]);
  c.renderFootball();
  const body = html['#football-body'];
  assert.equal((body.match(/class="fb-row(?: me)?"/g) || []).length, 3);
  assert.match(body, /fb-row me"><span class="n">2<\/span>/);
  assert.match(body, />TOT<\/text>/);
  assert.match(html['#football-pills'], /Kolejka 15/);
});

test('tabela: gdy logo się nie wczyta, w jego miejscu zostaje tarcza Aury', () => {
  const table = {id:'sensor.standings', state:'2', attrs:{table:[
    {rank:1, team:'Harbour City', logo:'/local/missing.png', played:14, points:31}, {rank:2, team:'Northfield', played:14, points:27}]}};
  const {c, html, storage} = card([team('PRE'), table]);
  storage.set('aura-domu:football', JSON.stringify({crest:'logo'}));
  c.renderFootball();
  // the picture removes itself on an error: the shield next to it shows then, and the row keeps its columns
  const cells = [...html['#football-body'].matchAll(/<span class="cr">(.*?)<\/span><span class="nm">/gs)].map(m => [m[1].includes('src="/local/missing.png"'), m[1].includes('fb-shield')]);
  assert.deepEqual(cells, [[true, true], [false, true]]);
});
