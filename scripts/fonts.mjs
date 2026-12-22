import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// #397: czcionki karty z src/fonts/ pod nazwami z odciskiem treści, tak jak obrazki nagłówków. Licencja OFL musi iść razem z nimi.
export const FONT_LICENSE = 'font-inter-tight-OFL.txt';
export function fontFiles(source, root = '.') {
  const files = new Map();
  const code = source.replace(/fontFile\('([a-z-]+\.woff2)'\)/g, (_, file) => {
    const bytes = fs.readFileSync(path.join(root, 'src/fonts', file));
    if (bytes.toString('ascii', 0, 4) !== 'wOF2') throw new Error('Invalid font: ' + file);
    const name = `font-${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.woff2`;
    files.set(name, bytes);
    return `fontFile('${name}')`;
  });
  if (files.size) files.set(FONT_LICENSE, fs.readFileSync(path.join(root, 'src/fonts/OFL.txt')));
  return {code, files};
}
