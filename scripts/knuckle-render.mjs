import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition, renderMedia, renderStill} from '@remotion/renderer';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const props = JSON.parse(fs.readFileSync(path.join(root, 'knuckle-props.json'), 'utf8'));
const browserExecutable = ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = browserExecutable ? {browserExecutable} : {};
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'KnuckleShort', inputProps: props, ...browser});
const mode = process.argv[2];
if (mode === 'stills') {
  for (const t of process.argv.slice(3).map(Number)) await renderStill({serveUrl, composition, inputProps: props, frame: Math.round(t * 30), output: `/tmp/kn/st-${t}.png`, ...browser});
} else {
  const [a, b] = process.argv.slice(3).map(Number);
  await renderMedia({serveUrl, composition, inputProps: props, frameRange: [a, b], outputLocation: `/tmp/kn/part-${a}.mp4`, codec: 'h264', crf: 20, concurrency: 1, ...browser});
}
console.log('done', composition.durationInFrames);
