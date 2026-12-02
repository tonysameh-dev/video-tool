// Silent fixture: uses a MOCKED Groq response (no API call, no key) to show how director output drives the renderer.
// Estimated word timings stand in for TTS timings. Run: node scripts/render-director-demo.js [--stills]
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition, renderMedia, renderStill} from '@remotion/renderer';
import {splitScenes, buildSceneMeta, wordTimings} from '../story-utils.js';
import {createVisualPlan} from '../visual-plan.js';
import {directScenes, attachBeats, attachAssets} from '../director.js';
import {VISUAL_DEMO} from '../examples/visual-demo.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out'); fs.mkdirSync(out, {recursive: true});
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = {...(browserExecutable ? {browserExecutable} : {}), chromiumOptions: {disableWebSecurity: false}};
const scenes = splitScenes('# طقطقة الصوابع\nالدراسات ماوجدتش علاقة بين طقطقة الصوابع والتهاب المفاصل.\n\n# السبب\nالصوت بيجي من فقاعات غاز في سائل المفصل.\n\n# تنبيه\nلو فيه ألم أو ورم، روح لدكتور.', 210);
const mockResponse = {scenes: [
  {i: 0, type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: '', asset: 'finger-joint', asset_trigger: 'طقطقة'},
  {i: 1, type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: '', asset: 'finger-joint', asset_trigger: 'فقاعات'},
  {i: 2, type: 'cause', labels: ['ألم أو ورم', 'روح لدكتور'], arts: ['warning', 'heart'], triggers: ['ألم', 'دكتور'], emphasis: [], keyword: '', asset: '', asset_trigger: ''},
]};
const fakeFetch = async () => ({ok: true, status: 200, json: async () => ({choices: [{message: {content: JSON.stringify(mockResponse)}}]})});
const {plan} = await directScenes(scenes, {apiKey: 'mock', fetchImpl: fakeFetch});
const SEC = Number(process.env.DEMO_SEC || 6);
const timeline = scenes.map((_, i) => ({start: i * SEC, end: (i + 1) * SEC}));
const sceneWords = scenes.map(s => wordTimings(s.text, [], SEC - 0.6));
const words = sceneWords.flatMap((w, i) => w.map(x => ({...x, start: +(x.start + i * SEC).toFixed(3), end: +(x.end + i * SEC).toFixed(3)})));
scenes.forEach((s, i) => { if (plan[i] && !s.art) s.art = plan[i].arts.join(','); });
const overrides = scenes.map((s, index) => plan[index] ? {index, sourceText: s.text, type: plan[index].type, labels: plan[index].labels, arts: plan[index].arts} : null).filter(Boolean);
const vp = createVisualPlan(scenes, {mode: 'mixed', overrides});
const meta = attachAssets(attachBeats(buildSceneMeta(scenes, timeline, [], vp), plan, sceneWords, timeline), scenes, plan, [], sceneWords, timeline);
console.log(JSON.stringify(meta.map(m => ({type: m.visual?.type, labels: m.visual?.labels, beats: m.visual?.beats, artBeats: m.artBeats, asset: m.asset})), null, 1));
const props = {...VISUAL_DEMO, duration: SEC * scenes.length + 1, words, scenes: meta};
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'VisualDemo', inputProps: props, ...browser});
const stills = [['lib-pre', 8], ['lib-0', 90], ['lib-1', 270], ['lib-2', 450]];
for (const [name, frame] of (process.argv.includes('--video-only') ? [] : stills)) await renderStill({serveUrl, composition, inputProps: props, frame, output: path.join(out, `${name}.png`), ...browser});
if (!process.argv.includes('--stills')) await renderMedia({serveUrl, composition, inputProps: props, outputLocation: path.join(out, 'library-demo.mp4'), codec: 'h264', crf: 21, concurrency: 1, ...browser});
console.log('done');
