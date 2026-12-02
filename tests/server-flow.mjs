// Real HTTP flow test: starts server.js, a mock Groq server and a fake TTS worker. No network, no secrets.
// Run: node tests/server-flow.mjs [--render]   (--render also waits for the final mp4; slow)
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = 3461, MOCK = 3462;
const script = '# مثال\nلما ترتب مذاكرتك، تخلص في وقت أقل.\n\n# مثال\nجدول واضح يريحك، بينما الفوضى تتعبك.';
let groqHits = [];
const mock = http.createServer((req, res) => {
  let body = ''; req.on('data', d => body += d); req.on('end', () => {
    groqHits.push({auth: req.headers.authorization, body: JSON.parse(body)});
    if (process.env.MOCK_FAIL) { res.writeHead(500); return res.end('{}'); }
    const content = {scenes: [
      {i: 0, type: 'cause', labels: ['ترتب مذاكرتك', 'تخلص في وقت أقل'], arts: ['book', 'clock'], triggers: ['ترتب', 'تخلص'], emphasis: [], keyword: ''},
      {i: 1, type: 'compare', labels: ['جدول واضح يريحك', 'الفوضى تتعبك'], arts: ['calendar', 'warning'], triggers: ['جدول', 'الفوضى'], emphasis: [], keyword: ''}]};
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({choices: [{message: {content: JSON.stringify(content)}}]}));
  });
}).listen(MOCK);
const srv = spawn('node', ['server.js'], {cwd: root, env: {...process.env, PORT: String(SERVER), GROQ_API_URL: `http://localhost:${MOCK}/v1/chat/completions`, PATH: path.join(root, 'tests/fixtures') + ':' + process.env.PATH}, stdio: ['ignore', 'pipe', 'pipe']});
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const base = `http://localhost:${SERVER}`;
const post = async (p, b) => { const r = await fetch(base + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(b)}); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw new Error(`NOT JSON from ${p} (${r.status}): ${t.slice(0, 120)}`); } return {r, j}; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = false;
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(base + '/api/health')).ok) break; } catch {} await sleep(300); }
  // 1. plan with director + key
  let {r, j} = await post('/api/story-plan', {script, director: true, groqKey: 'gsk_TEST', visualMode: 'mixed'});
  assert.equal(r.status, 200); assert.equal(j.scenes[0].visual.type, 'cause'); assert.deepEqual(j.scenes[0].visual.arts, ['book', 'clock']); assert.equal(j.scenes[1].visual.type, 'compare');
  assert.equal(groqHits.at(-1).auth, 'Bearer gsk_TEST'); assert.equal(groqHits.at(-1).body.response_format.json_schema.strict, true);
  console.log('ok plan with director');
  // 2. plan without key / director off
  ({r, j} = await post('/api/story-plan', {script, director: true, visualMode: 'mixed'})); assert.equal(r.status, 200); assert.ok(j.note.includes('مفيش مفتاح'));
  const hits = groqHits.length; ({r, j} = await post('/api/story-plan', {script, visualMode: 'mixed'})); assert.equal(r.status, 200); assert.equal(groqHits.length, hits);
  console.log('ok plan fallbacks (no key, director off, no Groq call)');
  // 3. bad input returns JSON error, never HTML
  ({r, j} = await post('/api/story-plan', {script: ''})); assert.equal(r.status, 400); assert.ok(j.error);
  console.log('ok bad input -> JSON');
  // 3b. library asset: regex fallback (director off), reviewer override, no false match
  const kscript = '# طقطقة\nالصوت بيجي من فقاعات غاز في سائل المفصل.\n\n# شرب\nاشرب ماء كفاية كل يوم.';
  ({r, j} = await post('/api/story-plan', {script: kscript, visualMode: 'mixed'}));
  assert.equal(r.status, 200); assert.equal(j.scenes[0].asset, 'finger-joint'); assert.equal(j.scenes[1].asset, ''); assert.ok(j.assets.some(a => a.key === 'finger-joint'));
  ({r, j} = await post('/api/story-plan', {script: kscript, visualMode: 'mixed', visualPlan: [{index: 0, sourceText: j.scenes[0].text, asset: ''}]}));
  assert.equal(j.scenes[0].asset, '');
  console.log('ok library asset: fallback match, override, no false match');
  // 3c. motion component via reviewer override: grounded number kept, UI payload shape
  const mscript = '# نسبة\nالنسبة وصلت 77% بس.';
  ({r, j} = await post('/api/story-plan', {script: mscript, visualMode: 'mixed'})); assert.equal(j.scenes[0].motion.kind, 'ring'); assert.ok(j.motions.length >= 10); ({r, j} = await post('/api/story-plan', {script: '# س\nاشرب ماء كفاية.', visualMode: 'mixed'})); assert.equal(j.scenes[0].motion, null); ({r, j} = await post('/api/story-plan', {script: mscript, visualMode: 'mixed'}));
  ({r, j} = await post('/api/story-plan', {script: mscript, visualMode: 'mixed', visualPlan: [{index: 0, sourceText: j.scenes[0].text, motion: {kind: 'ring', values: [77]}}]}));
  assert.equal(j.scenes[0].motion.kind, 'ring'); assert.equal(j.scenes[0].motion.values[0], 77);
  console.log('ok motion library: list, override, no default motion');
  // 4. full story job: director -> fake TTS -> props
  const before = groqHits.length;
  ({r, j} = await post('/api/story', {script, size: 'shorts', voice: 'ar-EG-SalmaNeural', rate: '+0%', director: true, groqKey: 'gsk_TEST', visualMode: 'mixed', visualPlan: [], images: [], cfg: {}}));
  assert.equal(r.status, 200); assert.ok(j.jobId);
  let job, stages = new Set();
  for (let i = 0; i < 100; i++) { job = await (await fetch(`${base}/api/jobs/${j.jobId}`)).json(); stages.add(job.stage); if (job.status === 'error') break; if (job.progress >= 0.1 && (job.stage || '').includes('رندر')) break; if (job.status === 'done') break; await sleep(500); }
  assert.notEqual(job.status, 'error', 'job error: ' + (job.error || job.stage));
  assert.ok(groqHits.length > before, 'story job called the (mock) Groq director');
  assert.ok([...stages].some(s => (s || '').includes('توليد الصوت')), 'TTS stage reached');
  console.log('ok story job reached render. stages:', [...stages].join(' | '));
  if (process.argv.includes('--render')) {
    for (let i = 0; i < 200 && job.status !== 'done' && job.status !== 'error'; i++) { await sleep(1000); job = await (await fetch(`${base}/api/jobs/${j.jobId}`)).json(); }
    assert.equal(job.status, 'done', job.error || job.stage); console.log('ok final mp4', JSON.stringify(job).slice(0, 200));
  }
  // 5. Groq failure -> job still proceeds
  process.env.MOCK_FAIL = '1';
  ({r, j} = await post('/api/story', {script, size: 'shorts', voice: 'ar-EG-SalmaNeural', director: true, groqKey: 'gsk_TEST', visualMode: 'mixed', visualPlan: [], images: [], cfg: {}}));
  let job2; stages = new Set();
  for (let i = 0; i < 100; i++) { job2 = await (await fetch(`${base}/api/jobs/${j.jobId}`)).json(); stages.add(job2.stage); if (job2.status === 'error' || (job2.stage || '').includes('رندر')) break; await sleep(500); }
  assert.notEqual(job2.status, 'error', 'job error on Groq failure: ' + job2.error);
  console.log('ok Groq failure falls back and job continues');
  ok = true;
} catch (e) { console.error('FAIL', e.message); console.error(log.slice(-1500)); }
finally { srv.kill(); mock.close(); process.exit(ok ? 0 : 1); }
