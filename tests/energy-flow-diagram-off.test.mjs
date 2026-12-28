// Energy tab: the flow diagram repeats the numbers of the large header, so it is off unless chosen (Settings, or YAML energy_page.flow_diagram)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tap = (c, val) => c.click({target:{closest:() => ({dataset:{act:'flow-diagram', val:String(val)}, setAttribute() {}})}});

test('the diagram is off by default with the large header and the switch turns it on and off', () => {
  const c = cardWith(makeHass(), {});
  assert.equal(c.flowDiagramOn(), false);
  tap(c, true);
  assert.equal(c.flowDiagramOn(), true);
  tap(c, false);
  assert.equal(c.flowDiagramOn(), false);
});

test('a small or hidden header has no numbers, so the diagram shows unless it was turned off', () => {
  for (const size of ['small','hidden']) {
    const c = cardWith(makeHass(), {});
    c.setPageHeroSize('energy', size);
    assert.equal(c.flowDiagramOn(), true, size);
    tap(c, false);
    assert.equal(c.flowDiagramOn(), false, `${size}: own choice wins`);
  }
});

test('a choice made in Settings stays after the header size changes', () => {
  const c = cardWith(makeHass(), {});
  tap(c, true);
  c.setPageHeroSize('energy', 'hidden');
  c.setPageHeroSize('energy', 'large');
  assert.equal(c.flowDiagramOn(), true);
});

test('YAML can show it', () => {
  assert.equal(cardWith(makeHass(), {energy_page:{flow_diagram:true}}).flowDiagramOn(), true);
});

test('YAML hides it, Settings can show it again', () => {
  const c = cardWith(makeHass(), {energy_page:{flow_diagram:false}});
  assert.equal(c.flowDiagramOn(), false);
  tap(c, true);
  assert.equal(c.flowDiagramOn(), true);
  tap(c, false);
  assert.equal(c.flowDiagramOn(), false);
});

test('long grid caption breaks at a space and keeps its text', () => {
  const {run} = loadCard(), two = t => run(`enTwoLines(${JSON.stringify(t)},14)`);
  assert.deepEqual([...two('oddawanie do sieci')], ['oddawanie ', 'do sieci']);
  assert.deepEqual([...two('exporting')], ['exporting']);
  assert.deepEqual([...two('Netzeinspeisung')], ['Netzeinspeisung']);
});
