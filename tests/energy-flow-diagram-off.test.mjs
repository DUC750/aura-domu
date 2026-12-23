// Energy tab: the flow diagram below the header can be turned off (Settings, or YAML energy_page.flow_diagram: false)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tap = (c, val) => c.click({target:{closest:() => ({dataset:{act:'flow-diagram', val:String(val)}, setAttribute() {}})}});

test('the diagram is on by default and the switch turns it off and on', () => {
  const c = cardWith(makeHass(), {});
  assert.equal(c.flowDiagramOn(), true);
  tap(c, false);
  assert.equal(c.flowDiagramOn(), false);
  tap(c, true);
  assert.equal(c.flowDiagramOn(), true);
  assert.equal(c.prefs().energy.flow_diagram, undefined);
});

test('YAML hides it, Settings can show it again', () => {
  const c = cardWith(makeHass(), {energy_page:{flow_diagram:false}});
  assert.equal(c.flowDiagramOn(), false);
  tap(c, true);
  assert.equal(c.flowDiagramOn(), true);
  tap(c, false);
  assert.equal(c.flowDiagramOn(), false);
  assert.equal(c.prefs().energy.flow_diagram, undefined);
});

test('long grid caption breaks at a space and keeps its text', () => {
  const {run} = loadCard(), two = t => run(`enTwoLines(${JSON.stringify(t)},14)`);
  assert.deepEqual([...two('oddawanie do sieci')], ['oddawanie ', 'do sieci']);
  assert.deepEqual([...two('exporting')], ['exporting']);
  assert.deepEqual([...two('Netzeinspeisung')], ['Netzeinspeisung']);
});
