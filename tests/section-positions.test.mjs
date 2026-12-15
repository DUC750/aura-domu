import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = value => JSON.parse(JSON.stringify(value));
function card(t) {
  const c = cardWith(makeHass({}));
  c.queue = () => {};
  t.after(() => clearTimeout(c.prefsTimer));
  return c;
}

for (const tab of ['rooms','climate','covers','media']) {
  test(`${tab}: an absent section retains its slot when visible sections move`, t => {
    const c = card(t), id = `sections_${tab}`;
    c.setPrefs(q => { q.ui[id] = ['offline','first','second']; });
    assert.deepEqual(plain(c.sectionKeys(tab,['first','second','new'])), ['first','second','new']);
    c.moveSection(tab,'new',-1,['first','second','new']);
    assert.deepEqual(plain(c.uiPrefs()[id]), ['offline','first','new','second']);
    assert.deepEqual(plain(c.sectionKeys(tab,['first','second','offline','new','another'])), ['offline','first','new','second','another']);
    c.moveSection(tab,null,0);
    assert.equal(c.uiPrefs()[id], undefined);
  });
}

test('Security: a returning alarm keeps its position instead of moving to the top', t => {
  const c = card(t);
  let alarm = true;
  c.securityConfig = () => ({alarms:alarm ? ['alarm_control_panel.home'] : []});
  c.setPrefs(q => { q.ui.sections_security = ['locks','alarm','windows']; });
  alarm = false;
  c.editSec('sec-up','windows');
  assert.deepEqual(plain(c.uiPrefs().sections_security.slice(0,3)), ['windows','alarm','locks']);
  alarm = true;
  assert.deepEqual(plain(c.secSections().slice(0,3).map(x=>x.key)), ['windows','alarm','locks']);
});

test('Section moves cannot discard existing preferences at the storage limit', t => {
  const c = card(t);
  const saved = Array.from({length:120},(_,i)=>`floor:${i}`);
  c.setPrefs(q => { q.ui.sections_rooms = saved; });
  c.moveSection('rooms','floor:new',-1,['floor:1','floor:new']);
  assert.deepEqual(plain(c.uiPrefs().sections_rooms), saved);
});
