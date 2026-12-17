import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function headerImages(source, root = '.') {
  const files = new Map();
  const code = source.replace(/headerImage\('([a-z-]+\.webp)'\)/g, (_, file) => {
    const bytes = fs.readFileSync(path.join(root, 'src/img', file));
    if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('Invalid header WebP: ' + file);
    }
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const name = `header-${hash}.webp`;
    files.set(name, bytes);
    return `headerImage('${name}')`;
  });
  return {code, files};
}
