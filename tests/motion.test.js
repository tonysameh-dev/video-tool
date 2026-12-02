import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMotion, chooseMotion, attachMotion, numbersIn, MOTION_KEYS} from '../motion.js';
import {validateScenePlan} from '../director.js';
import {wordTimings} from '../story-utils.js';
import {FULLSCREEN_KINDS, DIRECT_KINDS} from '../src/directKinds.js';

const T = 'الزراعة 85% والصناعة ٣٢% في المثال ده، والمجموع 1,500 وحدة.';
test('numbers parsed incl. Arabic-Indic and thousands separators', () => { assert.deepEqual(numbersIn(T), [85, 32, 1500]); });
test('fact kinds must copy numbers from the text; invented numbers are dropped', () => {
  assert.equal(validateMotion({kind: 'ring', values: [85]}, T).values[0], 85);
  assert.equal(validateMotion({kind: 'ring', values: [90]}, T), null);
  assert.equal(validateMotion({kind: 'ring', values: [150]}, 'ده 150 بالمية'), null, 'ring needs 0-100');
  assert.equal(validateMotion({kind: 'bars', values: [85, 32, 7]}, T).values.length, 2);
  assert.equal(validateMotion({kind: 'bars', values: [85], labels: ['الزراعة', 'مصنع وهمي']}, T).labels.length, 1);
  assert.equal(validateMotion({kind: 'nope'}, T), null);
});
test('illustrative kinds carry no numbers and are flagged non-fact', () => {
  const m = validateMotion({kind: 'fill', values: [42], trend: 'down'}, 'الخزان بيفضى'); assert.deepEqual(m.values, []); assert.equal(m.fact, false);
  assert.equal(validateMotion({kind: 'figure', pose: 'bogus', prop: 'gun', mood: 'x'}, 'x').pose, 'stand');
});
test('director schema drops ungrounded motion; every kind has a component', async () => {
  const base = {type: 'classic', labels: [], arts: [], triggers: [], emphasis: [], keyword: '', asset: '', asset_trigger: ''};
  const v = validateScenePlan({...base, motion_kind: 'gauge', motion_values: [50, 60], motion_labels: [], motion_unit: 'درجة', motion_trend: '', motion_trigger: ''}, {text: 'الأنسب بين 50 و 60 درجة'});
  assert.deepEqual(v.motion.values, [50, 60]);
  const bad = validateScenePlan({...base, motion_kind: 'gauge', motion_values: [70, 80], motion_labels: [], motion_unit: '', motion_trend: '', motion_trigger: ''}, {text: 'الأنسب بين 50 و 60 درجة'});
  assert.equal(bad.motion, null);
  const src = (await import('node:fs')).readFileSync(new URL('../src/Motion.jsx', import.meta.url), 'utf8');
  for (const k of MOTION_KEYS.filter((x) => !FULLSCREEN_KINDS.includes(x))) assert.ok(new RegExp(`\\b${k}: `).test(src), 'component for ' + k);
});
test('beat follows the spoken trigger word; reviewer override wins; none by default', () => {
  const sc = {text: 'الزراعة وصلت 85% بس.'}, words = wordTimings(sc.text, [], 5);
  const m = attachMotion([{}], [sc], [{motion: {kind: 'ring', values: [85], trigger: '85'}}], [], [words], [{start: 0, end: 5.6}]);
  assert.equal(m[0].motion.kind, 'ring'); assert.equal(m[0].motion.note, '');
  assert.equal(chooseMotion(sc, 0, [{motion: {kind: 'ring', values: [85]}}], [{index: 0, sourceText: sc.text, motion: null}]), null);
  assert.equal(chooseMotion({text: 'اشرب ماء كفاية.'}, 0, [], []).kind, 'studioType'); assert.equal(chooseMotion(sc, 0, [], []).kind, 'ring');
  assert.equal(chooseMotion({text: 'الكافيين بيزود الحمض، والنوم بيتلخبط، والضغط بيعلى شوية.'}, 1, [], []).kind, 'studio');
  assert.equal(attachMotion([{}], [sc], [{motion: {kind: 'fill'}}], [], [words], [{start: 0, end: 5.6}])[0].motion.note, 'رسم توضيحي');
});

test('fallback without Groq is narrow and value-safe', async () => {
  const {matchMotion} = await import('../motion.js');
  assert.equal(matchMotion('النسبة وصلت 77% بس.').values[0], 77);
  assert.equal(matchMotion('85% والصناعة 32%'), null, 'two percentages is ambiguous');
  assert.deepEqual(matchMotion('الأنسب بين 50 و 60 درجة').values, [50, 60]);
  assert.equal(matchMotion('السخان بيسخن المية').kind, 'heater');
  assert.equal(matchMotion('السد بيحجز المية').kind, 'dam');
  assert.equal(matchMotion('سدّ الباب'), null);
  assert.equal(matchMotion('اشرب ماء كفاية'), null);
});
test('kinetic scene carries the full sentence words and grounded emphasis', () => {
  const sc = {text: 'الخشونة مش مثبتة.', title: 'ت'}, words = wordTimings(sc.text, [], 4);
  const m = attachMotion([{}], [sc], [{emphasis: ['مثبتة'], motion: {kind: 'kinetic'}}], [], [words], [{start: 0, end: 5}]);
  assert.equal(m[0].motion.words.length, 3); assert.deepEqual(m[0].motion.emphasis, ['مثبتة']); assert.equal(m[0].motion.note, '');
});

test('direct scenes: labels must be copied from the scene text, minimum label count enforced, every kind has a component', async () => {
  const text = 'الناس بتقولك الشحن طول الليل هيبوظ البطارية، بس الموبايلات الحديثة بتوقف الشحن لوحدها.';
  const ok = validateMotion({kind: 'myth', labels: ['الشحن طول الليل', 'البطارية', 'بتوقف الشحن لوحدها']}, text);
  assert.equal(ok.labels.length, 3); assert.equal(ok.fact, false);
  assert.equal(validateMotion({kind: 'myth', labels: ['الشحن طول الليل', 'عبارة مخترعة']}, text), null, 'ungrounded label dropped, below minimum');
  assert.equal(validateMotion({kind: 'choice', labels: ['البطارية']}, text), null);
  assert.equal(validateMotion({kind: 'burst', labels: ['الشحن']}, text).labels[0], 'الشحن');
  const src = (await import('node:fs')).readFileSync(new URL('../src/Direct.jsx', import.meta.url), 'utf8');
  const studio = (await import('node:fs')).readFileSync(new URL('../src/Studio.jsx', import.meta.url), 'utf8');
  const {STUDIO_KINDS} = await import('../src/directKinds.js');
  for (const k of DIRECT_KINDS) {
    if (STUDIO_KINDS.includes(k)) { assert.ok(/export const StudioLayer/.test(studio), 'studio renderer for ' + k); continue; }
    assert.ok(new RegExp(`\\b${k}: S`).test(src), 'component for ' + k);
  }
  // studio scenes do not need labels (typographic mode) and take their labels from the text
  assert.equal(validateMotion({kind: 'studioType', labels: []}, text).kind, 'studioType');
  assert.equal(validateMotion({kind: 'studio', labels: ['الشحن طول الليل', 'عبارة مخترعة']}, text), null, 'studio needs two grounded labels');
  assert.deepEqual(validateMotion({kind: 'studio', labels: ['الشحن طول الليل', 'هيبوظ البطارية']}, text).labels, ['الشحن طول الليل', 'هيبوظ البطارية']);
});
test('direct scene times follow the spoken label word and the pivot word; focus needs a library asset', () => {
  const text = 'الناس بتقولك الشحن طول الليل هيبوظ البطارية، بس الموبايلات الحديثة بتوقف الشحن لوحدها.';
  const words = wordTimings(text, [], 6);
  const m = attachMotion([{}], [{text}], [{motion: {kind: 'myth', labels: ['الشحن طول الليل', 'البطارية', 'بتوقف الشحن لوحدها']}}], [], [words], [{start: 0, end: 6.6}])[0].motion;
  assert.equal(m.times.length, 3); assert.ok(m.times[0] < m.times[1] && m.times[1] < m.times[2]);
  assert.ok(m.pivot > m.times[1] && m.pivot < m.times[2]);
  assert.equal(m.words.length, words.length); assert.equal(m.note, '');
  const none = attachMotion([{}], [{text}], [{motion: {kind: 'focus', labels: ['البطارية']}}], [], [words], [{start: 0, end: 6.6}])[0];
  assert.equal(none.motion, undefined, 'no library picture for this topic, so no focus scene');
  const kt = 'الصوت بيجي من فقاعات غاز في سائل المفصل.', kw = wordTimings(kt, [], 4);
  const f = attachMotion([{}], [{text: kt}], [{motion: {kind: 'focus', labels: ['فقاعات غاز', 'سائل المفصل']}}], [], [kw], [{start: 0, end: 4.6}])[0].motion;
  assert.equal(f.asset.note, 'رسم توضيحي'); assert.equal(f.note, 'رسم توضيحي'); assert.ok(f.asset.focus.bubbles.length);
});

test('screen scene needs the user image; tiles need a headline plus two items; pills come from scene titles', () => {
  const text = 'افتح الإعدادات وادخل على خانة وضع الشحن.', words = wordTimings(text, [], 4);
  const sc = [{text, title: 'شاشة'}, {text: 'x', title: 'سؤال'}];
  const plan = [{motion: {kind: 'screen', labels: ['خانة وضع الشحن', 'الإعدادات']}}];
  assert.equal(attachMotion([{image: ''}, {}], sc, plan, [], [words, []], [{start: 0, end: 5}, {start: 5, end: 8}])[0].motion, undefined);
  const m = attachMotion([{image: 'library/demo-screen.png'}, {}], sc, plan, [], [words, []], [{start: 0, end: 5}, {start: 5, end: 8}])[0].motion;
  assert.equal(m.image, 'library/demo-screen.png'); assert.deepEqual(m.titles, ['شاشة', 'سؤال']); assert.equal(m.titles[m.pillIdx], 'شاشة');
  assert.equal(validateMotion({kind: 'tiles', labels: ['خانة وضع الشحن', 'الإعدادات']}, text), null);
  assert.deepEqual(validateMotion({kind: 'screen', labels: ['الإعدادات'], zoom: [0.2, 0.7]}, text, false).zoom, [0.2, 0.7]);
  assert.equal(validateMotion({kind: 'screen', labels: ['الإعدادات'], zoom: [2, 0.7]}, text, false).zoom, undefined);
});

test('screen scene: reviewer-chosen clip or image wins, video is flagged, bad paths are dropped, zoom kept', () => {
  const text = 'افتح الإعدادات وادخل على خانة وضع الشحن.', words = wordTimings(text, [], 4), sc = [{text}];
  const run = (media, imgs = 'uploads/a.png') => attachMotion([{image: imgs}], sc, [], [{index: 0, sourceText: text, motion: {kind: 'screen', labels: ['الإعدادات'], media, zoom: [0.3, 0.6]}}], [words], [{start: 0, end: 5}])[0].motion;
  const v = run('uploads/rec.mp4'); assert.equal(v.mediaType, 'video'); assert.equal(v.image, 'uploads/rec.mp4'); assert.deepEqual(v.zoom, [0.3, 0.6]);
  assert.equal(run('uploads/b.png').mediaType, 'image'); assert.equal(run('uploads/b.png').image, 'uploads/b.png');
  assert.equal(run('').image, 'uploads/a.png', 'no choice falls back to the alternating image');
  assert.equal(run('../etc/passwd').image, 'uploads/a.png', 'path outside uploads is ignored');
  assert.equal(run('', ''), undefined, 'nothing to show -> no screen scene');
});
