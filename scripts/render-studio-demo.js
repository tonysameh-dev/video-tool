// Studio look demo: the knuckle-cracking Short (Tony's own approved script) rendered with the new
// "studio" style pack. No Groq call and no TTS: the rule fallback picks the scene kinds and word
// timings are estimated, exactly like the other demo scripts. Run: node scripts/render-studio-demo.js [--stills]
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition, renderMedia, renderStill} from '@remotion/renderer';
import {splitScenes, buildSceneMeta, wordTimings} from '../story-utils.js';
import {createVisualPlan} from '../visual-plan.js';
import {attachMotion} from '../motion.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out'); fs.mkdirSync(out, {recursive: true});
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = {...(browserExecutable ? {browserExecutable} : {}), chromiumOptions: {disableWebSecurity: false}};

const W = 1080, H = 1920;
const SCRIPT = [
  ['هيحصل إيه لو طقطقت صوابعك كل يوم؟', 3.0],
  ['الناس بتقولك هتجيلك خشونة، بس الدراسات ما لقتش علاقة بين طقطقة الصوابع وخشونة المفاصل.', 5.4],
  ['الصوت ده مرتبط بفقاعات غاز جوه سائل المفصل، مش عضم بيحتك ببعضه!', 4.6],
  ['لكن لو الطقطقة معاها وجع أو ورم، اكشف ومتطقطقهاش بالعافية.', 4.6],
  ['إنت بقى بتطقطق صوابعك ولا الصوت ده بيعصبك؟', 4.4],
];
const scenes = SCRIPT.map(([text]) => splitScenes('# \n' + text, 210)[0]);
const durs = SCRIPT.map(([, d]) => d);
const starts = durs.reduce((a, d, i) => (a.push(i ? a[i - 1] + durs[i - 1] : 0), a), []);
const timeline = durs.map((d, i) => ({start: starts[i], end: starts[i] + d}));
const sceneWords = scenes.map((s, i) => wordTimings(s.text, [], durs[i] - 0.5));
const words = sceneWords.flatMap((w, i) => w.map((x) => ({...x, start: +(x.start + starts[i]).toFixed(3), end: +(x.end + starts[i]).toFixed(3)})));
const vp = createVisualPlan(scenes, {mode: 'mixed'});
const meta = attachMotion(buildSceneMeta(scenes, timeline, [], vp), scenes, [], [], sceneWords, timeline);
console.log(meta.map((m, i) => `${i}: ${m.motion ? m.motion.kind + ' [' + (m.motion.labels || []).join(' | ') + ']' : 'no motion'}`).join('\n'));

const props = {
  size: 'shorts', width: W, height: H, duration: durs.reduce((a, d) => a + d, 0) + 1,
  style: 'explainer', place: 'mid', palette: 'amber', video: '', narration: '', music: '',
  sfx: false, grain: false, grade: 'none', progress: true, cut: false, thumb: false, transitionIn: 'none',
  captions: false, words, scenes: meta, segments: [], elements: [], lowerThird: '', hook: '', cta: '',
};
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'VisualDemo', inputProps: props, ...browser});
const stills = [['s0', 2.2], ['s1', 5.2], ['s1b', 7.6], ['s2', 10.2], ['s3', 15.0], ['s4', 20.0]];
for (const [name, sec] of (process.argv.includes('--video-only') ? [] : stills)) {
  await renderStill({serveUrl, composition, inputProps: props, frame: Math.round(sec * 30), output: path.join(out, `studio-${name}.png`), ...browser});
}
const RANGE = process.env.FRAMES || '';
if (!process.argv.includes('--stills')) {
  const [a, b] = RANGE ? RANGE.split('-').map(Number) : [];
  const name = RANGE ? `studio-demo-${a}-${b}.mp4` : 'studio-demo.mp4';
  await renderMedia({serveUrl, composition, inputProps: props, outputLocation: path.join(out, name), codec: 'h264', crf: 20, concurrency: 1, ...(RANGE ? {frameRange: [a, b]} : {}), ...browser});
}
console.log('done');
