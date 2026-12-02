// Silent fixture for the "direct" scenes on a NEUTRAL script (phone charging). Uses a MOCKED Groq response and estimated
// word timings (no API call, no key, no TTS). The last scene reuses the finger-joint library picture to show focus.
// Run: node scripts/render-direct-demo.js [--stills|--video-only]
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition, renderMedia, renderStill} from '@remotion/renderer';
import {splitScenes, buildSceneMeta, wordTimings} from '../story-utils.js';
import {createVisualPlan} from '../visual-plan.js';
import {directScenes, attachBeats, attachAssets} from '../director.js';
import {attachMotion} from '../motion.js';
import {VISUAL_DEMO} from '../examples/visual-demo.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out'); fs.mkdirSync(out, {recursive: true});
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = {...(browserExecutable ? {browserExecutable} : {}), chromiumOptions: {disableWebSecurity: false}};
const D = [
  ['افتتاحية', 'هيحصل إيه لو سبت الموبايل يشحن طول الليل؟', {kind: 'burst', labels: ['يشحن', 'طول الليل']}],
  ['خرافة', 'الناس بتقولك الشحن طول الليل هيبوظ البطارية، بس الموبايلات الحديثة بتوقف الشحن لوحدها.', {kind: 'myth', labels: ['الشحن طول الليل', 'البطارية', 'بتوقف الشحن لوحدها']}],
  ['تحذير', 'لكن لو الموبايل سخن أوي أو الشاحن باظ، افصله وغيّر الشاحن.', {kind: 'warn', labels: ['سخن أوي', 'الشاحن باظ', 'غيّر الشاحن', 'افصله']}],
  ['مفصل', 'والصوت ده بيجي من فقاعات غاز في سائل المفصل.', {kind: 'focus', labels: ['فقاعات غاز', 'سائل المفصل']}],
  ['شاشة', 'افتح الإعدادات وادخل على خانة وضع الشحن.', {kind: 'screen', labels: ['خانة وضع الشحن', 'الإعدادات']}],
  ['بطاقات', 'الأهم تلات حاجات: الحرارة والشاحن والغطاء.', {kind: 'tiles', labels: ['تلات حاجات', 'الحرارة', 'الشاحن', 'الغطاء']}],
  ['سؤال', 'إنت بقى بتشحن موبايلك بالليل ولا بالنهار؟', {kind: 'choice', labels: ['بالليل', 'بالنهار']}],
];
const scenes = splitScenes(D.map((d) => '# ' + d[0] + '\n' + d[1]).join('\n\n'), 210);
const mockResponse = {scenes: D.map((d, i) => { const m = d[2]; return {i, type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: '', asset: '', asset_trigger: '', motion_kind: m.kind, motion_values: [], motion_labels: m.labels, motion_unit: '', motion_trend: '', motion_trigger: '', motion_pose: 'stand', motion_prop: 'none', motion_mood: 'neutral'}; })};
const fakeFetch = async () => ({ok: true, status: 200, json: async () => ({choices: [{message: {content: JSON.stringify(mockResponse)}}]})});
const {plan} = await directScenes(scenes, {apiKey: 'mock', fetchImpl: fakeFetch});
const durs = scenes.map(s => Math.max(3.6, 1.0 + 0.4 * s.text.split(/\s+/).length));
const starts = durs.reduce((a, d, i) => (a.push(i ? a[i - 1] + durs[i - 1] : 0), a), []);
const timeline = scenes.map((_, i) => ({start: starts[i], end: starts[i] + durs[i]}));
const sceneWords = scenes.map((s, i) => wordTimings(s.text, [], durs[i] - 0.8));
const words = sceneWords.flatMap((w, i) => w.map(x => ({...x, start: +(x.start + starts[i]).toFixed(3), end: +(x.end + starts[i]).toFixed(3)})));
const vp = createVisualPlan(scenes, {mode: 'mixed', overrides: []});
const meta = attachMotion(attachAssets(attachBeats(buildSceneMeta(scenes, timeline, ['library/demo-screen.png'], vp), plan, sceneWords, timeline), scenes, plan, [], sceneWords, timeline), scenes, plan, scenes.map((sc, i) => (D[i][2].kind === 'screen' ? {index: i, sourceText: sc.text, motion: {...D[i][2], media: 'library/demo-clip.mp4', zoom: [0.72, 0.42]}} : null)).filter(Boolean), sceneWords, timeline);
console.log(JSON.stringify(meta.map(m => ({kind: m.motion?.kind, media: m.motion?.mediaType, zoom: m.motion?.zoom, labels: m.motion?.labels, times: m.motion?.times, pivot: m.motion?.pivot})), null, 1));
for (const m of meta) if (m.motion?.mediaType === 'video') m.motion.mediaDur = 4;
const props = {...VISUAL_DEMO, duration: durs.reduce((a, d) => a + d, 0) + 1, words, scenes: meta};
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'VisualDemo', inputProps: props, ...browser});
const stills = scenes.map((_, i) => [`d${i}`, Math.round((starts[i] + Math.min(durs[i] - 0.5, i === 1 ? 5.2 : i === 4 ? 3.8 : 3.3)) * 30)]);
for (const [name, frame] of (process.argv.includes('--video-only') ? [] : stills)) await renderStill({serveUrl, composition, inputProps: props, frame, output: path.join(out, `${name}.png`), ...browser});
if (!process.argv.includes('--stills')) await renderMedia({serveUrl, composition, inputProps: props, outputLocation: path.join(out, process.env.OUT || 'direct-demo.mp4'), ...(process.env.FRAMES ? {frameRange: process.env.FRAMES.split('-').map(Number)} : {}), codec: 'h264', crf: 21, concurrency: Number(process.env.CONC || 1), ...browser});
console.log('done');
