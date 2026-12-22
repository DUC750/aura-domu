// #397: czcionka Inter Tight leży obok karty; domyślnie żadnego połączenia z Google
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {FONT_LICENSE, fontFiles} from '../scripts/fonts.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root));
const source = read('src/aura-domu.js').toString(), dist = read('dist/aura-domu.js').toString();
const css = (modulePath, from = source) => {
  const code = from.slice(from.indexOf('const headerImage ='), from.indexOf('const SCENE_IMG ='));
  const moduleUrl = new URL(modulePath, 'http://homeassistant.local').href;
  return vm.runInNewContext(code.replaceAll('import.meta.url', 'moduleUrl') + '\nfontCSS()', {URL, moduleUrl});
};

test('#397: karta nie zna adresów Google Fonts', () => {
  for (const code of [source, dist]) assert.doesNotMatch(code, /fonts\.(googleapis|gstatic)\.com/);
});

test('#397: wydanie zawiera każdy plik czcionki i licencję, bez zbędnych', () => {
  const {files} = fontFiles(source, fileURLToPath(root));
  const used = [...dist.matchAll(/fontFile\('(font-[a-f0-9]{16}\.woff2)'\)/g)].map(m => m[1]);
  assert.equal(used.length, 7);
  assert.deepEqual(new Set([...used, FONT_LICENSE]), new Set(files.keys()));
  assert.deepEqual(new Set(fs.readdirSync(new URL('dist/fonts/', root))), new Set(files.keys()));
  for (const [name, bytes] of files) assert.deepEqual(read('dist/fonts/' + name), bytes, name);
  assert.match(files.get(FONT_LICENSE).toString(), /SIL OPEN FONT LICENSE Version 1\.1/);
});

test('#397: adresy plików przy instalacji ręcznej, w demo, Marketplace i HACS', () => {
  for (const [module, dir] of [['/local/aura-domu.js?v=1','/local/fonts/'], ['/aura-domu/dist/aura-domu.js?v=1','/aura-domu/dist/fonts/'],
    ['/local/community/aura-domu/aura-domu.js?v=1','/local/community/aura-domu/'], ['/hacsfiles/aura-domu/aura-domu.js?hacstag=1','/hacsfiles/aura-domu/']]) {
    const urls = [...css(module, dist).matchAll(/url\("([^"]+)"\)/g)].map(m => m[1]);
    assert.equal(urls.length, 35);
    for (const url of urls) assert.ok(url.startsWith('http://homeassistant.local' + dir + 'font-'), url);
  }
});

test('#397: te same grubości co wcześniej, a polskie znaki, cyrylica i greka mają swój plik', () => {
  const faces = css('/local/aura-domu.js').split('\n');
  assert.deepEqual([...new Set(faces.map(f => f.match(/font-weight:(\d+)/)[1]))], ['300','400','450','500','600']);
  const covers = ch => faces.some(f => f.match(/unicode-range:([^}]+)/)[1].split(',').some(r => { const [a, b = a] = r.replace('U+', '').split('-').map(x => parseInt(x, 16)); const n = ch.codePointAt(0); return n >= a && n <= b; }));
  for (const ch of 'aZ9°–„”ąćęłńóśźżĄŁŻßäőűșțřůАяЇґўъΆώς') assert.ok(covers(ch), ch);
});

test('#397: load_font: false niczego nie dodaje; domyślnie jeden arkusz w dokumencie', () => {
  const at = source.indexOf('  connectedCallback() {\n    if (this.config?.load_font'), body = source.slice(source.indexOf('{', at) + 1, source.indexOf('if (!this.root)', at));
  const run = config => {
    const head = [];
    const document = {querySelector:sel => head.find(x => sel === 'style[data-aura-font]' && 'auraFont' in x.dataset) || null, createElement:tag => ({tag, dataset:{}}), head:{append:x => head.push(x)}};
    const connect = vm.runInNewContext(`(function () {${body}})`, {document, fontCSS:() => 'css', Object});
    connect.call({config}); connect.call({config});
    return head.map(x => [x.tag, x.textContent]);
  };
  assert.deepEqual(run({load_font:false}), []);
  assert.deepEqual(run({}), [['style', 'css']]);
});
