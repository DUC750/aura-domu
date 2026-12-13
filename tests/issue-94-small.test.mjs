// #94 (drobne punkty z 0.19.45): nazwa obszaru pod dodanymi kafelkami, dłuższe komunikaty na pasku, pusty pokój
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hass = () => makeHass({areas:[{id:'g', name:'Ogród'}], entities:[
  {id:'light.ilu', name:'Iluminacja', state:'on', area:'g'},
  {id:'switch.pump', name:'Pompa', state:'off', area:'g'},
]});
const render = (tab, noarea) => {
  const c = cardWith(hass(), {}); c.queue = () => {}; c.render = () => {};
  c.setPrefs(q => { q.ui = {...(q.ui || {}), tab_tiles:{[tab]:{add:['light.ilu', 'switch.pump'], ...(noarea ? {noarea:true} : {})}}}; });
  const html = {}; c.setHTML = (s, v) => { html[s] = v; }; c.$ = () => null;
  if (tab === 'security') c.renderSecurity(); else c.renderClimate(c.getModel().rooms);
  return Object.values(html).join(' ');
};

for (const tab of ['security', 'climate']) {
  test(`#94: „Ukryj nazwy obszarów” usuwa obszar spod dodanych kafelków (${tab})`, () => {
    assert.match(render(tab, false), /data-entity="light\.ilu"[\s\S]*?<small>Ogród<\/small>/);
    const hidden = render(tab, true);
    assert.match(hidden, /data-entity="light\.ilu"/);
    assert.doesNotMatch(hidden, /data-entity="(?:light\.ilu|switch\.pump)"[^]*?<small>Ogród<\/small>/);
  });
}

test('#94: dłuższy komunikat na pasku Komunikaty zawija się do 2 linii', () => {
  const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /#notices \.notice-txt b\{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;/);
});
