// #495: the "Open all / 50% / Close all" bar of the Blinds tab can be hidden
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (cfg = {},extra = {}) => {
  const c = cardWith(makeHass({language:'en',areas:[{id:'k',name:'Kitchen'}],entities:[
    {id:'cover.a',name:'Left blind',area:'k',state:'open',attrs:{device_class:'blind',current_position:50,supported_features:15}}]}),cfg,extra);
  const html = {}, own = c.setHTML;
  c.setHTML = (sel,value) => { html[sel] = value; };
  return {c,body:()=>{ c.renderCovers(); return html['#covers-body']; },own};
};
const all = /data-act="covers" data-cmd="open_cover"/;

test('the bar shows as before and the switch in Customise hides it, the tiles stay', () => {
  const storage = new Map(), {c,body} = setup({},{storage});
  assert.match(body(),all);
  c.tabEdit = 'covers';
  assert.match(body(),/data-act="tab-covers-bar" aria-pressed="true"/);
  c.tabEdit = null;
  c.editTabTile('covers','nobar');
  assert.doesNotMatch(body(),all);
  assert.match(body(),/data-id="cover.a"/);
  assert.equal(setup({},{storage}).c.coversBarOn(),false,'kept after a reload');
  c.editTabTile('covers','add','cover.a');
  assert.equal(c.coversBarOn(),false,'other changes on the tab keep it hidden');
  c.editTabTile('covers','nobar');
  assert.match(body(),all);
});

test('covers_bar: false hides it for everyone and leaves no switch', () => {
  const {c,body} = setup({covers_bar:false});
  assert.doesNotMatch(body(),all);
  c.tabEdit = 'covers';
  assert.doesNotMatch(body(),/tab-covers-bar/);
});
