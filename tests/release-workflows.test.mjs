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
