import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const url = new URL('../demo/index.html', import.meta.url);
const html = readFileSync(url, 'utf8');
const source = html.slice(html.indexOf('const now ='), html.indexOf('const el = document.createElement'));
const {build, demoLabels} = runInNewContext(source + '\n({build, demoLabels})', {
  window: {}, q: new URLSearchParams('heat_pump&own_notices&split_power&alarms&bins_today&boiler_control'),
  fetch: async path => ({json: () => JSON.parse(readFileSync(new URL(path, url), 'utf8'))}),
});

test('demo translates German scenes, rooms and power without changing entity IDs', async () => {
  const {S, config} = build('de', await demoLabels('de'));
  assert.deepEqual(['scene.wieczor', 'scene.dobranoc', 'scene.wyjscie', 'sensor.dom_moc'].map(id => S[id].attributes.friendly_name),
    ['Abend', 'Gute Nacht', 'Abwesend', 'Stromverbrauch']);
  assert.equal(config.rooms[0].name, 'Wohnzimmer');
  assert.equal(config.rooms[3].name, 'Kinderzimmer');
});

test('demo keeps Polish and falls back to English for missing files and labels', async () => {
  assert.equal(build('pl', {}).S['scene.wieczor'].attributes.friendly_name, 'Wieczór');
  assert.equal(build('de', await demoLabels('missing')).config.rooms[0].name, 'Living room');
  assert.equal(build('de', {Salon: 'Wohnzimmer'}).S['scene.wieczor'].attributes.friendly_name, 'Evening');
});

test('all demo locales keep the same entities and identify blinds independently of their names', async () => {
  const ids = Object.keys(build('en', {}).S);
  const keys = Object.keys(JSON.parse(readFileSync(new URL('../i18n/de.json', url))).demo).sort();
  for (const file of readdirSync(new URL('../i18n/', url)).filter(f => /^[a-z]{2}\.json$/.test(f))) {
    const {demo} = JSON.parse(readFileSync(new URL('../i18n/' + file, url)));
    assert.deepEqual(Object.keys(demo).sort(), keys, file);
    assert.ok(Object.values(demo).every(value => value.trim()), file);
    const lang = file.slice(0, 2);
    const {S} = build(lang, await demoLabels(lang));
    assert.deepEqual(Object.keys(S), ids, lang);
    assert.equal(Object.values(S).filter(s => s.attributes.device_class === 'blind').length, 4, lang);
  }
});
