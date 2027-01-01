// #491: a chosen sensor without a battery (e.g. a wired alarm zone) that stays silent too long shows a notice
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ago = h => new Date(Date.now() - h * 36e5).toISOString();
function card() {
  const hass = makeHass({areas:[{id:'office', name:'Gabinet'}], entities:[
    {id:'binary_sensor.gabinet', name:'Czujka gabinet', state:'off', attrs:{device_class:'motion'}, area:'office'},
    {id:'binary_sensor.korytarz', name:'Korytarz', state:'off', attrs:{device_class:'motion'}},
    {id:'binary_sensor.dym', name:'Dym', state:'off', attrs:{device_class:'smoke'}}]});
  hass.states['binary_sensor.gabinet'].last_changed = ago(30);
  hass.states['binary_sensor.korytarz'].last_changed = ago(2);
  const c = cardWith(hass, {});
  c.queue = () => {};
  return c;
}
const quiet = c => { const n = c.noticeList(c.getModel().rows).filter(x => x.kind === 'quiet'); clearTimeout(c.prefsTimer); return n; };

test('#491: nothing is watched until a sensor is chosen; smoke sensors are not offered', () => {
  const c = card();
  assert.equal(quiet(c).length, 0);
  const ids = c.pickOptions('ui', 'quiet_sensors').options.map(([id]) => id).sort();
  assert.equal(ids.join(), 'binary_sensor.gabinet,binary_sensor.korytarz');
});

test('#491: only the sensor silent for longer than the chosen time is reported', () => {
  const c = card();
  c.setPrefs(q => { q.ui.quiet_sensors = ['binary_sensor.gabinet', 'binary_sensor.korytarz']; });
  const [note, ...rest] = quiet(c);
  assert.equal(rest.length, 0);
  assert.equal(note.sev, 'warn');
  assert.match(note.title, /^Czujnik milczy: /);
  assert.match(note.title, /gabinet/i);
  assert.doesNotMatch(note.title, /Korytarz/);
  c.setPrefs(q => { q.ui.silent_hours = 48; });
  assert.equal(quiet(c).length, 0);
});
