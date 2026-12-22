// Ikony bramy wjazdowej i bramy garażowej: do wyboru w wirtualnym urządzeniu, na własnej zakładce i w szybkich akcjach
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
import {languages} from '../scripts/i18n.mjs';

test('brama i garaż są na liście ikon urządzeń z własnym rysunkiem', () => {
  const {run} = loadCard();
  const icons = new Map(run('DEVICE_ICONS'));
  assert.equal(icons.get('gate'), 'Brama');
  assert.equal(icons.get('garage'), 'Garaż');
  for (const key of ['gate','garage']) {
    assert.ok(run(`glyphs[${JSON.stringify(key)}]`), key);
    assert.notEqual(run(`icon(${JSON.stringify(key)})`), run(`icon('device')`), key);
  }
});

test('wirtualne urządzenie przyjmuje ikony bramy i garażu', () => {
  const {run} = loadCard();
  for (const icon of ['gate','garage']) {
    const device = {name:'Brama',room:'garden',icon,status:'cover.gate',rows:[{entity:'button.gate',label:'Otwórz'}]};
    assert.equal(run(`cleanVirtualDevice(${JSON.stringify(device)})?.icon`), icon);
  }
});

test('nazwy ikon są przetłumaczone we wszystkich językach', () => {
  const k = loadCard();
  const c = new k.AuraDomu();
  c.config = {}; c._hass = {...makeHass({}), locale:{language:'en'}}; c.applyLang();
  assert.equal(k.run(`T('Garaż')`), 'Garage');
  assert.equal(k.run(`T('Brama')`), 'Gate');
  for (const [code, lang] of Object.entries(languages())) {
    assert.ok(lang.strings['Garaż'], code);
    assert.ok(lang.strings['Brama'], code);
  }
});
