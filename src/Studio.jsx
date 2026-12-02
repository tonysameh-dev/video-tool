import React from 'react';
import {AbsoluteFill, spring} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';

// "Studio" look: dark charcoal stage + orange/cream motion graphics.
// One scene = one composition that builds up: a headline for the phrase being spoken (its words light
// up as they are said), small icon tiles joined by dotted connectors, a thin waveform for the voiceover,
// and quiet chrome (section dashes, watermark, progress bar). Every word and label comes from the scene text.
const {fontFamily: FONT} = loadFont('normal', {weights: ['600', '800', '900'], subsets: ['arabic', 'latin']});

const BG1 = '#2C3140', BG2 = '#20242F', BG3 = '#191C24';
const ORANGE = '#FF7A18', ORANGE2 = '#FFA04D', CREAM = '#F6F2EA', DIM = '#767C8A';
const CARD = '#FBF8F3', INK = '#1E222B';

const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);
const norm = (s) => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const toks = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);

// ---------- glyphs (simple strokes, drawn to read at tile size) ----------
const G = {
  bulb: <g><circle cx="12" cy="10" r="5.2" /><path d="M10 15.5h4M10.6 18h2.8" /></g>,
  phone: <g><rect x="7" y="3" width="10" height="18" rx="2.4" /><path d="M10.5 18.2h3" /></g>,
  doc: <g><path d="M6.5 3.5h7l4 4v13h-11z" /><path d="M13.5 3.5v4h4M9 12h6M9 15.5h6" /></g>,
  check: <g><path d="M4.5 12.5l5 5 10-11" /></g>,
  lock: <g><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" /></g>,
  chart: <g><path d="M4 20h16" /><rect x="6" y="12" width="3.4" height="6" /><rect x="11" y="8" width="3.4" height="10" /><rect x="16" y="4.5" width="3.4" height="13.5" /></g>,
  clock: <g><circle cx="12" cy="12" r="8.2" /><path d="M12 7.5V12l3.2 2" /></g>,
  drop: <g><path d="M12 3.5s6 7 6 10.6a6 6 0 11-12 0C6 10.5 12 3.5 12 3.5z" /></g>,
  heart: <g><path d="M12 20s-7.5-4.6-7.5-9.4A4.3 4.3 0 0112 8a4.3 4.3 0 017.5 2.6C19.5 15.4 12 20 12 20z" /></g>,
  gear: <g><circle cx="12" cy="12" r="3.2" /><path d="M12 3.5v2.6M12 17.9v2.6M4.6 7.9l2.2 1.3M17.2 14.8l2.2 1.3M4.6 16.1l2.2-1.3M17.2 9.2l2.2-1.3" /></g>,
  play: <g><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M10 8.6l6 3.4-6 3.4z" /></g>,
  person: <g><circle cx="12" cy="8" r="3.4" /><path d="M5.5 20c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6" /></g>,
  book: <g><path d="M4.5 5.5h6a2 2 0 012 2v11a2 2 0 00-2-2h-6z" /><path d="M19.5 5.5h-6a2 2 0 00-2 2v11a2 2 0 012-2h6z" /></g>,
  wave: <g><path d="M8 7.5v9M12 4.5v15M16 8.5v7" /></g>,
  star: <g><path d="M12 3.6l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.9l6.1-.7z" /></g>,
  money: <g><rect x="3.5" y="6.5" width="17" height="11" rx="2" /><circle cx="12" cy="12" r="2.6" /></g>,
  target: <g><circle cx="12" cy="12" r="8.2" /><circle cx="12" cy="12" r="3.6" /></g>,
  pill: <g><rect x="4.5" y="9" width="15" height="6" rx="3" transform="rotate(-35 12 12)" /><path d="M9.5 6.5l5 5" transform="rotate(-35 12 12)" /></g>,
  bone: <g><path d="M7 17l10-10" /><circle cx="5.6" cy="18.4" r="2.4" /><circle cx="18.4" cy="5.6" r="2.4" /></g>,
  dot: <g><circle cx="12" cy="12" r="4.2" /></g>,
};
const ICON_RULES = [
  [/فقاع|غاز|هوا|تنفس|ريح/, 'wave'],
  [/فكرة|لمبة|ضوء|عقل|دماغ|تخيل/, 'bulb'],
  [/موبايل|تليفون|هاتف|شاشة|ابليك|تطبيق|انترنت/, 'phone'],
  [/ورق|مستند|ملف|تقرير|دراس|بحث|مقال|صفح|علاق/, 'doc'],
  [/صح|تمام|مظبوط|نجح|افضل|اكشف/, 'check'],
  [/قفل|امان|سري|خصوص|حماي|باسورد/, 'lock'],
  [/نسب|زياد|اكتر|اعلي|تطور|نمو|احصا|رقم|معدل/, 'chart'],
  [/وقت|دقيق|ساع|يوم|شهر|سنة|سنه|ثاني|مدة|مده/, 'clock'],
  [/مية|ماء|سائل|شرب|عطش|جفاف|دم/, 'drop'],
  [/قلب|جسم|صحة|صحه|نبض|وجع|الم|ورم/, 'heart'],
  [/جهاز|اعداد|تنظيم|نظام|طريقة|طريقه|اداة/, 'gear'],
  [/فيديو|تشغيل|شاهد|يوتيوب|مشاهد|ريل/, 'play'],
  [/شخص|ناس|انسان|مريض|دكتور|طفل|انت/, 'person'],
  [/كتاب|مصدر|مرجع|دليل|معلوم/, 'book'],
  [/صوت|كلام|نطق|سمع|تسجيل|بودكاست|موسيق/, 'wave'],
  [/عضم|مفصل|صوابع|خشون/, 'bone'],
  [/نجم|نجاح|مميز|اول/, 'star'],
  [/فلوس|سعر|تكلف|مصاري|جنيه|دولار|ميزاني/, 'money'],
  [/هدف|خطة|خطه/, 'target'],
  [/دوا|علاج|دواء|حبوب|كبسول/, 'pill'],
];
const glyphFor = (label) => {
  const n = norm(label);
  const hit = ICON_RULES.find(([re]) => re.test(n));
  return hit ? hit[1] : 'dot';
};
const Glyph = ({name, size, color}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" style={{display: 'block'}}>{G[name] || G.dot}</svg>
);

// ---------- chrome ----------
const Dashes = ({u, index, total}) => {
  const seg = Math.min(Math.max(total || 1, 3), 8), cur = (index || 0) % seg;
  return (
    <div style={{position: 'absolute', top: u * 0.052, left: u * 0.058, display: 'flex', gap: u * 0.009, flexDirection: 'row-reverse'}}>
      {Array.from({length: seg}, (_, i) => (
        <div key={i} style={{width: u * 0.042, height: Math.max(2, u * 0.0045), borderRadius: 99,
          background: i === cur ? ORANGE : 'rgba(246,242,234,0.22)'}} />
      ))}
    </div>
  );
};

const WaveCard = ({u, t, width, color = ORANGE, bars = 40}) => {
  const h = u * 0.085;
  return (
    <div style={{width, height: h, borderRadius: h * 0.34, background: 'rgba(246,242,234,0.055)',
      border: `1px solid rgba(246,242,234,0.10)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u * 0.0035}}>
      {Array.from({length: bars}, (_, i) => {
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        const live = 0.35 + 0.65 * Math.abs(Math.sin(t * (2.2 + r * 2.6) + i * 0.55));
        const amp = (0.22 + r * 0.78) * live;
        const bw = Math.max(1.6, (width / bars) * 0.34);
        return <div key={i} style={{width: bw, height: h * 0.62 * amp, borderRadius: bw, background: color, opacity: 0.5 + 0.5 * live}} />;
      })}
    </div>
  );
};

const Chrome = ({u, width, height, index, total, dur, t}) => {
  const p = ((index || 0) + cl(t / Math.max(0.1, dur || 5))) / Math.max(1, total || 1);
  const mark = u * 0.032;
  return <>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(3, u * 0.005), background: 'rgba(246,242,234,0.10)'}}>
      <div style={{height: '100%', width: `${cl(p) * 100}%`, background: ORANGE, boxShadow: `0 0 ${u * 0.02}px ${ORANGE}`}} />
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: u * 0.042, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: u * 0.01, opacity: 0.8}}>
      <div style={{width: mark, height: mark, borderRadius: mark * 0.3, background: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg viewBox="0 0 24 24" width={mark * 0.62} height={mark * 0.62}><path d="M9 7l9 5-9 5z" fill="#17191F" /></svg>
      </div>
    </div>
  </>;
};

// ---------- headline: the phrase being spoken, lit word by word ----------
const Line = ({words, f, fps, size, live, popIn}) => {
  const t = f / fps;
  return (
    <div style={{direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline',
      columnGap: size * 0.24, rowGap: size * 0.10, fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.30, textAlign: 'center'}}>
      {words.map((w, i) => {
        const at = Math.round(((w.start != null ? w.start : 0) - 0.05) * fps);
        const k = spring({frame: f - at, fps, config: {damping: 12, stiffness: 180}});
        const isLive = i === live;
        const said = w.start == null || t >= w.start - 0.02;
        return (
          <span key={i} style={{position: 'relative', display: 'inline-block', opacity: said ? 1 : 0.24,
            transform: `translateY(${(1 - cl(k)) * size * 0.20}px)`, color: isLive ? ORANGE : CREAM}}>
            {w.text}
            <span style={{position: 'absolute', left: 0, right: 0, bottom: -size * 0.055, height: Math.max(2, size * 0.042), borderRadius: 99,
              background: ORANGE, opacity: isLive ? 1 : 0, transform: `scaleX(${isLive ? 1 : 0})`, transformOrigin: 'right'}} />
          </span>
        );
      })}
    </div>
  );
};

// ---------- stage: tiles + dotted connectors (build mode) ----------
const BuildStage = ({labels, times, f, fps, u, width, centerY}) => {
  const n = Math.min(labels.length, 4);
  const gap = u * 0.07;
  const tile = Math.min(u * (n <= 2 ? 0.30 : 0.245), (width * 0.84 - gap * (n - 1)) / Math.max(1, n));
  const rowW = tile * n + gap * (n - 1);
  const left0 = (width - rowW) / 2;
  const appear = (i) => (times && times[i] != null ? Math.max(0.25, times[i] - 0.12) : 0.55 + i * 0.85);
  const t = f / fps;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: centerY - tile * 0.5, height: tile * 1.6}}>
      {Array.from({length: n}, (_, i) => (
        <div key={'g' + i} style={{position: 'absolute', left: left0 + i * (tile + gap), top: 0, width: tile, height: tile,
          borderRadius: tile * 0.20, border: `1px solid rgba(246,242,234,0.07)`, background: 'rgba(246,242,234,0.02)'}} />
      ))}
      {Array.from({length: Math.max(0, n - 1)}, (_, i) => {
        const x0 = left0 + i * (tile + gap) + tile, x1 = left0 + (i + 1) * (tile + gap);
        const at = appear(i + 1) - 0.15;
        const p = eo((t - at) / 0.5);
        if (p <= 0) return null;
        return <div key={'c' + i} style={{position: 'absolute', left: x0 + 2, top: tile * 0.5, width: (x1 - x0 - 4) * p,
          height: 2, display: 'flex', alignItems: 'center'}}>
          <div style={{flex: 1, height: 2, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,122,24,0.9) 0 5px, transparent 5px 12px)'}} />
          <div style={{width: Math.max(5, tile * 0.05), height: Math.max(5, tile * 0.05), borderRadius: '50%', background: ORANGE, marginLeft: 1}} />
        </div>;
      })}
      {Array.from({length: n}, (_, i) => {
        const at = appear(i);
        if (t < at) return null;
        const k = spring({frame: f - Math.round(at * fps), fps, config: {damping: 13, stiffness: 150}});
        const sc = 0.74 + 0.26 * cl(k);
        const float = Math.sin(t * 1.1 + i) * tile * 0.012;
        return (
          <div key={'t' + i} style={{position: 'absolute', left: left0 + i * (tile + gap), top: float, width: tile,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tile * 0.11,
            opacity: cl(k * 1.6), transform: `scale(${sc})`, transformOrigin: 'center top'}}>
            <div style={{width: tile, height: tile, borderRadius: tile * 0.20, background: CARD,
              boxShadow: `0 ${tile * 0.07}px ${tile * 0.22}px rgba(0,0,0,0.38)`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Glyph name={glyphFor(labels[i])} size={tile * 0.46} color={ORANGE} />
            </div>
            <div style={{direction: 'rtl', fontFamily: FONT, fontWeight: 800, fontSize: Math.min(u * 0.037, tile * 0.14), color: CREAM,
              textAlign: 'center', lineHeight: 1.22, maxWidth: tile * 1.55}}>{labels[i]}</div>
          </div>
        );
      })}
    </div>
  );
};


// ---------- portrait stage: white cards stacked vertically with a dotted connector ----------
const BuildStack = ({labels, times, f, fps, u, width, height}) => {
  const n = Math.min(labels.length, 4);
  const gap = u * 0.048;
  const cardH = Math.min(u * 0.175, (height * 0.42 - gap * (n - 1)) / Math.max(1, n));
  const cardW = width * 0.84;
  const blockH = cardH * n + gap * (n - 1);
  const top0 = height * 0.515 - blockH / 2;
  const left0 = (width - cardW) / 2;
  const appear = (i) => (times && times[i] != null ? Math.max(0.25, times[i] - 0.12) : 0.55 + i * 0.85);
  const t = f / fps;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: top0, height: blockH}}>
      {Array.from({length: n}, (_, i) => (
        <div key={'g' + i} style={{position: 'absolute', left: left0, top: i * (cardH + gap), width: cardW, height: cardH,
          borderRadius: cardH * 0.26, border: '1px solid rgba(246,242,234,0.07)', background: 'rgba(246,242,234,0.02)'}} />
      ))}
      {Array.from({length: Math.max(0, n - 1)}, (_, i) => {
        const at = appear(i + 1) - 0.15;
        const p = eo((t - at) / 0.5);
        if (p <= 0) return null;
        const y0 = i * (cardH + gap) + cardH;
        return <div key={'c' + i} style={{position: 'absolute', left: width / 2 - 1, top: y0 + 2, width: 2, height: (gap - 4) * p,
          backgroundImage: 'repeating-linear-gradient(180deg, rgba(255,122,24,0.9) 0 5px, transparent 5px 12px)'}} />;
      })}
      {Array.from({length: n}, (_, i) => {
        const at = appear(i);
        if (t < at) return null;
        const k = spring({frame: f - Math.round(at * fps), fps, config: {damping: 13, stiffness: 150}});
        const sc = 0.86 + 0.14 * cl(k);
        const float = Math.sin(t * 1.1 + i) * cardH * 0.02;
        return (
          <div key={'t' + i} style={{position: 'absolute', left: left0, top: i * (cardH + gap) + float, width: cardW, height: cardH,
            borderRadius: cardH * 0.26, background: CARD, display: 'flex', flexDirection: 'row-reverse', alignItems: 'center',
            gap: cardH * 0.22, padding: `0 ${cardH * 0.24}px`, boxSizing: 'border-box',
            boxShadow: `0 ${cardH * 0.10}px ${cardH * 0.30}px rgba(0,0,0,0.34)`, opacity: cl(k * 1.5),
            transform: `scale(${sc})`, transformOrigin: 'center'}}>
            <div style={{width: cardH * 0.66, height: cardH * 0.66, borderRadius: cardH * 0.18, background: 'rgba(255,122,24,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto'}}>
              <Glyph name={glyphFor(labels[i])} size={cardH * 0.40} color={ORANGE} />
            </div>
            <div style={{direction: 'rtl', fontFamily: FONT, fontWeight: 800, fontSize: cardH * 0.315, color: INK, lineHeight: 1.2,
              flex: 1, textAlign: 'right', overflow: 'hidden'}}>{labels[i]}</div>
          </div>
        );
      })}
    </div>
  );
};

// ---------- type mode: one statement building word by word ----------
const TypeStage = ({words, f, fps, u, width}) => {
  const t = f / fps;
  const n = words.length || 1;
  const size = u * (n <= 3 ? 0.125 : n <= 6 ? 0.098 : n <= 10 ? 0.079 : n <= 16 ? 0.064 : 0.054);
  const live = words.findIndex((w, i) => t >= w.start - 0.02 && (!words[i + 1] || t < words[i + 1].start));
  return (
    <div style={{position: 'absolute', left: width * 0.08, right: width * 0.08, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Line words={words} f={f} fps={fps} size={size} live={live} />
    </div>
  );
};

// label -> the same words inside the scene's spoken word list (real timings), so the headline stays in sync
const wordsForLabel = (label, words) => {
  const want = toks(label);
  if (!words || !words.length || !want.length) return want.map((x) => ({text: x, start: null}));
  const head = norm(want[0]).replace(/[،؛؟.,!:"()«»]/g, '');
  let at = -1;
  for (let i = 0; i < words.length; i++) {
    const n = norm(words[i].text).replace(/[،؛؟.,!:"()«»]/g, '');
    if (n === head || (n.length >= 3 && head.length >= 3 && (n.includes(head) || head.includes(n)))) { at = i; break; }
  }
  if (at < 0) return want.map((x) => ({text: x, start: null}));
  const out = [];
  for (let i = at; i < words.length && out.length < want.length; i++) out.push({text: words[i].text, start: words[i].start});
  return out;
};

export const StudioLayer = ({motion, f, fps, width, height}) => {
  const u = Math.min(width, height);
  const t = f / fps;
  const dur = motion.dur || 5;
  const labels = (motion.labels || []).filter(Boolean);
  const words = motion.words || [];
  const mode = motion.mode || (labels.length >= 2 ? 'build' : 'type');
  const p = cl(t / Math.max(0.1, dur));
  const cam = 1 + 0.02 * p;

  // which label is being spoken now (build mode)
  const times = motion.times || [];
  let beat = 0;
  labels.forEach((_, i) => { if (times[i] != null && t >= times[i] - 0.12) beat = i; });
  const headWords = mode === 'build' ? wordsForLabel(labels[beat] || '', words) : words;
  const headLive = headWords.findIndex((w, i) => w.start != null && t >= w.start - 0.02 && (!headWords[i + 1] || headWords[i + 1].start == null || t < headWords[i + 1].start));
  const headSize = (() => {
    const n = headWords.length || 1;
    const base = n <= 3 ? 0.105 : n <= 5 ? 0.086 : n <= 8 ? 0.070 : 0.058;
    return u * base;
  })();
  const stageY = mode === 'build' ? height * 0.50 : height * 0.5;
  const beatAt = mode === 'build' ? (times[beat] != null ? times[beat] : 0) : 0;
  const swap = spring({frame: f - Math.round(Math.max(0, beatAt - 0.05) * fps), fps, config: {damping: 16, stiffness: 140}});
  const waveW = width * 0.60;

  const enter = cl(f / 9);
  return (
    <AbsoluteFill style={{zIndex: 20, overflow: 'hidden', opacity: enter}}>
      <AbsoluteFill style={{background: `linear-gradient(165deg, ${BG1} 0%, ${BG2} 55%, ${BG3} 100%)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 45% at 50% 10%, rgba(255,122,24,0.10) 0%, rgba(255,122,24,0) 70%)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 95% 75% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.30) 100%)'}} />
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: '50% 46%'}}>
        <Dashes u={u} index={motion.index} total={motion.total} />
        {mode === 'build' ? (
          <div style={{position: 'absolute', top: height * 0.150, left: width * 0.09, right: width * 0.09, display: 'flex', justifyContent: 'center',
            opacity: cl(swap * 1.4), transform: `translateY(${(1 - cl(swap)) * u * 0.03}px)`}}>
            <Line words={headWords} f={f} fps={fps} size={headSize} live={headLive} />
          </div>
        ) : null}
        {mode === 'build'
          ? (height > width * 1.15
            ? <BuildStack labels={labels} times={times} f={f} fps={fps} u={u} width={width} height={height} />
            : <BuildStage labels={labels} times={times} f={f} fps={fps} u={u} width={width} centerY={stageY} />)
          : <TypeStage words={words} f={f} fps={fps} u={u} width={width} />}
        <div style={{position: 'absolute', left: (width - waveW) / 2, top: height * (mode === 'build' ? 0.755 : 0.73), width: waveW}}>
          <WaveCard u={u} t={t} width={waveW} />
        </div>
      </AbsoluteFill>
      <Chrome u={u} width={width} height={height} index={motion.index} total={motion.total} dur={dur} t={t} />
    </AbsoluteFill>
  );
};
