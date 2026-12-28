import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const url = new URL('../demo/index.html', import.meta.url);
const html = readFileSync(url, 'utf8');
const source = html.slice(html.indexOf('const now ='), html.indexOf('const el = document.createElement'));
const {build, demoLabels} = runInNewContext(source + '\n({build, demoLabels})', {
  URL, location:{href:'https://example.test/nested/demo/'}, window: {}, q: new URLSearchParams('heat_pump&own_notices&split_power&alarms&bins_today&boiler_control'),
  fetch: async path => ({json: () => JSON.parse(readFileSync(new URL(path, url), 'utf8'))}),
});

test('demo translates German scenes, rooms and power without changing entity IDs', async () => {
  const {S, config} = build('de', await demoLabels('de'));
  assert.deepEqual(['scene.wieczor', 'scene.dobranoc', 'scene.wyjscie', 'sensor.dom_moc'].map(id => S[id].attributes.friendly_name),
    ['Abend', 'Gute Nacht', 'Abwesend', 'Stromverbrauch']);
  assert.equal(config.rooms[0].name, 'Wohnzimmer');
  assert.equal(S['camera.wejscie'].attributes.entity_picture,'/nested/demo/cam-entrance.svg');
  assert.equal(S['camera.salon'].attributes.entity_picture,'/nested/demo/cam-living.svg');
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

function demoPage() {
  const requests = [];
  let button;
  const el = {
    lang:'de', isConnected:true, setConfig(config) { this.config = config; },
    $:selector=>selector === '#connection' ? {after:b=>{ button = b; }} : button,
    pickOptions:()=>({title:'Language',options:[['de','Deutsch'],['fr','Français']]}),
  };
  const document = {documentElement:{},createElement:()=>({dataset:{},setAttribute(){}})};
  const script = html.slice(html.indexOf('let data,'),html.indexOf('await localize();'));
  const api = runInNewContext(script + '\n({localize, current:()=>data})', {
    el, document, hass:{}, build, demoLabels:()=>new Promise(resolve=>requests.push(resolve)),
  });
  return {requests, el, document, api, button:()=>button, switchTo(lang) { el.lang = lang; button = null; }};
}

test('late DE and FR responses cannot overwrite the latest DE demo', async () => {
  const {requests,el,document,api,button,switchTo} = demoPage();
  const first = api.localize();
  switchTo('fr');
  const french = api.localize();
  switchTo('de');
  const latest = api.localize();
  requests[2](await demoLabels('de'));
  await latest;
  const active = api.current();
  requests[1](await demoLabels('fr'));
  await french;
  requests[0]({}); // first German request failed and returned English fallback
  await first;
  assert.equal(el.config.rooms[0].name,'Wohnzimmer');
  assert.equal(el.hass.states['scene.wieczor'].attributes.friendly_name,'Abend');
  assert.equal(api.current().garden,active.garden);
  assert.equal(api.current().cal['calendar.praca'][0].summary,active.cal['calendar.praca'][0].summary);
  assert.equal(document.documentElement.lang,el.lang);
  assert.equal(button().textContent,'DE');
});

test('a language round trip between polling ticks restores the remounted header', async () => {
  const {requests,api,button,switchTo} = demoPage();
  const first = api.localize();
  requests[0](await demoLabels('de'));
  await first;
  switchTo('fr');
  switchTo('de');
  const next = api.localize();
  if (requests[1]) requests[1](await demoLabels('de'));
  await next;
  assert.equal(button()?.textContent,'DE');
});

test('demo theme can start without browser storage',()=>{
  const theme = html.slice(html.indexOf('const q ='),html.indexOf('await import('));
  for (const search of ['', '?theme=dark', '?theme=light']) {
    const classes = [];
    runInNewContext(theme,{URLSearchParams,location:{search},document:{body:{classList:{add:x=>classes.push(x)}}},
      localStorage:{getItem(){throw Error('disabled');}}});
    assert.deepEqual(classes,search === '?theme=dark' ? ['dark'] : []);
  }
});
