import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('Home and Security name the tile reset separately from the account section-order reset', t => {
  const {AuraDomu,storage} = loadCard();
  const c = new AuraDomu();
  c.config = {security_page:{cameras:['camera.front']}};
  c._hass = makeHass({language:'en',entities:[{id:'camera.front',name:'Front',state:'idle'}]});
  c.queue = () => {};
  c.applyLang();
  t.after(() => clearTimeout(c.prefsTimer));
  const html = {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  const homePrefs = {order:['lights'],on:{lights:false}};
  const securityPrefs = {order:['locks','windows'],off:{locks:true}};
  storage.set('aura-domu:cards',JSON.stringify(homePrefs));
  storage.set('aura-domu:secsections',JSON.stringify(securityPrefs));
  c.setPrefs(q=>{
    q.ui.tab_tiles = {home:{show:['lights']},security:{hide:['cam:camera.front']}};
    q.ui.sections_security = ['windows','locks'];
  });
  assert.match(c.tabEditTools('home'), /data-act="tab-reset" data-val="home">[^]*?Reset tile layout<\/button>/);
  c.secEdit = true;
  c.ui.page = 'security';
  c.renderSecurity();
  assert.match(html['#security-body'], /data-act="tab-reset" data-val="security">[^]*?Reset tile layout<\/button>/);
  assert.match(html['#security-body'], /data-act="section-reset" data-val="security">[^]*?Reset section order<\/button>/);

  c.editTabTile('home','reset');
  c.editTabTile('security','reset');
  assert.equal(c.uiPrefs().tab_tiles,undefined);
  assert.deepEqual([...c.uiPrefs().sections_security],['windows','locks']);
  c.moveSection('security',null,0);
  assert.equal(c.uiPrefs().sections_security,undefined);
  assert.deepEqual(JSON.parse(storage.get('aura-domu:cards')),homePrefs);
  assert.deepEqual(JSON.parse(storage.get('aura-domu:secsections')),securityPrefs);
});
