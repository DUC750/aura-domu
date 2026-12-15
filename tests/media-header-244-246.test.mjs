// #245: „Ukryty” nagłówek chowa też ciemny obrazek; #246: przyciski odtwarzacza w rzędzie, nie w kolumnie
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('#245: hidden page header hides the dark-theme picture too', () => {
  const css = loadCard().run('AURA_CSS');
  const dark = css.indexOf('.aura[data-theme=dark] .scene-img.scene-dark{display:block}');
  const hide = css.search(/\.aura \[data-hero-size="hidden"\] \.sizeable-hero > :is\(\.wx-scene,\.f1-art\)[^{]*\{display:none\}/);
  assert.ok(dark >= 0, 'dark picture rule exists');
  // ta sama specyficzność (4 klasy/atrybuty), więc wygrywa reguła stojąca później
  assert.ok(hide > dark, 'hidden rule comes after the dark picture rule');
});

test('#246: media controls groups sit in one row', () => {
  const css = loadCard().run('AURA_CSS');
  assert.match(css, /\.media-ctl-group\{display:flex;flex-wrap:wrap;align-items:center;[^}]*\}/);
  assert.match(css, /\.media-ctl-group \+ \.media-ctl-group\{margin-left:auto\}/);
});
