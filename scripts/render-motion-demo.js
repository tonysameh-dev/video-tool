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
import {attachMotion} from '../motion.js';
import {VISUAL_DEMO} from '../examples/visual-demo.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out'); fs.mkdirSync(out, {recursive: true});
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = {...(browserExecutable ? {browserExecutable} : {}), chromiumOptions: {disableWebSecurity: false}};
const D = [
  ['نسبة', 'نسبة الإنجاز في المثال وصلت 77% بس.', {kind: 'ring', values: [77], labels: ['نسبة الإنجاز']}],
  ['أعمدة', 'الزراعة 85% والصناعة 32% في المثال ده.', {kind: 'bars', values: [85, 32], labels: ['الزراعة', 'الصناعة']}],
  ['عدّاد', 'عدد الخطوات 150000 في اليوم.', {kind: 'counter', values: [150000], unit: 'في اليوم'}],
  ['مؤشر', 'درجة الحرارة الأنسب بين 50 و 60 درجة.', {kind: 'gauge', values: [50, 60], unit: 'درجة'}],
  ['شبكة', 'حوالي 60% من الناس بيشربوا قهوة.', {kind: 'dots', values: [60], labels: ['من الناس']}],
  ['شطب', 'عدّينا 6 أيام، وشطبنا 4 منها.', {kind: 'strike', values: [6, 4], labels: ['أيام']}],
  ['تعبئة', 'الخزان بيتملي ببطء.', {kind: 'fill', labels: ['الخزان']}],
  ['تفريغ', 'وبعدين الخزان بيفضى بسرعة.', {kind: 'fill', trend: 'down', labels: ['الخزان']}],
  ['منحنى', 'المستوى يوطي ثم يرجع يعلى.', {kind: 'line', trend: 'dip', labels: ['المستوى']}],
  ['تدفق', 'الطاقة بتتحرك من المصدر للبيت.', {kind: 'flow', labels: ['المصدر', 'بيت']}],
  ['مقارنة', 'الجديد أسرع من القديم.', {kind: 'columns', trend: 'up', labels: ['القديم', 'الجديد']}],
  ['سخان', 'السخان بيسخن المية وبعدين بيفصل.', {kind: 'heater', labels: ['مقطع توضيحي']}],
  ['سد', 'السد بيحجز المية وبيفتح منها.', {kind: 'dam', trend: 'down', labels: ['خلف السد', 'بعد السد']}],
  ['كلمة', 'الخشونة مش مثبتة، بس الصوت حقيقي.', {kind: 'kinetic', emphasis: ['مش مثبتة']}],
  ['كلمة', 'يعني الصوت من الفقاعات مش من العضم.', {kind: 'kinetic', emphasis: ['الفقاعات']}],
  ['شخصية', 'صاحبي مسك الموبايل وفرحان.', {kind: 'figure', pose: 'wave', prop: 'phone', mood: 'happy'}],
  ['شخصية', 'جاله هدية وفرح جدا.', {kind: 'figure', pose: 'cheer', prop: 'gift', mood: 'happy'}],
  ['شخصية', 'صرف الفلوس وزعل.', {kind: 'figure', pose: 'slump', prop: 'coin', mood: 'sad'}],
  ['شخصية', 'وقف يفكر شوية.', {kind: 'figure', pose: 'think', mood: 'surprised'}],
  ['مفصل', 'الصوت بيجي من فقاعات غاز في سائل المفصل.', null],
];
const PICK = (process.env.PICK || '').split(',').filter(Boolean).map(Number);
const SEL = D.map((d, i) => i).filter((i) => !PICK.length || PICK.includes(i));
const scenes = splitScenes(SEL.map((i) => '# ' + D[i][0] + '\n' + D[i][1]).join('\n\n'), 210);
const mockResponse = {scenes: SEL.map((di, i) => { const m = D[di][2] || {}; return {i, type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: '', emphasis: m.emphasis || [], asset: '', asset_trigger: '', motion_kind: m.kind || '', motion_values: m.values || [], motion_labels: m.labels || [], motion_unit: m.unit || '', motion_trend: m.trend || '', motion_trigger: '', motion_pose: m.pose || 'stand', motion_prop: m.prop || 'none', motion_mood: m.mood || 'neutral'}; })};
const fakeFetch = async () => ({ok: true, status: 200, json: async () => ({choices: [{message: {content: JSON.stringify(mockResponse)}}]})});
const {plan} = await directScenes(scenes, {apiKey: 'mock', fetchImpl: fakeFetch});
const durs = scenes.map(s => Math.max(4.2, 1.4 + 0.45 * s.text.split(/\s+/).length));
const starts = durs.reduce((a, d, i) => (a.push(i ? a[i - 1] + durs[i - 1] : 0), a), []);
const timeline = scenes.map((_, i) => ({start: starts[i], end: starts[i] + durs[i]}));
const sceneWords = scenes.map((s, i) => wordTimings(s.text, [], durs[i] - 0.8));
const words = sceneWords.flatMap((w, i) => w.map(x => ({...x, start: +(x.start + starts[i]).toFixed(3), end: +(x.end + starts[i]).toFixed(3)})));
const SEC = 0;
scenes.forEach((s, i) => { if (plan[i] && !s.art) s.art = plan[i].arts.join(','); });
const overrides = scenes.map((s, index) => plan[index] ? {index, sourceText: s.text, type: plan[index].type, labels: plan[index].labels, arts: plan[index].arts} : null).filter(Boolean);
const vp = createVisualPlan(scenes, {mode: 'mixed', overrides});
const meta = attachMotion(attachAssets(attachBeats(buildSceneMeta(scenes, timeline, [], vp), plan, sceneWords, timeline), scenes, plan, [], sceneWords, timeline), scenes, plan, [], sceneWords, timeline);
console.log(JSON.stringify(meta.map(m => ({type: m.visual?.type, labels: m.visual?.labels, beats: m.visual?.beats, artBeats: m.artBeats, asset: m.asset, motion: m.motion})), null, 1));
const props = {...VISUAL_DEMO, duration: durs.reduce((a, d) => a + d, 0) + 1, words, scenes: meta};
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.jsx'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'VisualDemo', inputProps: props, ...browser});
const stills = scenes.map((_, i) => [`m${String(SEL[i]).padStart(2, '0')}`, Math.round((starts[i] + Math.min(durs[i] - 0.6, 4.2)) * 30)]);
for (const [name, frame] of (process.argv.includes('--video-only') ? [] : stills)) await renderStill({serveUrl, composition, inputProps: props, frame, output: path.join(out, `${name}.png`), ...browser});
if (!process.argv.includes('--stills')) await renderMedia({serveUrl, composition, inputProps: props, outputLocation: path.join(out, 'library-demo.mp4'), codec: 'h264', crf: 21, concurrency: 1, ...browser});
console.log('done');
