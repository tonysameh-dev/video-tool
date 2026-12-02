// Small library of clearly schematic illustrations that ship with the tool (no image generation, no API).
// Each asset is shown only when the scene text is literally about it. Matching is deliberately narrow.
export const LIBRARY = {
  'finger-joint': {
    file: 'library/finger-joint.png',
    label: 'مفصل الإصبع',
    note: 'رسم توضيحي',
    // zoom target (fractions of the picture) and where gas-bubble rings pop, for the focus scene
    focus: {w: 430, h: 1165, jx: 0.5, jy: 0.535, bubbles: [[0.425, 0.532], [0.475, 0.53], [0.66, 0.532]]},
    // narrow match: cracking knuckles/finger joints, or gas bubbles in joint fluid
    match: /(?:طقطق|كركع|فرقع|فرقعة|طرقعة|طرقع)\S*\s+(?:ال)?(?:صوابع|إصبع|اصبع|أصابع|اصابع|صباع|مفاصل|مفصل)|(?:صوابع|أصابع|اصابع)\S*\s+(?:ال)?(?:طقطق|كركع)|فقاعات\s+(?:ال)?غاز|سائل\s+(?:ال)?مفصل/u,
    words: ['صوابع', 'اصابع', 'أصابع', 'اصبع', 'إصبع', 'مفصل', 'مفاصل', 'فقاعات', 'طقطق', 'كركع', 'فرقع'],
  },
};
export const LIBRARY_KEYS = Object.keys(LIBRARY);
const norm = (s) => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

// Regex fallback (no director). Returns {key, trigger} or null. trigger = first spoken word that matches.
export function matchAsset(text) {
  const t = String(text || '');
  for (const [key, a] of Object.entries(LIBRARY)) {
    const m = t.match(a.match);
    if (!m) continue;
    const first = m[0].split(/\s+/)[0];
    return {key, trigger: first};
  }
  return null;
}
// Director suggestions are accepted only if the scene text contains one of the asset's topic words.
export function guardAsset(key, text) {
  const a = LIBRARY[key];
  if (!a) return false;
  const n = norm(text);
  return a.words.some((w) => n.includes(norm(w)));
}
export function assetMeta(key, beat) {
  const a = LIBRARY[key];
  return a ? {key, file: a.file, label: a.label, note: a.note, ...(beat != null ? {beat} : {})} : null;
}
