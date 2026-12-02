import test from 'node:test';
import assert from 'node:assert/strict';
import {directScenes, validateScenePlan, resolveBeats, grounded, parsePlan} from '../director.js';
import {createVisualPlan} from '../visual-plan.js';

const scene = {text: 'عند التمرين تتقطع ألياف العضلة، ثم يصلحها الجسم فتكبر العضلة'};
const mock = (content, status = 200) => async (url, opts) => {
  mock.calls.push({url, opts});
  return {ok: status === 200, status, json: async () => ({choices: [{message: {content: JSON.stringify(content)}}]})};
};
mock.calls = [];

test('valid plan is accepted; labels must come from the scene text', () => {
  const v = validateScenePlan({type: 'cause', labels: ['تقطع ألياف العضلة', 'الجسم يصلحها'], arts: ['dumbbell', 'heart', 'bogus'], triggers: ['تتقطع', 'يصلحها'], emphasis: ['العضلة', 'كلمة غريبة'], keyword: ''}, scene);
  assert.equal(v.type, 'cause'); assert.deepEqual(v.arts, ['dumbbell', 'heart']); assert.deepEqual(v.emphasis, ['العضلة']);
  const bad = validateScenePlan({type: 'cause', labels: ['يسبب السرطان فورا', 'تناول دواء كذا'], arts: [], triggers: [], emphasis: [], keyword: ''}, scene);
  assert.equal(bad.type, 'classic'); assert.deepEqual(bad.labels, []);
});
test('HTML, long labels and unknown types are bounded', () => {
  const v = validateScenePlan({type: 'weird', labels: ['<b>x</b>'], arts: ['heart'], triggers: [], emphasis: [], keyword: 'x'}, scene);
  assert.equal(v.type, 'classic'); assert.deepEqual(v.arts, ['heart']); assert.equal(v.keyword, '');
});
test('grounded tolerates Arabic prefixes', () => { assert.ok(grounded('العضلة', scene.text)); assert.ok(!grounded('الكبد', scene.text)); });
test('directScenes sends strict json_schema to Groq with bearer key and returns validated plan', async () => {
  mock.calls = [];
  const out = await directScenes([scene], {apiKey: 'gsk_TESTKEY', fetchImpl: mock({scenes: [{i: 0, type: 'cause', labels: ['تقطع ألياف العضلة', 'الجسم يصلحها'], arts: ['dumbbell', 'heart'], triggers: ['تتقطع', 'يصلحها'], emphasis: [], keyword: ''}]})});
  assert.equal(mock.calls[0].url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(mock.calls[0].opts.headers.Authorization, 'Bearer gsk_TESTKEY');
  const body = JSON.parse(mock.calls[0].opts.body);
  assert.equal(body.response_format.type, 'json_schema'); assert.equal(body.response_format.json_schema.strict, true);
  assert.equal(out.plan[0].type, 'cause'); assert.deepEqual(out.errors, []);
});
test('failure, junk output and missing key never throw and return no plan', async () => {
  assert.deepEqual((await directScenes([scene], {apiKey: '', fetchImpl: mock({})})).plan, {});
  const f = await directScenes([scene], {apiKey: 'gsk_SECRET', fetchImpl: mock({}, 400)});
  assert.deepEqual(f.plan, {}); assert.ok(f.errors.length);
  const thrower = async () => { throw new Error('boom gsk_SECRET'); };
  const t = await directScenes([scene], {apiKey: 'gsk_SECRET', fetchImpl: thrower});
  assert.ok(!JSON.stringify(t.errors).includes('gsk_SECRET'));
  assert.deepEqual(parsePlan('not json', [scene], 0), {});
});
test('beats follow the real word timings and stay ordered', () => {
  const words = ['عند', 'التمرين', 'تتقطع', 'ألياف', 'العضلة،', 'ثم', 'يصلحها', 'الجسم'].map((text, i) => ({text, start: i * 0.5, end: i * 0.5 + 0.4}));
  const b = resolveBeats(['تتقطع', 'يصلحها'], 2, words, 4);
  assert.ok(b[0] <= 0.5 && b[1] > b[0] && Math.abs(b[1] - (3 - 0.12)) < 0.01);
  const f = resolveBeats(['غير موجود', ''], 2, words, 4);
  assert.ok(f[1] >= f[0] + 0.25);
  assert.equal(resolveBeats(['x'], 1, [], 3), null);
});
test('director output plugs into the existing visual plan with forced arts', () => {
  const v = createVisualPlan([scene], {mode: 'mixed', overrides: [{index: 0, sourceText: scene.text, type: 'cause', labels: ['تقطع ألياف العضلة', 'الجسم يصلحها'], arts: ['dumbbell', 'heart']}]})[0];
  assert.equal(v.type, 'cause'); assert.deepEqual(v.arts, ['dumbbell', 'heart']);
});
