import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

function setup() {
  const {AuraDomu, run} = loadCard();
  const scroller = run(`document.scrollingElement = {
    getRootNode() { return {}; },
    style: {
      value: 'auto', priority: '',
      get overflowY() { return this.value; },
      set overflowY(value) { this.setProperty('overflow-y', value); },
      getPropertyValue() { return this.value; },
      getPropertyPriority() { return this.priority; },
      setProperty(name, value, priority = '') { this.value = value; this.priority = priority; }
    }
  }`);
  run(`globalThis.getComputedStyle = el => ({overflowY:el.style?.overflowY || 'visible'});
  document.createElement = () => ({
    setAttribute() {}, addEventListener() {}, remove() {},
    showModal() { this.open = true; }, close() { this.open = false; }
  })`);
  const card = () => {
    const element = new AuraDomu();
    element.parentElement = scroller;
    element.root = {append() {}};
    element.playerRow = () => ({});
    element.renderPlayer = () => {};
    return element;
  };
  return {style:scroller.style, card, run};
}

test('leaving the dashboard restores the exact overflow declaration after the media player opens', () => {
  const {style, card} = setup();
  const c = card();
  style.setProperty('overflow-y', 'auto', 'important');

  c.openPlayer('media_player.tv');
  assert.equal(style.overflowY, 'hidden');
  c.disconnectedCallback();

  assert.equal(style.overflowY, 'auto');
  assert.equal(style.getPropertyPriority('overflow-y'), 'important');
  assert.equal(c.player, null);
});

test('a later Home Assistant overflow change survives player cleanup', () => {
  const {style, card} = setup();
  const c = card();
  c.openPlayer('media_player.tv');

  style.setProperty('overflow-y', 'scroll', 'important');
  c.player.dlg.onclose();

  assert.equal(style.overflowY, 'scroll');
  assert.equal(style.getPropertyPriority('overflow-y'), 'important');
});

test('the last player to close restores the shared scroll container in either order', () => {
  for (const order of [[0, 1], [1, 0]]) {
    const {style, card} = setup();
    const cards = [card(), card()];
    for (const c of cards) c.openPlayer('media_player.tv');

    cards[order[0]].disconnectedCallback();
    assert.equal(style.overflowY, 'hidden');
    cards[order[1]].disconnectedCallback();
    assert.equal(style.overflowY, 'auto');
  }
});

test('a search from a touch screen leaves the text field, so the keyboard does not cover the results', () => {
  for (const coarse of [true,false]) {
    const {card, run} = setup();
    run(`globalThis.matchMedia = query => ({matches:query === '(pointer:coarse)' && ${coarse}})`);
    const c = card(), commands = [];
    let focused = 0;
    c.playerLibraryCommand = cmd => { commands.push(cmd); };
    c.openPlayer('media_player.tv');
    c.player.library = {query:''};
    c.player.dlg.onsubmit({preventDefault() {},stopPropagation() {},target:{querySelector:selector=>selector === 'input' ? {value:'Band'}
      : selector === '[type=submit]' ? {focus() { focused++; }} : null}});
    assert.equal(c.player.library.query,'Band');
    assert.deepEqual(commands,['search']);
    assert.equal(focused,coarse ? 1 : 0);
  }
});
