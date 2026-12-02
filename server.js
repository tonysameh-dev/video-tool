import {directScenes, attachBeats, attachAssets, chooseAsset, DEFAULT_MODEL as GROQ_DEFAULT} from './director.js';
import {LIBRARY} from './library.js';
import {attachMotion, chooseMotion, MOTION_LIST} from './motion.js';
import {createVisualPlan} from './visual-plan.js';
import path from 'path';
import fs from 'fs';
import os from 'os';
import {fileURLToPath} from 'url';
import {spawn, execFile} from 'child_process';
import express from 'express';
import multer from 'multer';
import * as bundler from '@remotion/bundler';
import * as renderer from '@remotion/renderer';
import {DEFAULTS, SIZES, STYLES, PALETTES, GRADES, CAMERAS, TRANSITIONS, FPS} from './src/config.js';
import {splitScenes, wordTimings, buildSceneMeta, markHighlights} from './story-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const UPLOADS = path.join(PUBLIC, 'uploads');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(UPLOADS, {recursive: true});
fs.mkdirSync(OUT, {recursive: true});

const PORT = Number(process.env.PORT || 3400);

const isWin = process.platform === 'win32';
const COMPOSITOR = path.join(ROOT, 'node_modules/@remotion/compositor-' + (
  isWin ? 'win32-x64-msvc' : process.platform === 'darwin' ? 'darwin-x64' : 'linux-x64-gnu'
));

const FFMPEG = process.env.FFMPEG_PATH || (fs.existsSync(path.join(COMPOSITOR, isWin ? 'ffmpeg.exe' : 'ffmpeg'))
  ? path.join(COMPOSITOR, isWin ? 'ffmpeg.exe' : 'ffmpeg')
  : 'ffmpeg');
const FFPROBE = FFMPEG === 'ffmpeg' ? 'ffprobe' : FFMPEG.replace(/ffmpeg(\.exe)?$/, isWin ? 'ffprobe.exe' : 'ffprobe');

const PY = [path.join(ROOT, '.venv/Scripts/python.exe'), path.join(ROOT, '.venv/bin/python'), 'python']
  .find((p) => p === 'python' || fs.existsSync(p));

const run = (cmd, args, opts = {}) => new Promise((resolve, reject) => {
  const child = spawn(cmd, args, {windowsHide: true, ...opts});
  let stdout = '', stderr = '';
  child.stdout?.on('data', (d) => (stdout += d));
  child.stderr?.on('data', (d) => {
    stderr += d;
    if (stderr.length > 30000) stderr = stderr.slice(-20000);
  });
  child.on('error', reject);
  child.on('close', (code) => (code === 0
    ? resolve({stdout, stderr})
    : reject(Object.assign(new Error(`${path.basename(cmd)} خرج بكود ${code}\n${stderr.slice(-1500)}`), {stderr, code}))));
});

const probe = (file) => new Promise((resolve, reject) => {
  execFile(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file],
    {windowsHide: true, maxBuffer: 16 << 20}, (err, stdout) => {
      if (err) return reject(err);
      try {
        const j = JSON.parse(stdout);
        const v = (j.streams || []).find((s) => s.codec_type === 'video');
        const [num, den] = String(v?.avg_frame_rate || v?.r_frame_rate || '30/1').split('/').map(Number);
        resolve({
          duration: parseFloat(j.format?.duration || v?.duration || 0),
          width: v?.width || 0,
          height: v?.height || 0,
          fps: den ? num / den : 30,
          hasAudio: (j.streams || []).some((s) => s.codec_type === 'audio'),
        });
      } catch (e) { reject(e); }
    });
});

const jobs = new Map();
const listeners = new Set();
const slimJob = ({props, story, ...rest}) => rest;
const broadcast = (job) => {
  const payload = `data: ${JSON.stringify({kind: 'job', job: slimJob(job)})}\n\n`;
  for (const res of listeners) {
    try { res.write(payload); } catch { }
  }
};
const update = (id, patch) => {
  const job = jobs.get(id);
  if (!job) return;
  Object.assign(job, patch, {updatedAt: Date.now()});
  broadcast(job);
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const toStatic = (abs) => path.relative(PUBLIC, abs).split(path.sep).join('/');

const app = express();
app.use(express.json({limit: '16mb'}));
app.use(express.static(path.join(ROOT, 'public/ui')));
app.use('/media', express.static(PUBLIC));
app.use('/out', express.static(OUT));

const diskStorage = multer.diskStorage({
  destination: UPLOADS,
  filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname.replace(/[^\w.\-]+/g, '_')}`),
});
const upload = multer({
  storage: diskStorage,
  limits: {fileSize: 6 * 1024 * 1024 * 1024},
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    ffmpeg: FFMPEG,
    python: PY,
    cpus: os.cpus().length,
    freeMemGB: +(os.freemem() / 1e9).toFixed(1),
    version: '1.0',
  });
});

app.get('/api/settings', (req, res) => {
  const music = [];
  const sfxDir = path.join(PUBLIC, 'sfx');
  if (fs.existsSync(sfxDir)) {
    for (const f of fs.readdirSync(sfxDir)) {
      if (/^music_.*\.(wav|mp3|m4a|ogg)$/i.test(f)) {
        music.push({file: 'sfx/' + f, label: f.replace(/^music_|\.\w+$/g, '')});
      }
    }
  }
  res.json({DEFAULTS, SIZES, STYLES, PALETTES, GRADES, CAMERAS, TRANSITIONS, FPS, music});
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({error: 'مفيش ملف مرفوع'});
    const info = await probe(req.file.path);
    if (!info.duration || !info.width) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({error: 'الملف مش فيديو صالح'});
    }
    res.json({
      file: toStatic(req.file.path),
      url: '/media/' + toStatic(req.file.path),
      name: req.file.originalname,
      duration: +info.duration.toFixed(3),
      width: info.width,
      height: info.height,
      fps: +info.fps.toFixed(3),
      hasAudio: info.hasAudio,
      sizeMB: +(req.file.size / 1e6).toFixed(1),
    });
  } catch (e) {
    res.status(500).json({error: String(e.message || e)});
  }
});

const uploadImage = multer({
  storage: diskStorage,
  limits: {fileSize: 25 * 1024 * 1024},
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.mimetype)),
});
app.post('/api/upload-image', uploadImage.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({error: 'الملف لازم يكون صورة (PNG / JPG / WEBP)'});
  res.json({file: toStatic(req.file.path), url: '/media/' + toStatic(req.file.path), name: req.file.originalname});
});

const uploadClip = multer({
  storage: diskStorage,
  limits: {fileSize: 300 * 1024 * 1024},
  fileFilter: (req, file, cb) => cb(null, /^video\/(mp4|webm|quicktime)$/.test(file.mimetype)),
});
// screen recording / clip for the "screen" scene look (shown muted, looped to the scene length; its own audio is never used)
app.post('/api/upload-clip', uploadClip.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({error: 'الملف لازم يكون فيديو (MP4 / WEBM / MOV) لحد 300MB'});
  try {
    const info = await probe(req.file.path);
    if (!(info.duration > 0)) throw new Error('مش قادر أقرا مدة الفيديو');
    res.json({file: toStatic(req.file.path), url: '/media/' + toStatic(req.file.path), name: req.file.originalname, duration: info.duration});
  } catch (e) { try { fs.unlinkSync(req.file.path); } catch {} res.status(400).json({error: String(e.message || e)}); }
});

// motion.media from the reviewer must be a real uploaded file
const MEDIA_RE = /^uploads\/[\w.\-]+\.(png|jpe?g|webp|gif|mp4|webm|mov)$/i;
const cleanMedia = (vp) => (Array.isArray(vp) ? vp.map((o) => {
  if (!o || !o.motion || typeof o.motion !== 'object' || o.motion.media === undefined) return o;
  const m = String(o.motion.media || '');
  return {...o, motion: {...o.motion, media: MEDIA_RE.test(m) && fs.existsSync(path.join(PUBLIC, m)) ? m : ''}};
}) : vp);

app.get('/api/frame', (req, res) => {
  const abs = path.join(PUBLIC, String(req.query.file || ''));
  if (!abs.startsWith(PUBLIC) || !fs.existsSync(abs)) return res.status(404).end();
  const at = Math.max(0, parseFloat(req.query.at || 0));
  const w = Math.min(1920, Math.max(320, parseInt(req.query.w || 960, 10)));
  res.type('image/jpeg');
  const child = spawn(FFMPEG, ['-ss', String(at), '-i', abs, '-frames:v', '1', '-vf', `scale=${w}:-2`,
    '-q:v', '4', '-f', 'image2pipe', 'pipe:1'], {windowsHide: true});
  child.stdout.pipe(res);
  child.on('error', () => { if (!res.headersSent) res.status(500).end(); });
});

app.post('/api/transcribe', async (req, res) => {
  const {file, model = 'small', lang = 'ar'} = req.body || {};
  const abs = path.join(PUBLIC, String(file || ''));
  if (!file || !abs.startsWith(PUBLIC) || !fs.existsSync(abs)) {
    return res.status(400).json({error: 'ملف الفيديو مش موجود'});
  }
  const id = newId();
  jobs.set(id, {id, kind: 'transcribe', status: 'running', progress: 0.02, stage: 'تجهيز الصوت…', createdAt: Date.now()});
  broadcast(jobs.get(id));
  res.json({jobId: id});

  const wav = path.join(os.tmpdir(), `tts_${id}.wav`);
  const outJson = path.join(os.tmpdir(), `tts_${id}.json`);
  try {
    await run(FFMPEG, ['-y', '-i', abs, '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', wav]);
    update(id, {progress: 0.12, stage: `تفريغ الكلام (موديل ${model})…`});

    const child = spawn(PY, [path.join(ROOT, 'scripts/transcribe_worker.py'),
      '--audio', wav, '--out', outJson, '--model', model, '--lang', lang], {windowsHide: true});

    let errLog = '';
    child.stderr.on('data', (d) => {
      errLog = (errLog + d).slice(-20000);
      const hits = [...errLog.matchAll(/مقطع @([\d.]+)s/g)];
      if (hits.length) {
        const last = Number(hits[hits.length - 1][1]);
        update(id, {progress: Math.min(0.92, 0.15 + last / 900), stage: `تفريغ الكلام… وصلنا ${Math.round(last)} ثانية`});
      }
    });
    await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve()
        : reject(new Error(errLog.slice(-1500) || `python خرج بكود ${code}`))));
    });

    const result = JSON.parse(fs.readFileSync(outJson, 'utf8'));
    update(id, {status: 'done', progress: 1, stage: `خلص — ${result.words.length} كلمة`, result});
  } catch (e) {
    update(id, {status: 'error', stage: 'فشل التفريغ', error: String(e.message || e).slice(0, 3000)});
  } finally {
    for (const f of [wav, outJson]) if (fs.existsSync(f)) fs.unlinkSync(f);
  }
});

let bundlePromise = null;
const getBundle = () => {
  if (!bundlePromise) {
    bundlePromise = bundler.bundle({
      entryPoint: path.join(ROOT, 'src/index.jsx'),
      publicDir: PUBLIC,
      onProgress: () => {},
    });
  }
  return bundlePromise;
};

const syncUploads = (bundleDir, props) => {
  try {
    const json = JSON.stringify(props);
    const dst = path.join(bundleDir, 'public', 'uploads');
    fs.mkdirSync(dst, {recursive: true});
    for (const name of fs.readdirSync(UPLOADS)) {
      if (!json.includes('uploads/' + name)) continue;
      const a = path.join(UPLOADS, name);
      const b = path.join(dst, name);
      let same = false;
      try { same = fs.statSync(b).size === fs.statSync(a).size; } catch { same = false; }
      if (!same) fs.copyFileSync(a, b);
    }
  } catch (e) {
    console.warn('[sync]', e.message);
  }
};

let queue = Promise.resolve();
app.post('/api/render', (req, res) => {
  const body = req.body || {};
  if (!body.video) return res.status(400).json({error: 'محتاج فيديو'});
  const id = newId();
  jobs.set(id, {id, kind: 'render', status: 'queued', progress: 0, stage: 'في الطابور…', createdAt: Date.now(), props: body});
  broadcast(jobs.get(id));
  res.json({jobId: id});
  queue = queue.then(() => doRender(id)).catch((e) => update(id, {status: 'error', error: String(e)}));
});

const buildProps = (body) => {
  const p = {...DEFAULTS, ...body};
  const size = SIZES[p.size] || SIZES[DEFAULTS.size];
  p.width = size.width;
  p.height = size.height;
  if (p.thumb) p.thumbImage = '';
  return p;
};

async function doRender(id) {
  const job = jobs.get(id);
  if (!job) return;
  const t0 = Date.now();
  update(id, {status: 'running', stage: 'تجهيز الحزمة…', progress: 0.02, startedAt: t0});
  try {
    const props = buildProps(job.props);
    const bundle = await getBundle();
    if (typeof bundle === 'string' && !/^https?:/.test(bundle)) syncUploads(bundle, props);
    update(id, {stage: 'قياس التركيب…', progress: 0.08});

    const composition = await renderer.selectComposition({serveUrl: bundle, id: 'Pro', inputProps: props});
    const outFile = path.join(OUT, `${id}.mp4`);
    let last = 0;

    await renderer.renderMedia({
      serveUrl: bundle,
      composition,
      inputProps: props,
      outputLocation: outFile,
      codec: 'h264',
      crf: 18,
      x264Preset: 'medium',
      imageFormat: 'jpeg',
      jpegQuality: 94,
      audioCodec: 'aac',
      audioBitrate: '192k',
      concurrency: Math.max(1, Math.min(8, os.cpus().length - 1)),
      overwrite: true,
      onProgress: ({renderedFrames, progress}) => {
        const now = Date.now();
        if (now - last < 500 && progress < 0.999) return;
        last = now;
        const eta = progress > 0.02 ? Math.round(((now - t0) / progress) * (1 - progress) / 1000) : null;
        update(id, {
          progress: 0.08 + progress * 0.9,
          stage: `رندر ${Math.round(progress * 100)}% — فريم ${renderedFrames}/${composition.durationInFrames}` +
            (eta ? ` — باقي ~${eta} ث` : ''),
        });
      },
    });

    let thumbUrl = null;
    if (props.thumb) {
      const thumbFile = path.join(OUT, `${id}_thumb.jpg`);
      try {
        await renderer.renderStill({
          serveUrl: bundle,
          composition,
          inputProps: {...props, progress: false, cta: ''},
          output: thumbFile,
          frame: Math.max(0, Math.min(composition.durationInFrames - 1, Math.round((props.thumbAt || 0) * composition.fps))),
          imageFormat: 'jpeg',
          jpegQuality: 95,
        });
        thumbUrl = '/out/' + path.basename(thumbFile);
      } catch { }
    }

    const sizeMB = +(fs.statSync(outFile).size / 1e6).toFixed(1);
    const elapsed = Math.round((Date.now() - t0) / 1000);
    update(id, {
      status: 'done', progress: 1,
      stage: `تم — ${sizeMB} ميجا في ${elapsed} ثانية`,
      url: '/out/' + path.basename(outFile), thumbUrl, sizeMB, elapsed,
    });
  } catch (e) {
    console.error('[render]', e);
    update(id, {status: 'error', stage: 'فشل الرندر', error: String(e.message || e).slice(0, 4000)});
  }
}


// ---- Script director (Groq). Optional: without a key, or on any failure, the old logic is used. ----
const LIBRARY_LIST = Object.entries(LIBRARY).map(([key, a]) => ({key, label: a.label}));
const cleanKey = (k) => String(k || '').replace(/[^\x21-\x7E]/g, '').replace(/^["']+|["']+$/g, '');
const groqKeys = new Map();
async function runDirector(scenes, key) {
  const model = /^[\w./-]{3,80}$/.test(process.env.GROQ_MODEL || '') ? process.env.GROQ_MODEL : GROQ_DEFAULT;
  const {plan, errors} = await directScenes(scenes, {apiKey: key, model, url: process.env.GROQ_API_URL || undefined});
  for (const [i, d] of Object.entries(plan)) {
    const sc = scenes[Number(i)];
    if (!sc.art && d.arts.length) sc.art = d.arts.join(',');
    if (!sc.kw && d.keyword) sc.kw = d.keyword;
  }
  return {plan, errors};
}
function directorOverrides(scenes, plan, userOverrides) {
  const out = [];
  scenes.forEach((sc, index) => {
    const d = plan[index];
    if (d) out.push({index, sourceText: sc.text, type: d.type, labels: d.labels, arts: d.arts});
  });
  for (const o of Array.isArray(userOverrides) ? userOverrides : []) {
    const k = out.findIndex((x) => x.index === o?.index);
    if (k >= 0) out.splice(k, 1);
    out.push(o);
  }
  return out;
}
const visualModeFor = (b, hasPlan) => (hasPlan && (!b.visualMode || ['classic', 'mixed'].includes(b.visualMode)) ? 'mixed' : (b.visualMode || 'classic'));

app.post('/api/story-plan', async (req, res) => {
  const b = req.body || {};
  const script = String(b.script || '').trim();
  if (!script) return res.status(400).json({error: 'اكتب السكريبت الأول'});
  const disclaimer = '\n\n# تنبيه\n[رسمة: درع]\nالمعلومات في الفيديو للتوعية فقط، ولا تغني عن استشارة الطبيب.';
  const scenes = splitScenes(script + (b.disclaimer ? disclaimer : ''), b.fast ? 85 : 210);
  if (scenes.length > 600) return res.status(400).json({error: 'السكريبت طويل جداً'});
  let plan = {}, note = 'اقتراحات بصرية للمراجعة. الخطة لا تولّد صوت ولا تغيّر النص المنطوق.';
  const key = cleanKey(b.groqKey || process.env.GROQ_API_KEY);
  if (b.director && key) {
    const r = await runDirector(scenes, key);
    plan = r.plan;
    if (r.errors.length) note += ' (Groq: ' + (Object.keys(plan).length ? 'بعض المشاهد' : 'كل المشاهد') + ' رجعت للطريقة العادية)';
  } else if (b.director) note += ' (مفيش مفتاح Groq، استُخدمت الطريقة العادية)';
  const hasPlan = Object.keys(plan).length > 0;
  b.visualPlan = cleanMedia(b.visualPlan);
  const vp = createVisualPlan(scenes, {mode: visualModeFor(b, hasPlan), overrides: directorOverrides(scenes, plan, b.visualPlan)});
  res.json({scenes: scenes.map((s, i) => ({index: i, text: s.text, title: s.title, art: s.art, visual: vp[i], asset: chooseAsset(s, i, plan, b.visualPlan)?.key || '', motion: chooseMotion(s, i, plan, b.visualPlan)})), assets: LIBRARY_LIST, motions: MOTION_LIST, note});
});

const geminiKeys = new Map();
app.post('/api/story', (req, res) => {
  const b = req.body || {};
  if (!String(b.script || '').trim()) return res.status(400).json({error: 'اكتب السكريبت الأول'});
  const id = newId();
  const {geminiKey, groqKey, ...storyBody} = b;
  if (groqKey) groqKeys.set(id, cleanKey(groqKey));
  if (geminiKey) geminiKeys.set(id, String(geminiKey).replace(/[^\x21-\x7E]/g, '').replace(/^["']+|["']+$/g, ''));
  jobs.set(id, {id, kind: 'render', status: 'queued', progress: 0, stage: 'في الطابور…', createdAt: Date.now(), story: storyBody});
  broadcast(jobs.get(id));
  res.json({jobId: id});
  queue = queue.then(() => doStory(id)).catch((e) => update(id, {status: 'error', error: String(e)}));
});

async function doStory(id) {
  const job = jobs.get(id);
  if (!job) return;
  const b = job.story || {};
  const work = path.join(os.tmpdir(), `story_${id}`);
  update(id, {status: 'running', progress: 0.01, stage: 'تقسيم السكريبت لمشاهد…', startedAt: Date.now()});
  try {
    const DISCLAIMER = '\n\n# تنبيه\n[رسمة: درع]\nالمعلومات في الفيديو للتوعية فقط، ولا تغني عن استشارة الطبيب.';
    const scenes = splitScenes(String(b.script || '') + (b.disclaimer ? DISCLAIMER : ''), b.fast ? 85 : 210);
    if (!scenes.length) throw new Error('السكريبت فاضي');
    if (scenes.length > 600) throw new Error('السكريبت طويل جداً (أكتر من 600 مشهد) — قسّمه على فيديوهين');
    fs.mkdirSync(work, {recursive: true});
    fs.writeFileSync(path.join(work, 'scenes.json'), JSON.stringify(scenes.map((s, i) => ({id: i, text: s.text}))));
    let dirPlan = {};
    const groqKey = cleanKey(groqKeys.get(id) || process.env.GROQ_API_KEY);
    groqKeys.delete(id);
    if (b.director) {
      if (groqKey) {
        update(id, {progress: 0.02, stage: 'Groq بيفهم السكريبت ويختار المشاهد…'});
        const r = await runDirector(scenes, groqKey);
        dirPlan = r.plan;
        const n = Object.keys(r.plan).length;
        const dn = r.errors.length
          ? (n ? `Groq اشتغل على ${n} من ${scenes.length} مشهد والباقي بالطريقة العادية` : 'Groq فشل في كل المشاهد، الفيديو اتعمل بالطريقة العادية') + ' (' + String(r.errors[0] || '').slice(0, 120) + ')'
          : `Groq اشتغل على ${n} من ${scenes.length} مشهد`;
        update(id, {directorNote: dn, ...(r.errors.length ? {stage: 'Groq مردّش على بعض المشاهد — بنكمّل بالطريقة العادية لها…'} : {})});
      } else update(id, {directorNote: 'المخرج الذكي مش اشتغل: مفيش مفتاح Groq وصل للسيرفر', stage: 'مفيش مفتاح Groq — بنكمّل بالطريقة العادية…'});
    } else update(id, {directorNote: 'المخرج الذكي مقفول: الفيديو بالطريقة العادية'});

    const isGem = /^gemini:[A-Za-z]{3,20}$/.test(b.voice || '');
    const voice = isGem ? b.voice.slice(7)
      : (/^[A-Za-z]{2,3}-[A-Za-z]{2,4}-\w+Neural$/.test(b.voice || '') ? b.voice : 'ar-EG-SalmaNeural');
    const gemKey = String(geminiKeys.get(id) || process.env.GEMINI_API_KEY || '').replace(/[^\x21-\x7E]/g, '').replace(/^["']+|["']+$/g, '');
    geminiKeys.delete(id);
    if (isGem && gemKey.length > 0 && gemKey.length < 10) {
      throw new Error(`مفتاح Gemini قصير أوي (${gemKey.length} حرف) — انسخه كامل من aistudio.google.com/apikey`);
    }
    const useGem = isGem && gemKey.length >= 10;
    const ttsProvider = useGem ? 'gemini' : 'edge';
    const ttsVoice = useGem ? voice : (/^[A-Za-z]{2,3}-[A-Za-z]{2,4}-\w+Neural$/.test(b.voice || '') ? b.voice : 'ar-EG-SalmaNeural');
    if (isGem && !useGem) update(id, {stage: 'مفيش مفتاح Gemini — بنكمّل بالصوت المجاني (سلمى)…'});
    const rate = /^[+-]\d{1,2}%$/.test(b.rate || '') ? b.rate : '+0%';

    update(id, {progress: 0.03, stage: `توليد الصوت لـ ${scenes.length} مشهد…`});
    const pyEnv = {...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1', ...(useGem ? {GEMINI_API_KEY: gemKey} : {})};
    const pace = b.rate === '-10%' ? 'slow' : b.rate === '+10%' ? 'fast' : 'normal';
    const runTts = () => new Promise((resolve, reject) => {
      const child = spawn(PY, ['-u', path.join(ROOT, 'scripts/tts_worker.py'),
        '--in', path.join(work, 'scenes.json'), '--outdir', work, '--voice', ttsVoice, '--rate', rate, '--fix', b.fixPron === false ? '0' : '1', '--root', ROOT,
        '--provider', ttsProvider, '--pace', pace, '--tone', ['excited', 'hype'].includes(b.tone) ? b.tone : 'calm', '--gemini-model', /^[\w.-]{3,60}$/.test(b.geminiModel || '') ? b.geminiModel : (process.env.GEMINI_TTS_MODEL || 'gemini-3.1-flash-tts-preview')], {windowsHide: true, env: pyEnv});
      let errLog = '';
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (d) => {
        errLog = (errLog + d).slice(-8000);
        const hits = [...errLog.matchAll(/مشهد (\d+)\/(\d+)/g)];
        if (hits.length) {
          const [, n, tot] = hits[hits.length - 1];
          update(id, {progress: 0.03 + 0.37 * (Number(n) / Number(tot)), stage: `توليد الصوت… مشهد ${n}/${tot}`});
        }
      });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve()
        : reject(new Error(errLog.slice(-1200) || `python خرج بكود ${code}`))));
    });
    try {
      await runTts();
    } catch (e) {
      if (!/edge_tts|edge-tts/.test(String(e.message))) throw e;
      update(id, {progress: 0.03, stage: 'بيسطّب مكتبة الصوت edge-tts (مرة واحدة بس)…'});
      await run(PY, ['-m', 'pip', 'install', 'edge-tts'], {env: pyEnv});
      await runTts();
    }
    const result = JSON.parse(fs.readFileSync(path.join(work, 'result.json'), 'utf8'));

    update(id, {progress: 0.42, stage: 'تجميع الصوت وتظبيط التوقيت…'});
    const PAD = 0.5;
    const strictHl = scenes.some((sc) => sc.hl && sc.hl.length);
    let t = 0;
    const words = [];
    const sceneWords = [];
    const timeline = [];
    const listLines = [];
    for (let i = 0; i < scenes.length; i++) {
      const wav = path.join(work, `${i}.wav`);
      await run(FFMPEG, ['-y', '-i', fs.existsSync(path.join(work, `${i}.gem.wav`)) ? path.join(work, `${i}.gem.wav`) : path.join(work, `${i}.mp3`), '-af', `apad=pad_dur=${PAD}`, '-ar', '24000', '-ac', '1', wav]);
      const d = (await probe(wav)).duration;
      const speech = Math.max(0.3, d - PAD);
      const timed = markHighlights(wordTimings(scenes[i].text, result[String(i)]?.words, speech), scenes[i].hl, strictHl);
      sceneWords[i] = timed;
      for (const w of timed) {
        words.push({...w, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3)});
      }
      timeline.push({start: t, end: t + d});
      listLines.push(`file '${i}.wav'`);
      t += d;
      if (i % 5 === 0) update(id, {progress: 0.42 + 0.1 * (i / scenes.length)});
    }
    fs.writeFileSync(path.join(work, 'list.txt'), listLines.join('\n'));
    const narrationAbs = path.join(UPLOADS, `narration_${id}.wav`);
    await run(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', narrationAbs], {cwd: work});

    const images = (Array.isArray(b.images) ? b.images : []).filter((f) => typeof f === 'string'
      && f.startsWith('uploads/') && !f.includes('..') && fs.existsSync(path.join(PUBLIC, f)));
    const cfg = b.cfg && typeof b.cfg === 'object' ? b.cfg : {};
    const size = SIZES[b.size] ? b.size : 'shorts';
    const vertical = SIZES[size].height > SIZES[size].width;
    const hasDir = Object.keys(dirPlan).length > 0;
    b.visualPlan = cleanMedia(b.visualPlan);
    const vplan = createVisualPlan(scenes, {mode: visualModeFor(b, hasDir), overrides: directorOverrides(scenes, dirPlan, b.visualPlan)});
    const sceneMeta = buildSceneMeta(scenes, timeline, images, vplan);
    attachBeats(sceneMeta, dirPlan, sceneWords, timeline);
    attachAssets(sceneMeta, scenes, dirPlan, b.visualPlan, sceneWords, timeline);
    attachMotion(sceneMeta, scenes, dirPlan, b.visualPlan, sceneWords, timeline);
    for (const m of sceneMeta) {
      if (m.motion && m.motion.mediaType === 'video') {
        try { m.motion.mediaDur = +(await probe(path.join(PUBLIC, m.motion.image))).duration.toFixed(2); } catch { m.motion = undefined; }
      }
    }
    job.props = {
      ...cfg,
      size,
      style: 'explainer',
      place: vertical ? 'mid' : 'bottom',
      progress: false,
      video: '',
      narration: toStatic(narrationAbs),
      words,
      scenes: sceneMeta,
      duration: +(t + 1.2).toFixed(2),
      segments: [],
      elements: [],
      grade: 'none',
      grain: false,
      cut: false,
      thumbAt: Math.min(2, t / 2),
    };
  } catch (e) {
    console.error('[story]', e);
    update(id, {status: 'error', stage: 'فشل تجهيز الفيديو', error: String(e.message || e).slice(0, 3000)});
    return;
  } finally {
    fs.rm(work, {recursive: true, force: true}, () => {});
  }
  await doRender(id);
}

app.get('/api/jobs', (req, res) => {
  res.json([...jobs.values()]
    .filter((j) => j.kind === 'render')
    .slice(-20).reverse()
    .map(slimJob));
});

app.get('/api/jobs/:id', (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j) return res.status(404).json({error: 'مش موجود'});
  res.json(slimJob(j));
});

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.write('retry: 2000\n\n');
  listeners.add(res);
  req.on('close', () => listeners.delete(res));
});

app.delete('/api/uploads/:name', (req, res) => {
  const abs = path.join(UPLOADS, path.basename(req.params.name));
  if (fs.existsSync(abs)) fs.unlinkSync(abs);
  res.json({ok: true});
});

// Any unexpected error in an /api route returns JSON (never an HTML error page the UI cannot parse).
app.use('/api', (err, req, res, next) => {
  console.error('[api]', err);
  if (res.headersSent) return next(err);
  res.status(err.status || err.statusCode || 500).json({error: 'مشكلة في السيرفر: ' + String(err.message || err).slice(0, 300)});
});
app.listen(PORT, () => {
  console.log(`\n  أداة الفيديو شغالة على:  http://localhost:${PORT}\n`);
});
