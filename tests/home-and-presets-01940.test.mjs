import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#149: scena Domu z prognozą daje szerszą lewą kolumnę na pigułki mediów obok siebie', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  assert.match(css, /\.stage:is\(\[data-forecast\],\[data-notices\]\)\{grid-template-columns:minmax\(275px,1\.12fr\) var\(--stage-slot-width,auto\) minmax\(210px,\.78fr\)/);
  assert.match(css, /#summary\{display:flex;flex-wrap:wrap;gap:7px;margin-top:13px;width:100%/);
});

test('#147: kolor kuli używa ustawienia temperatury domu (Jeden pokój / Wybrane / bez lodówki < 10 °C)', () => {
  const hass = makeHass({
    areas: [
      {id:'salon', name:'Salon'},
      {id:'kuchnia', name:'Kuchnia'},
      {id:'stodola', name:'Stodoła'},
    ],
    entities: [
      {id:'sensor.t_salon', name:'Temp Salon', area:'salon', state:'21.2', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
      {id:'sensor.t_kuchnia', name:'Lodówka', area:'kuchnia', state:'4.0', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
      {id:'sensor.t_stodola', name:'Stodoła', area:'stodola', state:'13.0', attrs:{device_class:'temperature', unit_of_measurement:'°C'}},
    ],
  });
  const c = cardWith(hass, {});
  const runOverview = () => {
    const m = c.getModel();
    c.overview(m.rows, m.rooms.filter(r => r.id !== '__unassigned'));
    return c.snapshot.hue;
  };

  // domyślnie (auto): czujnik 4 °C pominięty dla koloru kuli, średnia z 21.2 i 13.0 (~17.1 °C)
  const hueAuto = runOverview();
  assert.ok(hueAuto > 235, `hue auto bez lodówki 4°C powinno być > 235 (jest ${hueAuto})`);

  // Jeden pokój = Salon (21.2 °C): ciepły odcień (~362 % 360 = 2 lub ~350–25)
  c.setPrefs(p => { p.rooms['@climate'] = {mode:'room', room:'salon'}; });
  const hueLiving = runOverview();
  const warm = hueLiving >= 340 || hueLiving <= 35;
  assert.ok(warm, `hue dla Salonu 21.2°C powinno być ciepłe (jest ${hueLiving})`);

  // Wybrane pokoje z wykluczeniem Stodoły i Kuchni: ten sam ciepły kolor co Salon
  c.setPrefs(p => {
    p.rooms['@climate'] = {mode:'selected'};
    p.rooms.kuchnia = {avg:false};
    p.rooms.stodola = {avg:false};
  });
  assert.equal(runOverview(), hueLiving);
});

test('#124: kafelek Energia na Domu pokazuje moc magazynu, pojemność kWh i pasek naładowania', () => {
  const hass = makeHass({
    entities: [
      {id:'sensor.grid_w', name:'Sieć', state:'120', attrs:{device_class:'power', unit_of_measurement:'W'}},
      {id:'sensor.bat_soc', name:'Magazyn SOC', state:'66', attrs:{device_class:'battery', unit_of_measurement:'%'}},
      {id:'sensor.bat_w', name:'Magazyn moc', state:'465', attrs:{device_class:'power', unit_of_measurement:'W'}},
      {id:'sensor.bat_cap', name:'Pojemność', state:'10.24', attrs:{unit_of_measurement:'kWh'}},
    ],
  });
  const c = cardWith(hass, {
    energy_page: {
      grid_power: 'sensor.grid_w',
      battery_power: 'sensor.bat_w',
      battery_soc: 'sensor.bat_soc',
      battery_capacity: 10.24,
    },
  });
  c.energyPrefs = {energy_sources:[{type:'battery', stat_energy_from:'s.bd', stat_energy_to:'s.bc', stat_rate:'sensor.bat_w', stat_soc:'sensor.bat_soc', capacity:10.24}], device_consumption:[]};
  c.invalidate();
  const m = c.getModel();
  const html = c.overview(m.rows, m.rooms);
  assert.match(html, /class="home-bat" style="--bat:66\.0%;--bat-c:var\(--good\)"/);
  assert.match(html, /magazyn 66%/);
  assert.match(html, /6[.,]8 \/ 10[.,]2 kWh/);
  assert.match(html, /465 W · rozładowanie/);
  assert.match(html, /class="home-bat-bar"/);
});

test('#93: kafelki termostatów pokazują przyciski preset_modes i wysyłają climate.set_preset_mode', async () => {
  const calls = [];
  const hass = makeHass({
    entities: [
      {
        id:'climate.sypialnia',
        name:'Sypialnia',
        state:'heat',
        attrs:{
          current_temperature:20.5,
          temperature:21,
          hvac_modes:['heat','off'],
          preset_modes:['none','frost','eco','comfort','boost'],
          preset_mode:'eco',
          supported_features:17,
        },
      },
      {
        id:'climate.prosty',
        name:'Prosty',
        state:'heat',
        attrs:{current_temperature:20, temperature:21, hvac_modes:['heat','off'], supported_features:1},
      },
    ],
  });
  hass.callService = async (d, s, data) => { calls.push({d, s, data}); };
  const c = cardWith(hass, {});
  c.queue = () => {};

  const vtHtml = c.climateCard({entity:'climate.sypialnia'});
  assert.match(vtHtml, /class="modes preset-modes"/);
  assert.match(vtHtml, /data-act="preset" data-val="comfort"[^>]*>[\s\S]*?Komfort/);
  assert.match(vtHtml, /data-act="preset" data-val="frost"[^>]*>[\s\S]*?Przeciwmrozowy/);
  assert.match(vtHtml, /data-act="preset" data-val="eco"[^>]*aria-pressed="true" disabled/);
  // Versatile Thermostat: „boost” to Boost (nie „Turbo” z klimatyzacji), „none” to tryb ręczny (nie „Normalny”)
  assert.match(vtHtml, /data-act="preset" data-val="boost"[^>]*>[\s\S]*?Boost<\/button>/);
  assert.match(vtHtml, /data-act="preset" data-val="none"[^>]*>[\s\S]*?Ręcznie<\/button>/);
  assert.doesNotMatch(vtHtml, /Turbo|Normalny/);

  // zwykły termostat bez preset_modes nie dostaje rzędu presetów
  assert.doesNotMatch(c.climateCard({entity:'climate.prosty'}), /preset-modes/);

  // kliknięcie przycisku wywołuje climate.set_preset_mode
  const btn = {dataset:{act:'preset', id:'climate.sypialnia', val:'boost'}, closest: sel => sel === 'button' ? btn : null};
  c.click({target:btn, preventDefault(){}, stopPropagation(){}});
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{d:'climate', s:'set_preset_mode', data:{entity_id:'climate.sypialnia', preset_mode:'boost'}}]);
});
