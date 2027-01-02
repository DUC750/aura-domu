// #513: an item of a list sensor in the notices bar can have a `path`; Show opens that Home Assistant page
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const setup = (notices, state = String(notices?.length ?? 0)) => {
  const c = cardWith(makeHass({language:'en', entities:[{id:'sensor.my_notices', name:'My notices', state, attrs:notices ? {notices} : {}}]}), {notices:['sensor.my_notices']});
  c.queue = () => {};
  return c;
};
const own = c => c.noticeList(c.getModel().rows).filter(n=>n.kind === 'own');
const press = (c, act, val) => {
  const button = {dataset:{act, val}, closest:sel => sel === 'button' ? button : null};
  c.click({target:button, preventDefault(){}, stopPropagation(){}});
};

test('an item with a path gets the Show button in both notice views', () => {
  const c = setup([{title:'Maintenance due', path:' /lovelace/maintenance?tab=1 '}]), list = own(c);
  assert.equal(list[0].ha, '/lovelace/maintenance?tab=1');
  assert.match(c.noticesHTML(list), /<button class="mini" data-act="notice-ha" data-val="\/lovelace\/maintenance\?tab=1">Show<\/button>/);
  assert.match(c.stageNoticesHTML(list,false), /class="mini" data-act="notice-ha" data-val="\/lovelace\/maintenance\?tab=1"/);
  // three or more notices at the top: the whole notice is the button
  const many = own(setup([1,2,3].map(n=>({title:`Notice ${n}`, path:`/lovelace/${n}`}))));
  assert.equal(c.stageNoticesHTML(many,false).match(/class="sn-hit" data-act="notice-ha"/g).length, 3);
});

test('a JSON list in the state works too, and the path is escaped', () => {
  const list = own(setup(null, '[{"title":"Recall","path":"/lovelace/a\\"b"}]'));
  assert.equal(list[0].ha, '/lovelace/a"b');
  assert.match(setup([]).noticesHTML(list), /data-val="\/lovelace\/a&quot;b"/);
});

test('without a path, or with a wrong one, the notice looks as before', () => {
  const bad = [undefined, null, '', 'lovelace/x', 'https://example.com', 'javascript:alert(1)', '/with space', 42, ['/x'], {a:1}, `/${'x'.repeat(160)}`];
  for (const path of bad) {
    const c = setup([{title:'Gate open', path}]), list = own(c);
    assert.equal(list.length, 1);
    assert.equal('ha' in list[0], false, String(path));
    assert.doesNotMatch(c.noticesHTML(list) + c.stageNoticesHTML(list,false), /notice-ha/);
  }
  assert.equal('ha' in own(setup(['Gate open']))[0], false);
});

test('Show opens the page and closes the window with all notices; a wrong path does nothing', () => {
  const c = setup([{title:'Maintenance due', path:'/lovelace/maintenance'}]), opened = [];
  let closed = 0;
  c.openHaPage = p => { opened.push(p); };
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {close(){ closed++; }} : $(sel);
  press(c, 'notice-ha', '/lovelace/maintenance');
  assert.deepEqual(opened, ['/lovelace/maintenance']); assert.equal(closed, 0);
  c.editing = {type:'notices'};
  press(c, 'notice-ha', '/config/updates');
  assert.deepEqual(opened, ['/lovelace/maintenance', '/config/updates']); assert.equal(closed, 1);
  press(c, 'notice-ha', 'https://example.com');
  assert.equal(opened.length, 2);
});

test('a hidden notice stays hidden when only its path changes', () => {
  const c = setup([{title:'Maintenance due', path:'/lovelace/a'}]);
  c.dismissNotice(own(c)[0].key);
  const s = c._hass.states['sensor.my_notices'];
  c._hass.states['sensor.my_notices'] = {...s, attributes:{notices:[{title:'Maintenance due', path:'/lovelace/b'}]}};
  c.invalidate();
  assert.deepEqual(plain(own(c)), []);
});
