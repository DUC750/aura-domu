// Automatyczne wykrywanie drużyn z Soccer Live (rononline/soccerlive) i Football Hub (Adya84/ha-football-hub),
// m.in. dla polskiej Ekstraklasy bez Team Trackera i bez YAML — z deduplikacją przy wielu integracjach naraz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function card(entities, config = {}) {
  const k = loadCard(), c = new k.AuraDomu();
  c._hass = makeHass({entities}); c.config = config; c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  return {c, html, storage:k.storage};
}

const future = hours => new Date(Date.now() + hours * 36e5).toISOString();
const past = days => new Date(Date.now() - days * 864e5).toISOString();

test('Soccer Live bez Team Trackera (Ekstraklasa): mecz, kolejka, terminarz, forma, tabela i Ustawienia → Sport', () => {
  const slLegia = {
    id: 'sensor.soccerlive_next_ekstraklasa_legia_warszawa',
    name: 'Legia Warszawa',
    state: 'Next match: Legia Warszawa vs Lech Poznań',
    attrs: {
      provider: 'api_football',
      team_name: 'Legia Warszawa',
      team_logo: 'https://media.api-sports.io/football/teams/339.png',
      league_info: [{name: 'Ekstraklasa'}],
      next_match: {
        state: 'pre',
        date: future(4),
        home_team: 'Legia Warszawa',
        home_abbrev: 'LEG',
        away_team: 'Lech Poznań',
        away_abbrev: 'LPO',
        venue: 'Stadion Wojska Polskiego',
        league_name: 'Ekstraklasa',
        week_number: 18,
      },
      next_match_datetime_iso: future(4),
      next_match_status: 'pre',
      next_match_week: 18,
      upcoming_matches: [
        {date: future(168), state: 'pre', home_team: 'Raków Częstochowa', home_abbrev: 'RAK', away_team: 'Legia Warszawa', away_abbrev: 'LEG', league_name: 'Ekstraklasa'},
      ],
      previous_matches: [
        {date: past(5), state: 'post', home_team: 'Legia Warszawa', home_abbrev: 'LEG', home_score: 2, away_team: 'Jagiellonia Białystok', away_abbrev: 'JAG', away_score: 0, league_name: 'Ekstraklasa'},
        {date: past(12), state: 'post', home_team: 'Pogoń Szczecin', home_abbrev: 'POG', home_score: 1, away_team: 'Legia Warszawa', away_abbrev: 'LEG', away_score: 1, league_name: 'Ekstraklasa'},
      ],
    },
  };
  const slTable = {
    id: 'sensor.soccerlive_standings_ekstraklasa',
    name: 'Ekstraklasa Standings',
    state: 'Standings',
    attrs: {
      league_name: 'Ekstraklasa',
      standings_groups: [{name: 'Ekstraklasa', standings: [
        {rank: 1, team_name: 'Lech Poznań', points: 38, games_played: 17},
        {rank: 2, team_name: 'Legia Warszawa', points: 35, games_played: 17},
        {rank: 3, team_name: 'Raków Częstochowa', points: 33, games_played: 17},
      ]}],
    },
  };
  // dodatkowy czujnik "all matches" z Soccer Live nie może tworzyć duplikatu
  const slAll = {
    id: 'sensor.soccerlive_all_ekstraklasa_legia_warszawa',
    name: 'Legia All Matches',
    state: '18 matches',
    attrs: {team_name: 'Legia Warszawa', matches: [], total_matches: 18},
  };

  const {c, html} = card([slLegia, slTable, slAll]);
  assert.equal(c.tabAvailable('football'), true);
  assert.equal(c.footballTeams().length, 1);
  assert.equal(c.footballTeams()[0].id, slLegia.id);

  c.renderFootball();
  const body = html['#football-body'];
  assert.match(html['#football-pills'], /Ekstraklasa/);
  assert.match(html['#football-pills'], /Kolejka 18/);
  assert.match(body, /Legia Warszawa – Lech Poznań/);
  assert.match(body, /Stadion Wojska Polskiego/);
  assert.match(body, /Raków Częstochowa/);
  assert.match(body, /Ostatni wynik/);
  assert.match(body, /fb-pair-mid">2 – 0</);
  assert.match(body, /<div class="fb-form"><div class="w"><b>W<\/b><small>2–0<\/small><\/div><div class="d"><b>R<\/b><small>1–1<\/small><\/div><\/div>/);
  assert.match(body, /fb-row me"><span class="n">2<\/span>/);
  assert.match(c.footballHomeCard(), /LEG – LPO/);
  assert.match(c.sportTile(), /Wykryte automatycznie z: Soccer Live/);
});

test('Soccer Live na żywo (wyjazd): wynik z perspektywy gospodarza po lewej, minuta i tryb bez spoilerów', () => {
  const slLive = {
    id: 'sensor.soccerlive_next_ekstraklasa_legia',
    name: 'Legia',
    state: '1 - 2 (67\')',
    attrs: {
      team_name: 'Legia Warszawa',
      next_match: {
        state: 'in',
        date: past(0.05),
        home_team: 'Lech Poznań',
        home_abbrev: 'LPO',
        home_score: 1,
        away_team: 'Legia Warszawa',
        away_abbrev: 'LEG',
        away_score: 2,
        clock: "67'",
        league_name: 'Ekstraklasa',
      },
      upcoming_matches: [],
      previous_matches: [],
    },
  };
  const {c, html, storage} = card([slLive]);
  c.renderFootball();
  assert.match(html['#football-body'], /fb-big">1 – 2</);
  assert.match(html['#football-body'], /67&#39;/);
  assert.match(c.footballChip(), /Na żywo · LEG – LPO 2:1 · 67'/);
  storage.set('aura-domu:football', JSON.stringify({spoil: true}));
  c.renderFootball();
  assert.doesNotMatch(html['#football-body'], /1 – 2/);
  assert.doesNotMatch(c.footballChip(), /2:1/);
});

test('Team Tracker + Soccer Live: ten sam klub nie dubluje się, a inny klub (Ekstraklasa) dochodzi obok', () => {
  const ttArsenal = {
    id: 'sensor.team_tracker_ars',
    name: 'Arsenal',
    state: 'PRE',
    attrs: {
      sport: 'soccer', league: 'EPL', league_name: 'Premier League',
      team_name: 'Arsenal', team_abbr: 'ARS', opponent_name: 'Chelsea', opponent_abbr: 'CHE',
      team_homeaway: 'home', date: future(5),
    },
  };
  const slArsenal = {
    id: 'sensor.soccerlive_next_epl_arsenal',
    name: 'Arsenal SL',
    state: 'Next',
    attrs: {team_name: 'Arsenal', upcoming_matches: [], previous_matches: []},
  };
  const slLegia = {
    id: 'sensor.soccerlive_next_ekstraklasa_legia',
    name: 'Legia SL',
    state: 'Next',
    attrs: {
      team_name: 'Legia Warszawa',
      next_match: {state: 'pre', date: future(8), home_team: 'Legia Warszawa', home_abbrev: 'LEG', away_team: 'Cracovia', away_abbrev: 'CRA', league_name: 'Ekstraklasa'},
      upcoming_matches: [],
      previous_matches: [],
    },
  };
  const {c} = card([ttArsenal, slArsenal, slLegia]);
  const ids = c.footballTeams().map(r => r.id);
  assert.equal(ids.length, 2);
  assert.ok(ids.includes('sensor.team_tracker_ars'));
  assert.ok(ids.includes('sensor.soccerlive_next_ekstraklasa_legia'));
  assert.ok(!ids.includes('sensor.soccerlive_next_epl_arsenal'));
  const tile = c.sportTile();
  assert.match(tile, /Premier League/);
  assert.match(tile, /Ekstraklasa/);
});

test('Football Hub (Favourite Clubs): łączy 3 czujniki klubu w jeden wpis, przełącza na mecz na żywo i dopasowuje tabelę', () => {
  const nextData = {
    fixture: {date: future(6), status: {short: 'NS'}, venue: {name: 'Enea Stadion'}},
    league: {name: 'Ekstraklasa', round: 'Regular Season - 19'},
    teams: {home: {name: 'Lech Poznań', logo: ''}, away: {name: 'Widzew Łódź', logo: ''}},
    goals: {home: null, away: null},
  };
  const lastData = {
    fixture: {date: past(4), status: {short: 'FT'}, venue: {name: 'Stadion Miejski'}},
    league: {name: 'Ekstraklasa', round: 'Regular Season - 18'},
    teams: {home: {name: 'Jagiellonia Białystok', logo: ''}, away: {name: 'Lech Poznań', logo: ''}},
    goals: {home: 1, away: 3},
  };
  const liveData = {
    fixture: {date: past(0.05), status: {short: '2H', elapsed: 52}, venue: {name: 'Enea Stadion'}},
    league: {name: 'Ekstraklasa', round: 'Regular Season - 19'},
    teams: {home: {name: 'Lech Poznań', logo: ''}, away: {name: 'Widzew Łódź', logo: ''}},
    goals: {home: 2, away: 0},
  };
  const baseEntities = [
    {id: 'sensor.football_hub_favourite_pol_ekstraklasa_lech_poznan_live_match', name: 'Lech Live', state: 'No live match', attrs: {club: 'Lech Poznań', competition: 'Ekstraklasa', competition_key: 'pol_ekstraklasa', data: null}},
    {id: 'sensor.football_hub_favourite_pol_ekstraklasa_lech_poznan_next_fixture', name: 'Lech Next', state: 'Lech Poznań v Widzew Łódź', attrs: {club: 'Lech Poznań', competition: 'Ekstraklasa', competition_key: 'pol_ekstraklasa', kickoff: nextData.fixture.date, data: nextData}},
    {id: 'sensor.football_hub_favourite_pol_ekstraklasa_lech_poznan_last_result', name: 'Lech Last', state: 'Jagiellonia 1–3 Lech Poznań', attrs: {club: 'Lech Poznań', competition: 'Ekstraklasa', competition_key: 'pol_ekstraklasa', data: lastData}},
    {id: 'sensor.football_hub_other_standings', name: 'Other Table', state: '2', attrs: {table: [{rank: 1, team: 'Arsenal', played: 18, points: 40}, {rank: 2, team: 'Chelsea', played: 18, points: 35}]}},
    {id: 'sensor.football_hub_standings', name: 'Standings', state: '3', attrs: {table: [{rank: 1, team: 'Lech Poznań', played: 18, points: 41}, {rank: 2, team: 'Raków Częstochowa', played: 18, points: 37}, {rank: 3, team: 'Legia Warszawa', played: 18, points: 35}]}},
  ];

  // przed meczem: jeden wpis, ostatni wynik z last_result, trafiona właściwa tabela (z Lechem)
  const {c, html} = card(baseEntities);
  assert.equal(c.tabAvailable('football'), true);
  assert.equal(c.footballTeams().length, 1);
  c.renderFootball();
  assert.match(html['#football-pills'], /Ekstraklasa/);
  assert.match(html['#football-pills'], /Kolejka 19/);
  assert.match(html['#football-body'], /Lech Poznań – Widzew Łódź/);
  assert.match(html['#football-body'], /Enea Stadion/);
  assert.match(html['#football-body'], /fb-pair-mid">1 – 3</);
  assert.match(html['#football-body'], /fb-row me"><span class="n">1<\/span>/);
  assert.match(c.sportTile(), /Wykryte automatycznie z: Football Hub/);

  // w trakcie meczu: przełącza się automatycznie na live_match z minutą 52'
  const liveEntities = baseEntities.map(e => e.id.endsWith('_live_match') ? {...e, state: 'Lech Poznań 2–0 Widzew Łódź', attrs: {...e.attrs, data: liveData}} : e);
  const liveCard = card(liveEntities);
  liveCard.c.renderFootball();
  assert.match(liveCard.html['#football-body'], /fb-big">2 – 0</);
  assert.match(liveCard.html['#football-body'], /52&#39;/);
});

test('Football Hub (pojedynczy My Club): wykrywany z club_fixtures i club_results bez Favourite Clubs', () => {
  const entities = [
    {
      id: 'sensor.football_hub_fixtures',
      name: 'Fixtures',
      state: '2',
      attrs: {
        club: 'Raków Częstochowa',
        club_fixtures: [
          {home_team: 'Raków Częstochowa', away_team: 'Górnik Zabrze', kickoff: future(10), status_short: 'NS', league: 'Ekstraklasa', round: 'Regular Season - 20', stadium: 'Miejski Stadion Piłkarski Raków'},
          {home_team: 'Pogoń Szczecin', away_team: 'Raków Częstochowa', kickoff: future(178), status_short: 'NS', league: 'Ekstraklasa', round: 'Regular Season - 21'},
        ],
      },
    },
    {
      id: 'sensor.football_hub_results',
      name: 'Results',
      state: '1',
      attrs: {
        club: 'Raków Częstochowa',
        club_results: [
          {home_team: 'Raków Częstochowa', away_team: 'Śląsk Wrocław', home_goals: 2, away_goals: 1, kickoff: past(6), status_short: 'FT', league: 'Ekstraklasa'},
        ],
      },
    },
  ];
  const {c, html} = card(entities);
  assert.equal(c.tabAvailable('football'), true);
  assert.equal(c.footballTeams().length, 1);
  c.renderFootball();
  assert.match(html['#football-body'], /Raków Częstochowa – Górnik Zabrze/);
  assert.match(html['#football-body'], /Pogoń Szczecin/);
  assert.match(html['#football-body'], /fb-pair-mid">2 – 1</);
});
