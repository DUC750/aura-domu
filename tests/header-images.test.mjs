import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {headerImages} from '../scripts/header-images.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root));
const source = read('src/aura-domu.js').toString();
const dist = read('dist/aura-domu.js').toString();

test('the build ships each referenced header WebP with the source bytes and content hash', () => {
  const {files} = headerImages(source, fileURLToPath(root));
  const names = [...dist.matchAll(/headerImage\('(header-[a-f0-9]{16}\.webp)'\)/g)].map(match=>match[1]);
  assert.ok(files.size > 0);
  assert.deepEqual(new Set(names), new Set(files.keys()));
  for (const [name, bytes] of files) assert.deepEqual(read('dist/img/' + name), bytes, name);
});

test('header paths match the layout of manual, demo, Marketplace, and HACS installs', () => {
  const helper = source.slice(source.indexOf('const headerImage ='), source.indexOf('const SCENE_IMG ='));
  for (const [modulePath, imagePath] of [
    ['/local/aura-domu.js?v=1', '/local/img/'],
    ['/aura-domu/dist/aura-domu.js?v=1', '/aura-domu/dist/img/'],
    ['/local/community/aura-domu/aura-domu.js?v=1', '/local/community/aura-domu/'],
    ['/hacsfiles/aura-domu/aura-domu.js?hacstag=1', '/hacsfiles/aura-domu/'],
  ]) {
    const moduleUrl = new URL(modulePath, 'http://homeassistant.local').href;
    const url = vm.runInNewContext(helper.replaceAll('import.meta.url', 'moduleUrl') +
      "\nheaderImage('header-abcd.webp')", {URL, moduleUrl});
    assert.equal(url, 'http://homeassistant.local' + imagePath + 'header-abcd.webp');
  }
});
