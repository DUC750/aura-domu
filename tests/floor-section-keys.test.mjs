import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function setup(t, config = {}) {
  const c = cardWith(makeHass({
    floors:{ground:{floor_id:'ground',name:'Ground',level:0},upper:{floor_id:'upper',name:'Upper',level:1}},
    areas:[{id:'living',name:'Living',floor:'ground'},{id:'bedroom',name:'Bedroom',floor:'upper'}],
    entities:['living','bedroom'].map(area=>({
      id:`cover.${area}`,name:`Blind ${area}`,area,state:'closed',
      attrs:{device_class:'shade',supported_features:3},
    })),
  }),config);
  c.queue = c.renderPageScene = () => {};
  const html = {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  const rendered = tab => {
    c.tabEdit = tab;
    if (tab === 'rooms') return c.floorGroups(c.getModel().rooms).html;
    c.renderCovers();
    return html['#covers-body'];
  };
  const keys = tab => [...rendered(tab).matchAll(/data-act="section-up" data-val="([^"]+)"/g)].map(m=>m[1]);
  const floors = next => { c.hass = {...c._hass,floors:next}; };
  t.after(() => clearTimeout(c.prefsTimer));
  return {c,rendered,keys,floors};
}

for (const tab of ['rooms','covers']) {
  test(`${tab}: legacy order resolves, then saving stable keys survives registry changes`, t => {
    const {c,keys,floors,rendered} = setup(t), pref = `sections_${tab}`;
    c.setPrefs(q=>{ q.ui[pref] = ['floor:Upper','floor:Ground']; });
    assert.deepEqual(keys(tab),['floor-id:upper','floor-id:ground']);
    assert.equal(c.uiPrefs()[pref][0],'floor:Upper');
    c.moveSection(tab,'floor-id:ground',-1,keys(tab));
    c.moveSection(tab,'floor-id:upper',-1,keys(tab));
    assert.deepEqual([...c.uiPrefs()[pref]],['floor-id:upper','floor-id:ground']);

    const old = c._hass.floors, upper = {...old.upper,name:'Upstairs'};
    floors({ground:old.ground});
    assert.ok(!keys(tab).includes('floor-id:upper'));
    floors({...old,upper});
    assert.deepEqual(keys(tab),['floor-id:upper','floor-id:ground']);
    assert.match(rendered(tab),/Upstairs/);

    const third = makeHass({
      floors:{cellar:{floor_id:'cellar',name:'Cellar',level:-1}},
      areas:[{id:'cellar',name:'Cellar rooms',floor:'cellar'}],
      entities:[{id:'cover.cellar',area:'cellar',state:'closed',attrs:{device_class:'shade',supported_features:3}}],
    });
    c.hass = {...c._hass,areas:{...c._hass.areas,...third.areas},floors:{...c._hass.floors,...third.floors},
      entities:{...c._hass.entities,...third.entities},states:{...c._hass.states,...third.states}};
    assert.deepEqual(keys(tab),['floor-id:upper','floor-id:ground','floor-id:cellar']);
  });

  test(`${tab}: same-name floors are distinct and never claim an ambiguous legacy key`, t => {
    const {c,keys,floors,rendered} = setup(t);
    const old = c._hass.floors;
    floors({...old,ground:{...old.ground,name:'Upper'}});
    c.setPrefs(q=>{ q.ui[`sections_${tab}`] = ['floor:Upper']; });
    assert.deepEqual(keys(tab),['floor-id:ground','floor-id:upper']);
    assert.match(rendered(tab),/Upper · ground/);
    assert.match(rendered(tab),/Upper · upper/);
    c.setPrefs(q=>{ q.ui[`sections_${tab}`] = ['floor:Upper','floor-id:upper','floor-id:ground']; });
    assert.deepEqual(keys(tab),['floor-id:upper','floor-id:ground']);
  });

  test(`${tab}: YAML floor names remain independent of HA floor labels`, t => {
    const {c,keys,floors} = setup(t,{
      rooms:[{id:'living',floor:'North',covers:['cover.living']},{id:'bedroom',floor:'South',covers:['cover.bedroom']}],
    });
    c.setPrefs(q=>{ q.ui[`sections_${tab}`] = ['floor:South','floor:North']; });
    const old = c._hass.floors;
    floors({...old,upper:{...old.upper,name:'South'}});
    assert.deepEqual(keys(tab),['floor:South','floor:North']);
  });
}
