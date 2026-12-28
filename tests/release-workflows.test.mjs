import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('Screenshots: the release check downloads every file that check-release --assets verifies', () => {
  const step = read('screenshots.yml').match(/gh release download[\s\S]*?check-release\.mjs --assets/)?.[0] || '';
  for (const pattern of ['languages.json', 'language-*.json', 'font-*']) assert.ok(step.includes(`--pattern '${pattern}'`), pattern);
});

test('Validate: dist is checked on push, not on pull requests', () => {
  assert.match(read('validate.yml'), /- name: dist is up to date\n +if: github\.event_name != 'pull_request'\n +run: git diff --exit-code dist\/aura-domu\.js/);
});

test('#398: workflow actions are pinned to a full commit SHA and tools have exact versions', () => {
  for (const file of ['screenshots.yml', 'validate.yml']) {
    const uses = [...read(file).matchAll(/uses: (\S+)/g)].map(m => m[1]);
    assert.ok(uses.length, file);
    for (const u of uses) assert.match(u, /^[\w-]+\/[\w-]+@[0-9a-f]{40}$/, u);
  }
  const shots = read('screenshots.yml');
  assert.match(shots, /npm install [^\n]*playwright-core@\d+\.\d+\.\d+ /);
  assert.match(shots, /pip install [^\n]*--require-hashes -r \.github\/requirements\.txt/);
  assert.match(readFileSync(new URL('../.github/requirements.txt', import.meta.url), 'utf8'), /^pillow==\d+\.\d+\.\d+ \\\r?\n +--hash=sha256:[0-9a-f]{64}/m);
});

test('one-line workflow values hold no ": " or " #" that breaks or cuts the YAML', () => {
  for (const file of ['screenshots.yml', 'validate.yml']) {
    for (const [, key, value] of read(file).matchAll(/^ *(?:- )?(run|name|if): (?![|>'"])(.+)$/gm)) assert.doesNotMatch(value, /:(\s|$)| #/, `${file}: ${key}: ${value}`);
  }
});

test('Validate: the click test runs on every screen size, on a fresh build, with an exact playwright-core', () => {
  const job = read('validate.yml').split('\n  clicks:\n')[1] || '';
  assert.match(job, /screen: \[phone, tablet, desktop\]/);
  assert.match(job, /npm install [^\n]*playwright-core@\d+\.\d+\.\d+\n/);
  assert.ok(job.indexOf('node scripts/build.mjs') > 0 && job.indexOf('node scripts/build.mjs') < job.indexOf('node scripts/check-clicks.mjs'));
});
