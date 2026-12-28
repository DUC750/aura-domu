import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {markdown, slug} from '../help/markdown.js';
import {PAGES, SHOTS, NEW} from '../help/pages.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const docs = Object.keys(PAGES).filter(p => p !== 'gallery');
const files = ['README.md', 'README.pl.md', ...docs.flatMap(p => [`docs/${p}.md`, `docs/pl/${p}.md`])];
const anchors = file => markdown(read(file)).heads.map(h => h.id);

test('every link and picture in the README and help pages exists, in English and Polish', () => {
  for (const file of files) {
    const text = read(file), urls = [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g)].map(m => m[1] || m[2]);
    for (const url of urls) {
      const help = /^https:\/\/krystianokris\.github\.io\/aura-domu\/help\/\?([^#]*)(?:#(.*))?$/.exec(url);
      if (help) {
        const q = new URLSearchParams(help[1]), page = q.get('p'), pl = q.get('lang') === 'pl';
        assert.equal(pl, file.includes('pl'), `${file}: ${url} opens the other language`);
        assert(PAGES[page], `${file}: no help page ${page}`);
        if (help[2]) assert(anchors(`docs/${pl ? 'pl/' : ''}${page}.md`).includes(help[2]), `${file}: no heading ${url}`);
        continue;
      }
      if (/^https?:|^\.\.\/\.\.\/(issues|releases)/.test(url)) continue;
      const [name, hash] = url.split('#'), target = name ? path.posix.join(path.posix.dirname(file), name) : file;
      assert(fs.existsSync(path.join(root, target)), `${file}: missing ${url}`);
      if (hash) assert(anchors(target).includes(hash), `${file}: no heading ${url}`);
    }
  }
});

test('the gallery pictures exist in both languages', () => {
  for (const [file, ...texts] of [...NEW, ...SHOTS]) {
    assert.equal(texts.filter(Boolean).length, 4, file);
    for (const lang of ['en', 'pl']) assert(fs.existsSync(path.join(root, 'docs/screenshots', `${lang === 'pl' && !file.includes('{lang}') ? 'pl/' : ''}${file.replace('{lang}', lang)}.webp`)), `${lang} ${file}`);
  }
});

test('help pages start with a title and one sentence, and nothing is left as raw Markdown', () => {
  for (const file of files.slice(2)) {
    assert.match(read(file), /^# .+\n\n\[← .+\n\n[^#|\n].+\n\n/, file);
    const html = markdown(read(file)).html.replace(/<pre>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>/g, '');
    assert.doesNotMatch(html, /\*\*|`|\]\(|\u0001|^#/m, file);
  }
});

test('Markdown: text is escaped, tables keep a pipe in code, numbered lists stay together', () => {
  assert.equal(markdown('a <script>').html, '<p>a &lt;script&gt;</p>');
  assert.match(markdown('| A | B |\n|---|---|\n| `x\\|y` | **b** |').html, /<td><code>x\|y<\/code><\/td><td><b>b<\/b>/);
  assert.equal(markdown('Text:\n1. One\n2. Two').html, '<p>Text:</p>\n<ol><li>One</li><li>Two</li></ol>');
  assert.equal(slug('Instalacja ręczna'), 'instalacja-ręczna');
});

test('the help page uses files that exist', () => {
  const page = read('help/index.html'), used = [...page.matchAll(/(?:src|href)="(\.\.\/[^"$]+)"/g), ...page.matchAll(/url\('(\.\.\/[^']+)'\)/g)].map(m => m[1]);
  assert(used.length > 4);
  for (const file of used) assert(fs.existsSync(path.join(root, 'help', file)), file);
});
