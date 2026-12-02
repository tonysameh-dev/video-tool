import {pickArt, ART_KEYS} from './story-utils.js';

export const VISUAL_TYPES = ['classic', 'process', 'compare', 'cause', 'diagram', 'timeline'];
export const TYPE_LABELS = {classic: 'الرسومات الأصلية', process: 'خطوات مترابطة', compare: 'مقارنة', cause: 'سبب ونتيجة', diagram: 'شرح بعناصر', timeline: 'خط زمني متحرك'};
const compact = (s, max = 56) => {
  const t = String(s || '').replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.lastIndexOf(' ', max - 1);
  return t.slice(0, cut > max / 2 ? cut : max - 1) + '…';
};
const phrases = text => String(text || '').split(/[،,؛;.!؟?]+|\s+(?:ثم|وبعدين|بعدين|بينما|ولكن|لكن|لذلك|وبالتالي|عشان|لأن|بسبب)\s+/).map(s => s.trim()).filter(Boolean);
export function phraseLabels(text) { return phrases(text).map(s => compact(s)).slice(0, 4); }
export function timelineEntries(text) {
  return phrases(text).slice(0, 4).map(phrase => {
    const m = phrase.match(/^(?:(?:في\s+)?(?:عام|سنة)\s+)([0-9٠-٩۰-۹]{3,4})(?:\s*[مMHهـ]?\s*[:：\-–]\s*|\s+)(.+)$/u);
    return m ? {date: compact(m[1], 24), label: compact(m[2], 80)} : {date: '', label: compact(phrase, 80)};
  });
}
export function suggestType(scene) {
  const t = scene.text || '';
  const labels = phraseLabels(t);
  if (labels.length < 2) return 'classic';
  if (timelineEntries(t).filter(e => e.date).length >= 2) return 'timeline';
  if (/مقارنة|مقابل|بينما|ولكن|لكن|بدل/.test(t)) return 'compare';
  if (/لأن|بسبب|عشان|لذلك|وبالتالي|يسبب|يؤدي/.test(t)) return 'cause';
  if (/خطوات|أولاً|أولا|اولاً|ثم|وبعدين|بعدين|في البداية/.test(t)) return 'process';
  if ((scene.art || '').split(',').filter(Boolean).length > 1) return 'diagram';
  return 'classic';
}
export function createVisualPlan(scenes, {mode = 'classic', overrides = []} = {}) {
  const safeMode = [...VISUAL_TYPES, 'mixed'].includes(mode) ? mode : 'classic';
  return scenes.map((scene, index) => {
    const override = Array.isArray(overrides) ? overrides.find(o => o && o.index === index && o.sourceText === scene.text) : null;
    let type = safeMode === 'mixed' ? suggestType(scene) : safeMode;
    if (override && VISUAL_TYPES.includes(override.type)) type = override.type;
    if (safeMode === 'classic') type = 'classic';
    const count = type === 'compare' || type === 'cause' ? 2 : type === 'diagram' ? 3 : 4;
    const entries = timelineEntries(scene.text);
    const supplied = override && Array.isArray(override.labels) ? override.labels.map(s => compact(s, 80)).filter(Boolean) : [];
    const labels = (supplied.length ? supplied : type === 'timeline' ? entries.map(e => e.label) : phraseLabels(scene.text)).slice(0, count);
    if (type !== 'classic' && labels.length < 2) type = 'classic';
    const explicit = String(scene.art || '').split(',').filter(Boolean);
    const forced = override && Array.isArray(override.arts) ? override.arts.filter(k => ART_KEYS.includes(k)) : [];
    const arts = labels.map((label, i) => forced[i] || explicit[i] || pickArt(label) || pickArt(scene.text) || ['bulb', 'gear', 'rocket', 'check'][i % 4]);
    const dates = labels.map((_, i) => compact(override && Array.isArray(override.dates) ? override.dates[i] : supplied.length ? '' : entries[i]?.date, 24));
    return {index, sourceText: scene.text, type, labels, arts, ...(type === 'timeline' ? {dates} : {}), suggested: !override, title: scene.title || ''};
  });
}
