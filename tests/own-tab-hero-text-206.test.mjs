import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup() {
  const hass = makeHass({language:'en', entities:[{id:'switch.pump', name:'Pump', state:'on'}]});
  const card = cardWith(hass, {}), html = {}, calls = [];
  card.queue = () => {};
  card.toast = () => {};
  card.navigate = () => {};
  card.setHTML = (selector, value) => {
    if (card.signatures[selector] === value) return;
    card.signatures[selector] = value;
    html[selector] = value;
    calls.push(selector);
  };
  const dlg = {open:false, showModal() { this.open = true; }, close() { this.open = false; }};
  const fields = {};
  card.$ = selector => selector === '.aura-dialog' ? dlg : fields[selector] ?? null;
  const click = (act, val) => card.click({target:{closest:() => ({dataset:{act,val}, setAttribute(){}})}});
  return {card,hass,html,calls,fields,click};
}

test('old and new tabs default to Auto, with the summary following HA state changes', () => {
  const {card,hass,html,click} = setup();
  card.ownSave(p => { p.own.own1 = {hero:'rooms',tiles:{add:['switch.pump']}}; });
  click('own-tab-new');
  assert.match(html['.aura-dialog'], /data-act="ed-owntab-herotext" data-val="auto" aria-pressed="true"/);
  assert.doesNotMatch(html['.aura-dialog'], /class="ed-input own-hero-text"/);
  card.editorAction('ed-owntab-save');
  assert.equal(card.ownTabs().own2.hero_text_mode, undefined);
  card.renderOwnTab('own2');
  assert.match(html['#own2-scene-copy'], />Now<.*?Tiles: 0/s);

  card.renderOwnTab('own1');
  assert.match(html['#own1-scene-copy'], />Now<.*?1 of 1/s);
  card.hass = {...hass,states:{'switch.pump':{...hass.states['switch.pump'],state:'off'}}};
  card.renderOwnTab('own1');
  assert.match(html['#own1-scene-copy'], />Now<.*?0 of 1/s);
});

test('custom text is escaped, survives a picture change, and image-only mode has no copy slot', () => {
  const {card,html,calls} = setup();
  card.ownSave(p => { p.own.own1 = {hero:'/local/garden.png',hero_text_mode:'custom',hero_text:'<b>Oil & gas</b>',tiles:{add:['switch.pump']}}; });
  card.renderOwnTab('own1');
  assert.equal(html['#own1-scene-copy'], '<strong class="page-scene-value">&lt;b&gt;Oil &amp; gas&lt;/b&gt;</strong>');
  assert.match(html['#own1-body'], /switch\.pump/);
  card.ownSave(p => { p.own.own1 = {...p.own.own1,hero:'/local/garden-2.png',hero_dark:'asis'}; });
  calls.length = 0;
  card.renderOwnTab('own1');
  assert.ok(calls.includes('#own1-scene-copy'), 'the unchanged text is rendered into the new picture header');
  assert.match(html['#own1-hero'], /own-hero-asis" src="\/local\/garden-2\.png"/);
  card.ownSave(p => { p.own.own1.hero_text_mode = 'none'; });
  card.renderOwnTab('own1');
  assert.match(html['#own1-hero'], /own-hero-image-only.*garden-2\.png/);
  assert.doesNotMatch(html['#own1-hero'], /wx-copy/);
  card.ownSave(p => { p.own.own1.hero_text_mode = 'custom'; p.own.own1.hero_text = '   '; });
  card.renderOwnTab('own1');
  assert.match(html['#own1-hero'], /own-hero-image-only/);
  assert.equal(card.signatures['#own1-scene-copy'], undefined);
});

test('the editor keeps draft text across mode, icon, image and dark-mode changes', () => {
  const {card,html,fields,click} = setup();
  card.ownSave(p => { p.own.own1 = {hero:'rooms',tiles:{add:['switch.pump']}}; });
  click('own-tab-edit','own1');
  card.editorAction('ed-owntab-herotext','custom');
  assert.match(html['.aura-dialog'], /class="ed-input own-hero-text" maxlength="80"/);
  fields['.own-hero-text'] = {value:'Oil & gas "today"'};
  card.editorAction('ed-owntab-herotext','none');
  delete fields['.own-hero-text'];
  assert.doesNotMatch(html['.aura-dialog'], /class="ed-input own-hero-text"/);
  card.editorAction('ed-owntab-herotext','auto');
  card.editorAction('ed-owntab-hero','none');
  assert.doesNotMatch(html['.aura-dialog'], /ed-owntab-herotext/);
  fields['.own-hero-img'] = {value:'/local/garden.png'};
  card.editorAction('ed-owntab-heroimg');
  card.editorAction('ed-owntab-icon','tree');
  card.editorAction('ed-owntab-herodark','asis');
  card.editorAction('ed-owntab-herotext','custom');
  assert.match(html['.aura-dialog'], /value="Oil &amp; gas &quot;today&quot;"/);
  card.editorAction('ed-owntab-save');
  click('own-tab-edit','own1');
  assert.match(html['.aura-dialog'], /data-val="custom" aria-pressed="true"/);
  assert.match(html['.aura-dialog'], /value="Oil &amp; gas &quot;today&quot;"/);
  assert.equal(card.ownTabs().own1.hero_dark,'asis');
  assert.equal(card.ownTabs().own1.hero,'/local/garden.png');
  assert.equal(card.ownTabs().own1.icon,'tree');
  assert.equal(card.ownTabs().own1.tiles.add[0],'switch.pump');
});

test('account save and backup preserve the text, and old or invalid settings fall back to Auto', async () => {
  const {card,hass} = setup(), {card:restored} = setup();
  let written;
  hass.callWS = async msg => {
    if (msg.type === 'frontend/set_user_data') written = msg.value;
    return {};
  };
  card.ownSave(p => {
    p.own.own1 = {hero:'rooms',hero_text_mode:'custom',hero_text:' x'.repeat(90)};
    p.own.own2 = {hero:'rooms',hero_text_mode:['none'],hero_text:{value:'bad'}};
    p.own.own3 = {hero:'rooms',hero_text_mode:'bad',hero_text:'x'.repeat(79) + '😀'};
  });
  assert.equal(card.ownTabs().own1.hero_text.length,79);
  assert.equal(card.ownTabs().own2.hero_text_mode,undefined);
  assert.equal(card.ownTabs().own2.hero_text,undefined);
  assert.equal(card.ownTabs().own3.hero_text_mode,undefined);
  assert.equal(card.ownTabs().own3.hero_text,'x'.repeat(79));
  await card.savePrefs();
  assert.equal(written.own.own1.hero_text_mode,'custom');
  assert.equal(written.own.own1.hero_text,card.ownTabs().own1.hero_text);
  assert.ok(restored.importPrefs(card.backupText()));
  assert.equal(restored.ownTabs().own1.hero_text_mode,'custom');
  assert.equal(restored.ownTabs().own1.hero_text,written.own.own1.hero_text);
  assert.ok(restored.importPrefs('{"own":{"own1":{"hero":"rooms"}}}'));
  assert.equal(restored.ownTabs().own1.hero_text_mode,undefined);
  assert.equal(restored.ownTabs().own1.hero_text,undefined);
  await restored.savePrefs();
});
