const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toEnDigits = (s) => String(s)
  .replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d))
  .replace(/[٬,]/g, '')
  .replace(/٫/g, '.');

export const normAr = (s) => String(s)
  .replace(/[ً-ْٰـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/[^ء-ي0-9a-zA-Z]/g, '')
  .toLowerCase();

export const ART_ALIASES = {
  clock: ['ساعة', 'وقت', 'clock', 'مؤقت', 'توقيت'],
  hourglass: ['ساعة رملية', 'hourglass', 'انتظار'],
  flask: ['دورق', 'تجربة', 'flask', 'معمل', 'علم', 'كيمياء'],
  chart: ['رسم بياني', 'chart', 'إحصائية', 'نمو', 'أرقام'],
  bulb: ['فكرة', 'لمبة', 'bulb', 'حل'],
  heart: ['قلب', 'heart', 'نبض', 'صحة'],
  coins: ['فلوس', 'coins', 'مال', 'عملات'],
  check: ['صح', 'check', 'صحيح', 'نجاح'],
  cross: ['غلط', 'cross', 'خطأ', 'خرافة', 'ممنوع'],
  magnifier: ['عدسة', 'magnifier', 'بحث', 'سؤال'],
  battery: ['بطارية', 'battery', 'طاقة'],
  drop: ['مياه', 'drop', 'ماء', 'مية', 'قطرة'],
  moon: ['نوم', 'moon', 'قمر', 'ليل'],
  flame: ['نار', 'flame', 'حرق', 'شعلة'],
  target: ['هدف', 'target', 'تركيز'],
  up: ['صعود', 'up', 'ارتفاع', 'تحسن'],
  down: ['هبوط', 'down', 'نزول', 'انخفاض'],
  cup: ['شاي', 'قهوة', 'cup', 'كوب', 'مشروب'],
  brain: ['مخ', 'عقل', 'brain', 'ذاكرة', 'دماغ'],
  phone: ['موبايل', 'هاتف', 'phone', 'شاشة', 'سوشيال'],
  sun: ['شمس', 'sun', 'فيتامين د'],
  dumbbell: ['رياضة', 'تمرين', 'dumbbell', 'جيم', 'دمبل'],
  scale: ['وزن', 'ميزان', 'scale'],
  thermo: ['حرارة', 'ترمومتر', 'thermo', 'حمى', 'سخونية'],
  eye: ['عين', 'eye', 'نظر'],
  pill: ['دواء', 'pill', 'حبوب', 'كبسولة', 'مكمل'],
  shield: ['مناعة', 'shield', 'حماية', 'تنبيه', 'درع'],
  glass: ['كوب مياه', 'glass', 'كباية', 'كوباية'],
  sugar: ['سكر', 'sugar', 'حلويات', 'سكريات'],
  calendar: ['تقويم', 'calendar', 'أيام', 'شهر', 'أسبوع'],
  apple: ['تفاحة', 'apple', 'أكل', 'فاكهة', 'طعام'],
  rocket: ['صاروخ', 'rocket', 'انطلاق', 'إطلاق', 'سرعة'],
  globe: ['كوكب', 'globe', 'العالم', 'الأرض', 'كرة أرضية'],
  book: ['كتاب', 'book', 'قراءة', 'تعليم', 'دراسة كتب'],
  lock: ['قفل', 'lock', 'أمان', 'خصوصية', 'سر'],
  trophy: ['كأس', 'trophy', 'جائزة', 'بطولة', 'فوز'],
  gear: ['ترس', 'gear', 'إعدادات', 'آلية', 'ماكينة'],
  megaphone: ['ميجافون', 'megaphone', 'إعلان', 'تسويق', 'حملة'],
  users: ['ناس', 'users', 'جمهور', 'فريق', 'مجتمع', 'أشخاص'],
  pin: ['دبوس', 'pin', 'مكان', 'موقع جغرافي', 'خريطة'],
  warning: ['تحذير', 'warning', 'خطر', 'احذر', 'مثلث'],
  laptop: ['لاب توب', 'laptop', 'كمبيوتر', 'برمجة', 'كود'],
  stars: ['نجوم', 'stars', 'تقييم', 'جودة'],
  wifi: ['واي فاي', 'wifi', 'إنترنت', 'اتصال', 'شبكة'],
  mic: ['ميكروفون', 'mic', 'بودكاست', 'صوت', 'مقابلة'],
};
export const ART_KEYS = Object.keys(ART_ALIASES);

export function resolveArt(name) {
  const n = normAr(name);
  if (!n) return '';
  for (const k of ART_KEYS) if (normAr(k) === n) return k;
  for (const [k, list] of Object.entries(ART_ALIASES)) if (list.some((a) => normAr(a) === n)) return k;
  return '';
}

export function resolveArts(str) {
  const keys = [];
  for (const part of String(str || '').split(/\s*[+،,؛;|]\s*|\s+و\s+/)) {
    const k = resolveArt(part);
    if (k && !keys.includes(k)) keys.push(k);
    if (keys.length >= 3) break;
  }
  return keys.join(',');
}

const ART_AUTO = [
  ['hourglass', /ساعة رملية|ننتظر|انتظار/],
  ['cross', /خرافة|وهم|كذب|مش صح|غلط|خطأ شائع/],
  ['warning', /تحذير|احذر|خطير|خطر|كارثة|مخاطر|انتبه/],
  ['lock', /قفل|باسورد|كلمة السر|خصوصية|اختراق|سرية|تشفير|أمان/],
  ['rocket', /صاروخ|انطلاق|إطلاق|ينطلق|تسريع|أسرع طريقة|بسرعة كبيرة/],
  ['trophy', /جائزة|بطولة|بطل|فوز|فاز|إنجاز|انتصار|مسابقة/],
  ['megaphone', /إعلان|إعلانات|ترويج|تسويق|حملة|تريند|انتشار/],
  ['mic', /بودكاست|ميكروفون|مقابلة|حلقة|راديو|محاضرة/],
  ['wifi', /إنترنت|واي فاي|اتصال|شبكة|سيجنال|أونلاين/],
  ['laptop', /كمبيوتر|لابتوب|برمجة|كود|تطبيق|موقع إلكتروني|تكنولوجيا|ذكاء اصطناعي|سوفتوير/],
  ['book', /كتاب|كتب|قراءة|مدرسة|مذاكرة|تعلّم|تعلم|كورس|منهج/],
  ['pin', /خريطة|مدينة|القاهرة|الإسكندرية|مصر|سفر|رحلة|عنوان/],
  ['globe', /العالم|كوكب|الأرض|عالمي|دول |بلاد/],
  ['calendar', /\d+\s*(يوم|ايام|أيام|أسبوع|اسبوع|أسابيع|شهر|شهور)|[٠-٩]+\s*(يوم|أيام|أسبوع|شهر)|أسبوعين|شهرين/],
  ['cup', /شاي|قهوة|كافيين|نسكافيه|شاى/],
  ['thermo', /حمى|درجة الحرارة|ارتفاع الحرارة|سخونة الجسم|ترمومتر|دور برد/],
  ['glass', /كوب مياه|كوباية|كباية|كوب ماء/],
  ['moon', /نوم|ننام|منمت|نمت|سهر|أرق|الحلم/],
  ['phone', /موبايل|هاتف|سوشيال|فيسبوك|تيك توك|إنستجرام|الشاشة|شاشات/],
  ['dumbbell', /رياضة|تمرين|تمارين|جيم|عضلات|مشي|ركض/],
  ['scale', /وزن|الميزان|تخسيس|سمنة/],
  ['sugar', /سكر|حلويات|شوكولاتة|سكريات|حلو/],
  ['apple', /تفاح|أكل|طعام|وجبة|فاكهة|خضار|فطار|غداء|عشاء|جوع|دايت/],
  ['brain', /مخ|عقل|ذاكرة|تفكير|دماغ|تركيز/],
  ['heart', /قلب|ضغط الدم|نبض|الدورة الدموية/],
  ['coins', /فلوس|جنيه|دولار|ربح|توفير|سعر|تكلفة|اشتراك|راتب/],
  ['drop', /مياه|ماء|مية|شرب|عطش|ترطيب/],
  ['flask', /تجربة|تجارب|دراسة|علماء|معمل|تحليل|اكتشف/],
  ['sun', /شمس|فيتامين د/],
  ['flame', /حرق|سعرات|نار|حرارة|التهاب|سخونة/],
  ['battery', /طاقة|تعب|إرهاق|نشاط|كسل/],
  ['eye', /عين|عيون|نظر|إضاءة|إجهاد العين/],
  ['pill', /دواء|أدوية|مضاد حيوي|فيتامينات|مكمل|حبوب/],
  ['shield', /مناعة|حماية|فيروس|عدوى|تطعيم|ميكروب/],
  ['target', /هدف|أهداف/],
  ['clock', /ساعة|ساعات|دقيقة|دقايق|ثانية|ثواني|مدة/],
  ['bulb', /فكرة|الحل|السر|تعرف إن|معلومة/],
  ['gear', /إعدادات|آلية|ميكانيزم|ماكينة|آلة|بيشتغل إزاي|طريقة عمل/],
  ['stars', /تقييم|نجوم|نجمة|مراجعة|جودة|ممتاز/],
  ['users', /ناس|أشخاص|جمهور|مجتمع|عيلة|أسرة|أصدقاء|أصحاب|فريق|متابعين|عملاء/],
  ['magnifier', /سؤال|ليه|إزاي|هل |لاحظ|ملاحظة|ابحث/],
  ['check', /حقيقة|صحيح|فعلاً|مثبت/],
  ['up', /يتحسن|تتحسن|يزيد|ترتفع|ارتفاع|نمو/],
  ['down', /يقل|تقل|ينخفض|هبوط|ينزل|انخفاض/],
  ['chart', /نسبة|إحصائ|معدل|بيانات/],
];
export function pickArt(text) {
  const t = String(text || '');
  for (const [k, re] of ART_AUTO) if (re.test(t)) return k;
  return '';
}

const ART_LINE = /^\[\s*(?:رسمة|رسم|art|icon)\s*[:：]\s*(.+?)\s*\]$/i;
export function splitScenes(script, maxChars = 210) {
  const blocks = String(script || '').replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const scenes = [];
  let pendingTitle = '';
  let chapter = '';
  for (const block of blocks) {
    let title = '';
    let art = '';
    const body = [];
    for (const raw of block.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (/^##\s*/.test(line)) chapter = line.replace(/^##\s*/, '').trim();
      else if (/^#\s*/.test(line)) { if (!title) title = line.replace(/^#\s*/, '').trim(); }
      else if (ART_LINE.test(line)) art = resolveArts(line.match(ART_LINE)[1]);
      else body.push(line);
    }
    const rawText = body.join(' ').replace(/\s+/g, ' ').trim();
    const hl = [];
    const kws = [...rawText.matchAll(/\*([^*]+)\*/g)].map((m) => m[1].trim()).filter(Boolean);
    for (const m of rawText.matchAll(/\*([^*]+)\*/g)) for (const w of m[1].split(/\s+/)) { const n = normAr(w); if (n) hl.push(n); }
    const text = rawText.replace(/[*_`]+/g, '').trim();
    if (!text) { if (title) pendingTitle = title; continue; }
    if (!title && pendingTitle) title = pendingTitle;
    pendingTitle = '';

    const sentences = text.split(/(?<=[.!?؟…])\s+/).filter(Boolean);
    let cur = '';
    let first = true;
    const flush = () => {
      if (!cur.trim()) return;
      const t = cur.trim();
      scenes.push({title: first ? title : '', art: first ? art : '', chapter, hl, kw: kws.find((k) => t.includes(k)) || '', text: t});
      first = false;
      cur = '';
    };
    const pieces = [];
    for (const s of sentences) {
      if (maxChars >= 150 || s.length <= maxChars * 1.25) { pieces.push(s); continue; }
      let rest = s;
      while (rest.length > maxChars * 1.25) {
        const cut = [...rest.matchAll(/[،,؛;:]\s+/g)].map((m) => m.index + m[0].length).filter((i) => i >= maxChars * 0.4 && i <= maxChars * 1.25).pop();
        let at = cut;
        if (!at) { const sp = rest.lastIndexOf(' ', Math.floor(maxChars)); at = sp > maxChars * 0.4 ? sp + 1 : Math.floor(maxChars); }
        pieces.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) pieces.push(rest);
    }
    for (const s of pieces) {
      if (cur && (cur.length + s.length + 1) > maxChars) flush();
      cur += (cur ? ' ' : '') + s;
    }
    flush();
  }
  return scenes;
}

const UNITS = ['مليار', 'مليون', 'ألف', 'الف'];
export function detectNumber(text) {
  const t = String(text || '');
  const re = /([0-9٠-٩][0-9٠-٩,٬.٫]*)\s*(%|٪|في المية|في المائة|بالمية|مليار|مليون|ألف|الف)?/g;
  let best = null;
  let m;
  while ((m = re.exec(t))) {
    const value = parseFloat(toEnDigits(m[1]));
    if (!isFinite(value)) continue;
    let unit = m[2] || '';
    let kind = 'count';
    let score = 1;
    if (/%|٪|المية|المائة/.test(unit)) { unit = '%'; score = 5; }
    else if (UNITS.includes(unit)) { score = 4; }
    else if (!unit && Number.isInteger(value) && value >= 1000 && value <= 2100) { kind = 'year'; score = 3; }
    else if (!unit && value >= 10) { score = 2; }
    else continue;
    if (!best || score > best.score) best = {value, unit, kind, score};
  }
  if (!best) return null;
  const {score, ...rest} = best;
  return rest;
}

const EMOJI = [
  [/فلوس|مال|جنيه|دولار|ربح|أرباح|ثروة|دخل|راتب/, '💰'],
  [/نار|حريق|سخن|حرارة/, '🔥'],
  [/فكرة|فكر|إبداع|ابتكار|حل/, '💡'],
  [/وقت|ساعة|دقيقة|سنة|سنين|عام|زمن/, '⏳'],
  [/تاريخ|قديم|حضارة|فرعون|ملك|إمبراطور/, '🏛️'],
  [/علم|تجربة|بحث|دراسة|اكتشاف|عالم/, '🔬'],
  [/قلب|حب|عيلة|أسرة|صديق/, '❤️'],
  [/خطر|تحذير|مشكلة|خطأ|غلط|فشل/, '⚠️'],
  [/نجاح|فوز|بطل|أفضل|إنجاز|هدف/, '🏆'],
  [/سر|غموض|لغز|مخفي/, '🔒'],
  [/مخ|عقل|ذكاء|تفكير|ذاكرة/, '🧠'],
  [/صحة|جسم|رياضة|تمرين|عضل|دكتور|مرض/, '💪'],
  [/أكل|طعام|وجبة|مطبخ|طبخ/, '🍽️'],
  [/سفر|رحلة|طيارة|سياحة|بلد/, '✈️'],
  [/كمبيوتر|تقنية|تكنولوجيا|برمجة|موبايل|إنترنت|ذكاء اصطناعي|AI/i, '💻'],
  [/حرب|معركة|جيش|سلاح/, '⚔️'],
  [/أرض|كوكب|العالم|بيئة|طبيعة/, '🌍'],
  [/فضاء|نجوم|قمر|شمس|مجرة/, '🚀'],
  [/كتاب|قراءة|تعليم|مدرسة|درس|مذاكرة/, '📚'],
  [/فيديو|يوتيوب|قناة|مشاهدة|مشترك/, '🎬'],
  [/نوم|حلم|راحة/, '😴'],
  [/سؤال|ليه|إزاي|إيه هو|هل/, '❓'],
];
const FALLBACK = ['✨', '📌', '🎯', '🔎', '🧩', '⭐'];
export function pickEmoji(text, idx = 0) {
  for (const [re, e] of EMOJI) if (re.test(text)) return e;
  return FALLBACK[idx % FALLBACK.length];
}

export function wordTimings(text, ttsWords, speechDur) {
  const toks = String(text).split(/\s+/).filter(Boolean);
  if (Array.isArray(ttsWords) && ttsWords.length >= Math.max(1, Math.floor(toks.length * 0.6))) {
    const last = ttsWords[ttsWords.length - 1].end || speechDur;
    const k = last > speechDur * 1.15 || last < speechDur * 0.5 ? speechDur / last : 1;
    return ttsWords.map((w) => ({text: w.text, start: +(w.start * k).toFixed(3), end: +(w.end * k).toFixed(3)}));
  }
  const lead = Math.min(0.12, speechDur * 0.05);
  const span = Math.max(0.2, speechDur - lead);
  const weights = toks.map((w) => w.length + 1.5);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = lead;
  return toks.map((w, i) => {
    const d = (weights[i] / total) * span;
    const out = {text: w, start: +acc.toFixed(3), end: +(acc + d).toFixed(3)};
    acc += d;
    return out;
  });
}

export function markHighlights(words, hl, strict = false) {
  const set = new Set(hl || []);
  if (!set.size && !strict) return words;
  return words.map((w) => (set.has(normAr(w.text)) ? {...w, emph: true} : strict ? {...w, emph: false} : w));
}

export function buildSceneMeta(scenes, timeline, images = [], visualPlan = null) {
  const runs = [];
  scenes.forEach((s, i) => {
    if (!s.chapter) return;
    const last = runs[runs.length - 1];
    if (last && last.name === s.chapter && last.to === i - 1) { last.to = i; return; }
    runs.push({name: s.chapter, from: i, to: i});
  });
  const chapOf = (i) => {
    const k = runs.findIndex((r) => i >= r.from && i <= r.to);
    if (k < 0) return null;
    return {
      i: k, n: runs.length, name: runs[k].name, next: runs[k + 1] ? runs[k + 1].name : '',
      cs: +timeline[runs[k].from].start.toFixed(3), ce: +timeline[runs[k].to].end.toFixed(3),
    };
  };
  return scenes.map((s, i) => {
    const num = detectNumber(s.text);
    return {
      idx: i,
      start: +timeline[i].start.toFixed(3),
      end: +timeline[i].end.toFixed(3),
      title: s.title || '',
      emoji: pickEmoji(s.text + ' ' + (s.title || ''), i),
      num,
      art: s.art || '',
      kw: s.kw || '',
      autoArt: s.art ? '' : pickArt(s.text + ' ' + (s.title || '')),
      chap: chapOf(i),
      image: images.length ? images[i % images.length] : '',
      ...(visualPlan?.[i] ? {visual: visualPlan[i]} : {}),
    };
  });
}
