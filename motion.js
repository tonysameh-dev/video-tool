// Parametric motion components. Facts (numbers, labels) must come from the scene text or the reviewer;
// the director only picks the component and copies values. Illustrative kinds carry no numbers.
import {normAr} from './story-utils.js';
import {DIRECT_KINDS, FULLSCREEN_KINDS} from './src/directKinds.js';
import {LIBRARY, LIBRARY_KEYS, guardAsset, matchAsset} from './library.js';

export const MOTION_KINDS = {
  ring:    {fact: true,  need: 1, name: 'حلقة نسبة'},
  bars:    {fact: true,  need: 1, name: 'أعمدة نسب'},
  counter: {fact: true,  need: 1, name: 'عدّاد رقم'},
  gauge:   {fact: true,  need: 1, name: 'مؤشر'},
  dots:    {fact: true,  need: 1, name: 'شبكة نقط'},
  strike:  {fact: true,  need: 1, name: 'عدّ وشطب'},
  fill:    {fact: false, need: 0, name: 'تعبئة خزان (توضيحي)'},
  line:    {fact: false, need: 0, name: 'منحنى (توضيحي)'},
  flow:    {fact: false, need: 0, name: 'تدفق (توضيحي)'},
  columns: {fact: false, need: 0, name: 'مقارنة أعمدة (توضيحي)'},
  heater:  {fact: false, need: 0, name: 'سخان: مقطع وتسخين (توضيحي)'},
  dam:     {fact: false, need: 0, name: 'سد وخزان مياه: مقطع (توضيحي)'},
  kinetic: {fact: false, need: 0, name: 'تايبوجرافي متحرك (نص كامل)'},
  figure:  {fact: false, need: 0, name: 'شخصية عصا (توضيحي)'},
  burst:   {fact: false, need: 0, labels: 1, name: 'افتتاحية: انفجار كلمة + تقويم'},
  myth:    {fact: false, need: 0, labels: 2, name: 'خرافة: ناس بتقول ثم قطع العلاقة'},
  warn:    {fact: false, need: 0, labels: 2, name: 'تحذير: كروت + زر تصرّف'},
  choice:  {fact: false, need: 0, labels: 2, name: 'سؤال للمشاهد: خيارين'},
  screen:  {fact: false, need: 0, labels: 1, name: 'شرح شاشة: صورة/تسجيلك في نافذة + زوم وتسمية'},
  tiles:   {fact: false, need: 0, labels: 3, name: 'بطاقات متوهجة: عنوان + 2 إلى 4 بطاقات'},
  focus:   {fact: false, need: 0, labels: 1, name: 'تكبير على رسم المكتبة + تسميات'},
  studio:  {fact: false, need: 0, labels: 2, name: 'ستوديو: عنوان + أيقونات بخط منقّط'},
  studioType: {fact: false, need: 0, labels: 0, name: 'ستوديو: جملة كبيرة كلمة كلمة'},
};
export const MOTION_KEYS = Object.keys(MOTION_KINDS);
export const MOTION_LIST = MOTION_KEYS.map((key) => ({key, label: MOTION_KINDS[key].name}));
export const POSES = ['stand', 'wave', 'point', 'think', 'cheer', 'slump', 'walk'];
export const PROPS = ['none', 'phone', 'gift', 'coin', 'bag'];
export const MOODS = ['neutral', 'happy', 'sad', 'surprised'];
const TRENDS = ['', 'up', 'down', 'dip'];

const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٬|،(?=\d{3})/g, ',');
export function numbersIn(text) {
  return [...digits(text).matchAll(/\d[\d,]*(?:[.٫]\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '').replace('٫', '.'))).filter(Number.isFinite);
}
const clean = (s, n) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const inText = (l, text) => normAr(text).includes(normAr(l));

// raw: {kind, values, labels, unit, trend, trigger}. strict=true for director output (must be grounded).
export function validateMotion(raw, sceneText, strict = true) {
  if (!raw || !MOTION_KINDS[raw.kind]) return null;
  const k = MOTION_KINDS[raw.kind];
  const nums = numbersIn(sceneText);
  let values = (Array.isArray(raw.values) ? raw.values : []).map(Number).filter(Number.isFinite).slice(0, 4);
  if (k.fact) {
    if (values.length < k.need) return null;
    if (strict) values = values.filter((v) => nums.some((n) => Math.abs(n - v) < 1e-9));
    if (values.length < k.need) return null;
    if (['ring', 'dots'].includes(raw.kind) && (values[0] < 0 || values[0] > 100)) return null;
  } else values = [];
  let labels = (Array.isArray(raw.labels) ? raw.labels : []).map((l) => clean(l, 28)).filter(Boolean).slice(0, 4);
  if (strict) labels = labels.filter((l) => inText(l, sceneText));
  const needLabels = k.labels === 0 ? 0 : (k.labels || 1);
  if (DIRECT_KINDS.includes(raw.kind) && labels.length < needLabels) return null;
  const unit = clean(raw.unit, 28);
  return {
    kind: raw.kind, values, labels,
    unit: strict && unit && !inText(unit, sceneText) ? '' : unit,
    trend: TRENDS.includes(raw.trend) ? raw.trend : '',
    pose: POSES.includes(raw.pose) ? raw.pose : 'stand',
    prop: PROPS.includes(raw.prop) ? raw.prop : 'none',
    mood: MOODS.includes(raw.mood) ? raw.mood : 'neutral',
    trigger: clean(raw.trigger, 30),
    ...(typeof raw.media === 'string' && /^(?:uploads|library)\/[\w.\-]+\.(png|jpe?g|webp|gif|mp4|webm|mov)$/i.test(raw.media) ? {media: raw.media} : {}),
    ...(Array.isArray(raw.zoom) && raw.zoom.length === 2 && raw.zoom.every((v) => Number.isFinite(+v) && +v >= 0 && +v <= 1) ? {zoom: raw.zoom.map(Number)} : {}),
    fact: k.fact,
  };
}

// Narrow no-Groq fallback: only patterns that are unambiguous. Values are copied from the text.
const tokOf = (text, re) => { const m = text.match(re); if (!m) return ''; const t = String(text).split(/\s+/).find((w) => w.includes(m[0].split(/\s+/)[0])); return t || ''; };
export function matchMotion(text) {
  const t = digits(text);
  const pcts = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(?:%|٪|بالمية|في المية)/g)];
  if (pcts.length === 1 && Number(pcts[0][1]) <= 100) return {kind: 'ring', values: [Number(pcts[0][1])], labels: [], unit: '', trigger: tokOf(t, /\d+(?:\.\d+)?\s*(?:%|٪)?/) };
  const g = t.match(/بين\s+(\d+(?:\.\d+)?)\s+(?:و|ولـ?|لـ?)\s*(\d+(?:\.\d+)?)\s*(?:درجة|°)/);
  if (g) return {kind: 'gauge', values: [Number(g[1]), Number(g[2])], labels: [], unit: 'درجة', trigger: g[1]};
  if (/سخان|ثرموستات|غلاية|كاتل/.test(text)) return {kind: 'heater', values: [], labels: [], unit: '', trigger: (text.match(/سخان\S*|ثرموستات\S*|غلاية\S*|كاتل\S*/) || [''])[0]};
  if (/(?:^|[\s،.؟!])(?:ال)?سد(?=[\s،.؟!]|$)|بحيرة\s+ناصر/.test(text)) return {kind: 'dam', values: [], labels: [], unit: '', trigger: (text.match(/(?:ال)?سد(?=[\s،.؟!]|$)/) || [''])[0]};
  return null;
}

// Rule-based extra fallback (no Groq / Groq skipped the scene). Labels are cut from the scene's own words,
// so nothing is invented. Varies the look: opening kinetic text, "A ولا B" choice, 3+ phrase tiles.
const wordsOf = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
const trimLead = (a) => { const out = a.slice(); while (out.length > 1 && /^(?:بقى|طب|طيب|كمان|بس)$/.test(out[0])) out.shift(); return out; };
const partsOf = (t) => String(t || '').split(/[،,؛;.!؟?]+\s*/).map(wordsOf).filter((a) => a.length);
const phrasesOf = (t) => {
  const parts = partsOf(t);
  const cap = parts.length <= 2 ? 5 : 4;
  return parts.map((a) => trimLead(a).slice(0, cap).join(' ')).filter((x) => x.length >= 3);
};

export function ruleMotion(text, i) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  const w = wordsOf(t);
  if (!w.length) return null;
  const phrases = phrasesOf(t, 4);
  // questions with two sides: two tiles side by side in the studio look
  const k = t.search(/\s(?:ولا|أو)\s/);
  if (/[؟?]/.test(t) && k > 0) {
    const left = trimLead(wordsOf(t.slice(0, k)).slice(-3)).join(' ');
    const right = wordsOf(t.slice(k).replace(/^\s*(?:ولا|أو)\s/, '').replace(/[؟?!.،,]+/g, ' ')).slice(0, 3).join(' ');
    if (left && right) return {kind: 'studio', values: [], labels: [left, right], unit: '', trigger: ''};
  }
  // a scene built from three or more short beats: icon tiles that build up
  if (partsOf(t).length >= 3) return {kind: 'studio', values: [], labels: phrases.slice(0, 4), unit: '', trigger: ''};
  // opening statement, or a scene with one long sentence: the sentence itself, word by word
  if (i === 0 && w.length >= 4) return {kind: 'studioType', values: [], labels: [], unit: '', trigger: ''};
  if (phrases.length === 2) return {kind: 'studio', values: [], labels: phrases, unit: '', trigger: ''};
  return {kind: 'studioType', values: [], labels: [], unit: '', trigger: ''};
}

export function chooseMotion(scene, i, dirPlan, overrides) {
  const o = (Array.isArray(overrides) ? overrides : []).find((x) => x && x.index === i && x.sourceText === scene.text && x.motion !== undefined);
  if (o) return o.motion && o.motion.kind ? validateMotion(o.motion, scene.text, false) : null;
  if (dirPlan?.[i]) return dirPlan[i].motion ? validateMotion(dirPlan[i].motion, scene.text, true) : null;
  const fb = matchMotion(scene.text) || ruleMotion(scene.text, i);
  return fb ? validateMotion(fb, scene.text, true) : null;
}

// time (s, relative to the scene) at which the first word of each label is spoken; null when not found
export function labelTimes(labels, words) {
  let from = 0;
  return (labels || []).map((l) => {
    const toks = normAr(l).split(/\s+/).filter(Boolean);
    const at = words.findIndex((w, i) => i >= from && toks.length && (() => { const n = normAr(w.text).replace(/[،؛؟.,!:"()«»]/g, ''); return n === toks[0] || (n.length >= 3 && toks[0].length >= 3 && (n.includes(toks[0]) || toks[0].includes(n))); })());
    if (at < 0) return null;
    from = at;
    return words[at].start;
  });
}
// time of the turning word of a myth ("بس" / "لكن"), or null
export function pivotTime(words) {
  const w = words.find((x) => /^(بس|لكن|لاكن|إلا|الا)$/.test(normAr(x.text).replace(/[،؛.]/g, '')));
  return w ? w.start : null;
}

// section pills for the screen look: up to 5 distinct scene titles, current one lit
export function sectionPills(scenes, i) {
  const titles = [];
  scenes.forEach((s) => { const t = String(s.title || '').trim().slice(0, 14); if (t && !titles.includes(t)) titles.push(t); });
  const cur = String(scenes[i].title || '').trim().slice(0, 14);
  const at = titles.indexOf(cur);
  if (titles.length < 2 || at < 0) return {};
  const from = Math.max(0, Math.min(at - 2, titles.length - 5));
  return {titles: titles.slice(from, from + 5), pillIdx: at - from};
}

export function attachMotion(sceneMeta, scenes, dirPlan, overrides, sceneWords, timeline) {
  sceneMeta.forEach((m, i) => {
    const mo = chooseMotion(scenes[i], i, dirPlan, overrides);
    if (!mo) return;
    const dur = timeline[i].end - timeline[i].start;
    const t = normAr(mo.trigger || '');
    const w = t ? (sceneWords[i] || []).find((x) => { const n = normAr(x.text); return n === t || (t.length >= 3 && n.length >= 3 && (n.includes(t) || t.includes(n))); }) : null;
    const beat = w ? Math.max(0.2, Math.min(w.start - 0.15, Math.max(0.2, dur - 1.5))) : 0.35;
    const isK = mo.kind === 'kinetic';
    const isD = DIRECT_KINDS.includes(mo.kind);
    let asset = null;
    if (mo.kind === 'focus') {
      const key = matchAsset(scenes[i].text)?.key || LIBRARY_KEYS.find((k) => guardAsset(k, scenes[i].text));
      const a = key && LIBRARY[key];
      if (!a || !a.focus) return;
      asset = {file: a.file, focus: a.focus, note: a.note};
    }
    // screen scene: the reviewer's chosen image/clip, else the alternating uploaded image; none -> no screen scene
    const screenFile = mo.kind === 'screen' ? (mo.media || m.image || '') : '';
    if (mo.kind === 'screen' && !screenFile) return;
    const screenVideo = /\.(mp4|webm|mov)$/i.test(screenFile);
    const ws = (sceneWords[i] || []).map((w) => ({text: w.text, start: +w.start.toFixed(2)}));
    m.motion = {...mo, ...(isD ? {dur: +dur.toFixed(2), words: ws, times: labelTimes(mo.labels, ws), pivot: pivotTime(ws), asset, total: scenes.length, index: i, ...(mo.kind === 'screen' ? {image: screenFile, mediaType: screenVideo ? 'video' : 'image'} : {}), ...(mo.kind === 'screen' || mo.kind === 'tiles' ? sectionPills(scenes, i) : {})} : {}), ...(isK ? {words: (sceneWords[i] || []).map((w) => ({text: w.text, start: +w.start.toFixed(2)})), emphasis: (dirPlan?.[i]?.emphasis || []).slice(0, 3), title: scenes[i].title || '', index: i, total: scenes.length, theme: i % 2 ? 'dark' : 'light'} : {}), auto: !(dirPlan?.[i]) && !(Array.isArray(overrides) && overrides.some((x) => x && x.index === i && x.motion !== undefined)), beat: +beat.toFixed(2), note: mo.fact || isK || (isD && mo.kind !== 'focus') ? '' : 'رسم توضيحي'};
  });
  return sceneMeta;
}
