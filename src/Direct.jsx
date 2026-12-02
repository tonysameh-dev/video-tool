import React from 'react';
import {AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, spring, staticFile} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';
import {AudioC} from './audio';
import {StudioLayer} from './Studio';
import {STUDIO_KINDS} from './directKinds';

// "Direct" look: cobalt stage, yellow/coral/blue accents, big pop-in shapes, word-lit caption and tiny click sounds.
// Every on-screen phrase comes from motion.labels (copied from the scene text by the director or typed by the reviewer).
const {fontFamily: FONT} = loadFont('normal', {weights: ['600', '800', '900'], subsets: ['arabic', 'latin']});
const BG = '#071E44', YEL = '#FFC93C', ORG = '#FF6B3D', BLU = '#3FA9F5', GRN = '#4CD08A', RED = '#FF4D5A', CREAM = '#F4EBDD';
const W = 720, H = 1280;
const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);

const Txt = ({children, size = 60, color = CREAM, weight = 900, style}) => (
  <div style={{direction: 'rtl', fontFamily: FONT, fontWeight: weight, fontSize: size, color, lineHeight: 1.25, textAlign: 'center', ...style}}>{children}</div>
);
// shrink long labels so they fit one or two lines
const fit = (text, base) => { const n = String(text).length; return n <= 8 ? base : n <= 14 ? base * 0.82 : n <= 22 ? base * 0.66 : base * 0.54; };
const Pop = ({t, at = 0, children, style, damp = 11, fps}) => {
  const k = spring({frame: Math.round((t - at) * fps), fps, config: {damping: damp, stiffness: 170}});
  if (t < at) return null;
  return <div style={{opacity: cl(k * 2), transform: `scale(${0.6 + 0.4 * k})`, ...style}}>{children}</div>;
};
const Ring = ({cx, cy, t, at, color = BLU, max = 70}) => {
  const p = cl((t - at) / 0.7);
  if (t < at || p >= 1) return null;
  return <div style={{position: 'absolute', left: cx - max * p, top: cy - max * p, width: max * p * 2, height: max * p * 2, borderRadius: '50%', border: `${6 * (1 - p) + 1}px solid ${color}`, opacity: 1 - p}} />;
};
const Burst = ({size, text, color = YEL}) => {
  const pts = Array.from({length: 24}, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 0.62 : 1; return `${50 + Math.cos(a) * 50 * r},${50 + Math.sin(a) * 50 * r}`; }).join(' ');
  return <div style={{position: 'relative', width: size, height: size}}>
    <svg viewBox="0 0 100 100" width={size} height={size}><polygon points={pts} fill={color} /></svg>
    <div style={{position: 'absolute', left: size * 0.2, right: size * 0.2, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Txt size={fit(text, size * 0.26) * (String(text).length > 6 ? 0.8 : 1)} color={BG}>{text}</Txt></div>
  </div>;
};

// label times: spoken time of the label's first word, else spread over the scene
const T = (m, i, dur, n) => (m.times && m.times[i] != null ? Math.max(0.15, m.times[i] - 0.1) : 0.3 + i * Math.max(0.5, (dur * 0.6) / Math.max(1, n)));

const SBurst = ({m, t, dur, fps}) => {
  const L = m.labels, beats = [0.2, 0.9, 1.6];
  const last = beats.filter((b) => t >= b).pop();
  const pulse = last != null ? 1 + 0.25 * Math.max(0, 1 - (t - last) * 5) : 1;
  const day = Math.floor(Math.max(0, t - 0.35) / 0.18) % 7;
  return <>
    <div style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${pulse}) rotate(${Math.sin(t * 9) * 3}deg)`}}>
      <Pop t={t} at={0.05} fps={fps}><Burst size={400} text={L[0]} /></Pop>
    </div>
    {beats.map((b, i) => <Ring key={i} cx={W / 2} cy={320} t={t} at={b} color={YEL} max={270} />)}
    {L[1] ? <Pop t={t} at={T(m, 1, dur, 2)} fps={fps} style={{position: 'absolute', top: 580, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{width: 300, height: 290, borderRadius: 28, background: CREAM, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.5)'}}>
        <div style={{height: 78, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Txt size={fit(L[1], 46)} color="#fff">{L[1]}</Txt></div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 14, padding: '26px 24px', justifyContent: 'center'}}>
          {Array.from({length: 6}, (_, i) => <div key={i} style={{width: 66, height: 66, borderRadius: 16, background: day % 6 >= i ? BLU : '#d9d3c6', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{day % 6 >= i ? <svg width="36" height="36" viewBox="0 0 36 36"><path d="M7 19 L15 27 L29 9" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</div>)}
        </div>
      </div>
    </Pop> : null}
  </>;
};

const SMyth = ({m, t, dur, fps}) => {
  const [claim, concept, verdict] = m.labels;
  const tB = m.pivot != null ? Math.max(0.6, m.pivot - 0.1) : 0;
  if (t < tB) return <>
    <div style={{position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 36}}>
      {[0, 1, 2].map((i) => <Pop key={i} t={t} at={0.1 + i * 0.12} fps={fps}><svg width="120" height="170" viewBox="0 0 120 170"><circle cx="60" cy="42" r="32" fill={CREAM} /><path d="M10 160 Q10 90 60 90 Q110 90 110 160 Z" fill={CREAM} /></svg></Pop>)}
    </div>
    <Pop t={t} at={Math.max(0.5, T(m, 1, dur, 2))} fps={fps} style={{position: 'absolute', top: 480, left: 70, right: 70}}>
      <div style={{background: CREAM, borderRadius: 40, padding: '26px 20px', position: 'relative', transform: `rotate(${Math.sin(t * 7) * 1.5}deg)`}}>
        <Txt size={fit(concept + '؟!', 92)} color={RED}>{concept}؟!</Txt>
        <div style={{position: 'absolute', top: -22, left: '50%', width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderBottom: `26px solid ${CREAM}`, transform: 'translateX(-50%)'}} />
      </div>
    </Pop>
  </>;
  const k = t - tB, p = eo(k / 0.6), brk = eo((k - 0.7) / 0.4);
  const box = (txt, top, color) => <div style={{position: 'absolute', top, left: 130, right: 130, background: color, borderRadius: 34, padding: '18px 10px', minHeight: 100, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Txt size={fit(txt, 54)} color={BG}>{txt}</Txt></div>;
  return <div style={{position: 'absolute', top: 170, left: 0, right: 0, height: 700}}>
    <Pop t={k} at={0} fps={fps}>{box(claim, 0, BLU)}</Pop>
    <Pop t={k} at={0.25} fps={fps}>{box(concept, 470, ORG)}</Pop>
    <svg width={W} height={700} style={{position: 'absolute', top: 0, left: 0}}>
      <line x1={W / 2} y1={130} x2={W / 2} y2={130 + 110 * p} stroke={CREAM} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" opacity={1 - brk * 0.7} />
      <line x1={W / 2} y1={470 - 110 * p} x2={W / 2} y2={470} stroke={CREAM} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" opacity={1 - brk * 0.7} />
      <g opacity={brk} transform={`translate(${W / 2} 290) scale(${0.5 + 0.5 * brk})`}><circle r="60" fill={RED} /><path d="M-26 -26 L26 26 M26 -26 L-26 26" stroke="#fff" strokeWidth="12" strokeLinecap="round" /></g>
    </svg>
    {verdict ? <Pop t={k} at={1.0} fps={fps} style={{position: 'absolute', top: 372, left: 0, right: 0}}><div style={{display: 'flex', justifyContent: 'center'}}><div style={{background: BG, padding: '2px 22px', borderRadius: 18}}><Txt size={fit(verdict, 54)} color={YEL}>{verdict}</Txt></div></div></Pop> : null}
  </div>;
};

const SWarn = ({m, t, dur, fps}) => {
  const [a, b, act, no] = m.labels, n = m.labels.length;
  return <>
    <Pop t={t} at={T(m, 0, dur, n)} fps={fps} style={{position: 'absolute', top: 190, left: 50, width: 300}}>
      <div style={{background: ORG, borderRadius: 36, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="90" height="110" viewBox="0 0 90 110"><path d="M52 4 L14 62 H40 L30 106 L76 44 H48 Z" fill={YEL} stroke={BG} strokeWidth="5" strokeLinejoin="round" /></svg>
        <Txt size={fit(a, 64)} color={BG}>{a}</Txt>
      </div>
    </Pop>
    <Pop t={t} at={T(m, 1, dur, n)} fps={fps} style={{position: 'absolute', top: 190, right: 50, width: 300}}>
      <div style={{background: RED, borderRadius: 36, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r={30 + 14 * (0.5 + 0.5 * Math.sin(t * 5))} fill="#ffd0d0" stroke={BG} strokeWidth="5" /></svg>
        <Txt size={fit(b, 64)} color="#fff">{b}</Txt>
      </div>
    </Pop>
    {act ? <Pop t={t} at={T(m, 2, dur, n)} fps={fps} style={{position: 'absolute', top: 520, left: 110, right: 110}}>
      <div style={{background: GRN, borderRadius: 44, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="100" height="100" viewBox="0 0 100 100"><rect x="34" y="8" width="32" height="84" rx="8" fill="#fff" /><rect x="8" y="34" width="84" height="32" rx="8" fill="#fff" /></svg>
        <Txt size={fit(act, 78)} color={BG}>{act}</Txt>
      </div>
    </Pop> : null}
    {no ? <Pop t={t} at={T(m, 3, dur, n)} fps={fps} style={{position: 'absolute', top: 765, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{position: 'relative', width: 112, height: 112}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: '50%', border: `11px solid ${RED}`, background: BG}} />
        <div style={{position: 'absolute', left: 8, right: 8, top: 52, height: 11, background: RED, transform: 'rotate(-45deg)'}} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Txt size={fit(no, 28)} color={CREAM} style={{maxWidth: 84}}>{no}</Txt></div>
      </div>
    </Pop> : null}
  </>;
};

const SChoice = ({m, t, dur, fps}) => {
  const [a, b, note] = m.labels;
  return <>
    <Pop t={t} at={0.05} fps={fps} style={{position: 'absolute', top: 160, left: 0, right: 0}}><Txt size={190} color={YEL} style={{transform: `rotate(${Math.sin(t * 4) * 6}deg)`}}>؟</Txt></Pop>
    <Pop t={t} at={T(m, 0, dur, 2)} fps={fps} style={{position: 'absolute', top: 500, left: 40, width: 310}}>
      <div style={{background: BLU, borderRadius: 40, padding: '36px 10px', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + 0.03 * Math.sin(t * 6)})`}}><Txt size={fit(a, 62)} color={BG}>{a}</Txt></div>
    </Pop>
    <Pop t={t} at={T(m, 1, dur, 2)} fps={fps} style={{position: 'absolute', top: 500, right: 40, width: 310}}>
      <div style={{background: ORG, borderRadius: 40, padding: '36px 10px', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + 0.03 * Math.sin(t * 6 + 2)})`}}><Txt size={fit(b, 62)} color={BG}>{b}</Txt></div>
    </Pop>
    {note ? <Pop t={t} at={T(m, 2, dur, 3) + 0.2} fps={fps} style={{position: 'absolute', top: 760, left: 30, right: 30}}><Txt size={fit(note, 46)} weight={800}>{note}</Txt></Pop> : null}
  </>;
};

const SFocus = ({m, t, dur, fps}) => {
  const A = m.asset, F = A.focus, [l0, l1, l2] = m.labels, n = m.labels.length;
  const zoom = 1.2 + 1.6 * eo(t / 1.1);
  const IW = 280, IH = IW * (F.h / F.w), boxW = 600, boxH = 700, sc = zoom * boxH / IH;
  const px = (fx) => boxW / 2 + (fx - F.jx) * IW * sc, py = (fy) => boxH / 2 + (fy - F.jy) * IH * sc;
  const t0 = T(m, 0, dur, n), t1 = T(m, 1, dur, n), t2 = T(m, 2, dur, n);
  return <>
    <div style={{position: 'absolute', top: 150, left: (W - boxW) / 2, width: boxW, height: boxH, borderRadius: 40, overflow: 'hidden', background: BG, border: `5px solid ${YEL}`, opacity: cl(t / 0.4), boxShadow: '0 20px 70px rgba(0,0,0,.55)'}}>
      <Img src={staticFile(A.file)} style={{position: 'absolute', width: IW * sc, height: IH * sc, left: boxW / 2 - F.jx * IW * sc, top: boxH / 2 - F.jy * IH * sc}} />
      {F.bubbles.map(([fx, fy], i) => <Ring key={i} cx={px(fx)} cy={py(fy)} t={t} at={t0 + 0.1 + i * 0.22} color="#fff" max={52} />)}
      {t > t0 && F.bubbles.map(([fx, fy], i) => <div key={'b' + i} style={{position: 'absolute', left: px(fx) - 38, top: py(fy) - 38, width: 76, height: 76, borderRadius: '50%', border: `4px solid ${YEL}`, opacity: 0.55 + 0.45 * Math.sin(t * 6 + i)}} />)}
    </div>
    <Pop t={t} at={0.1} fps={fps} style={{position: 'absolute', top: 124, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}><div style={{background: YEL, color: BG, fontFamily: FONT, fontWeight: 900, fontSize: 34, padding: '4px 30px', borderRadius: 999}}>{A.note}</div></Pop>
    {l0 ? <Pop t={t} at={t0} fps={fps} style={{position: 'absolute', top: 245, left: 20}}><div style={{background: BG, border: `4px solid ${YEL}`, borderRadius: 24, padding: '8px 22px'}}><Txt size={fit(l0, 44)} color={YEL}>{l0}</Txt></div></Pop> : null}
    {l1 ? <Pop t={t} at={t1} fps={fps} style={{position: 'absolute', top: 700, right: 14}}><div style={{background: BG, border: `4px solid ${BLU}`, borderRadius: 24, padding: '8px 22px'}}><Txt size={fit(l1, 44)} color={BLU}>{l1}</Txt></div></Pop> : null}
    {l2 ? <Pop t={t} at={t2} fps={fps} style={{position: 'absolute', top: 440, left: 70, right: 70}}>
      <div style={{background: RED, borderRadius: 30, padding: '16px 10px', position: 'relative', transform: 'rotate(-4deg)'}}>
        <Txt size={fit(l2, 64)} color="#fff">{l2}</Txt>
        <div style={{position: 'absolute', left: -10, right: -10, top: '50%', height: 10 * eo((t - t2 - 0.3) / 0.25), background: BG, transform: 'translateY(-50%)'}} />
      </div>
    </Pop> : null}
  </>;
};
const SCENE = {burst: SBurst, myth: SMyth, warn: SWarn, choice: SChoice, focus: SFocus};

const Caption = ({words, t}) => (
  <div style={{position: 'absolute', left: 40, right: 40, top: 890, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', direction: 'rtl', columnGap: 16, rowGap: 6}}>
    {words.map((w, i) => {
      const on = t >= w.start, live = on && (!words[i + 1] || t < words[i + 1].start);
      return <span key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: words.length > 16 ? 44 : 50, lineHeight: 1.3, color: live ? YEL : CREAM, opacity: on ? 1 : 0.28, display: 'inline-block', transform: `scale(${live ? 1.08 : 1})`, textShadow: '0 4px 18px rgba(0,0,0,.6)'}}>{w.text}</span>;
    })}
  </div>
);
const Dust = ({f}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 26}, (_, i) => { const x = (i * 137) % W, y = (H - ((i * 211 + f * (0.4 + (i % 5) * 0.15)) % H)); return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill="#fff" opacity={0.08 + (i % 4) * 0.03} />; })}
  </svg>
);

// click sounds at the moment each label pops (soft; the tool's own bundled sfx)
const Clicks = ({m, fps}) => {
  const n = m.labels.length;
  const ts = m.labels.map((_, i) => T(m, i, 4, n));
  return ts.map((s, i) => <Sequence key={i} from={Math.round(s * fps)} durationInFrames={Math.round(fps * 0.5)}><AudioC src={staticFile('sfx/pop.wav')} volume={0.18} /></Sequence>);
};


// ---------- "glow" screen-explainer look: dark navy, luminous headers, rounded window with the user's image, zoom focus ----------
const GBG = '#050B1A', CY = '#22D3EE', GR = '#4ADE80', YL = '#FACC15';
const HC = [CY, GR, YL];
const Header = ({m, t, fps}) => {
  const c = HC[(m.index || 0) % 3], L = m.labels;
  return <Pop t={t} at={0.1} fps={fps} style={{position: 'absolute', top: 120, left: 40, right: 40}}>
    <Txt size={fit(L[0], 62)} color={c} style={{textShadow: `0 0 28px ${c}99`}}>{L[0]}</Txt>
  </Pop>;
};
const SScreen = ({m, t, dur, fps}) => {
  const L = m.labels, z = m.zoom || [0.5, 0.35];
  const bw = 600, bh = 760, left = (W - bw) / 2, top = 260;
  const tz = m.times && m.times[1] != null ? Math.max(0.8, m.times[1] - 0.2) : Math.max(1.2, dur * 0.35);
  const k = eo((t - tz) / 0.9), sc = 1 + 0.9 * k;
  const fx = z[0] * bw, fy = z[1] * (bh - 40);
  const cur = {x: bw * 0.85 + (fx - bw * 0.85) * eo((t - tz + 0.6) / 0.8), y: bh * 0.9 + (fy - bh * 0.9) * eo((t - tz + 0.6) / 0.8)};
  return <>
    <Header m={m} t={t} fps={fps} />
    <Pop t={t} at={0.25} fps={fps} style={{position: 'absolute', left, top, width: bw, height: bh}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 26, overflow: 'hidden', background: '#0B1530', border: `3px solid ${CY}`, boxShadow: `0 0 50px ${CY}55, 0 24px 70px rgba(0,0,0,.6)`}}>
        <div style={{height: 40, background: '#0F1D3D', display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px'}}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 13, height: 13, borderRadius: '50%', background: c}} />)}
        </div>
        <div style={{position: 'absolute', top: 40, left: 0, right: 0, bottom: 0, overflow: 'hidden'}}>
          <div style={{position: 'absolute', inset: 0, transformOrigin: `${z[0] * 100}% ${z[1] * 100}%`, transform: `scale(${sc})`}}>
            {m.mediaType === 'video'
              ? <Loop durationInFrames={Math.max(1, Math.floor((m.mediaDur || 5) * fps))}><OffthreadVideo src={staticFile(m.image)} muted style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} /></Loop>
              : <Img src={staticFile(m.image)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />}
            {t > tz - 0.2 ? <div style={{position: 'absolute', left: `${Math.max(0, z[0] * 100 - 22)}%`, top: `${Math.max(0, z[1] * 100 - 8)}%`, width: '44%', height: '16%', border: `3px solid ${CY}`, borderRadius: 10, boxShadow: `0 0 24px ${CY}`, opacity: eo((t - tz + 0.2) / 0.3)}} /> : null}
          </div>
        </div>
        <svg width="40" height="40" viewBox="0 0 40 40" style={{position: 'absolute', left: cur.x, top: cur.y + 40, filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.6))'}}><path d="M6 3 L6 30 L13 24 L18 35 L23 33 L18 22 L27 22 Z" fill="#fff" stroke="#111" strokeWidth="2" /></svg>
      </div>
      {L[1] ? <Pop t={t} at={tz + 0.5} fps={fps} style={{position: 'absolute', left: 30, right: 30, top: -26, display: 'flex', justifyContent: 'center'}}><div style={{background: YL, borderRadius: 16, padding: '6px 26px', boxShadow: `0 0 26px ${YL}88`}}><Txt size={fit(L[1], 40)} color="#111" weight={800}>{L[1]}</Txt></div></Pop> : null}
    </Pop>
  </>;
};
const STiles = ({m, t, dur, fps}) => {
  const L = m.labels, tiles = L.slice(1, 5);
  return <>
    <Header m={m} t={t} fps={fps} />
    <div style={{position: 'absolute', top: 300, left: 50, right: 50, display: 'flex', flexWrap: 'wrap', gap: 26, justifyContent: 'center'}}>
      {tiles.map((x, i) => {
        const at = T(m, i + 1, dur, tiles.length + 1), on = t >= at;
        const lit = on && (i === tiles.length - 1 || !(m.times && m.times[i + 2] != null) || t < m.times[i + 2] - 0.1);
        const c = HC[i % 3];
        return <Pop key={i} t={t} at={Math.max(0.2, 0.25 + i * 0.12)} fps={fps} style={{width: 295}}>
          <div style={{height: 170, borderRadius: 26, background: lit ? `${c}22` : '#0F1D3D', border: `3px solid ${on ? c : '#27385c'}`, boxShadow: lit ? `0 0 40px ${c}77` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 10, opacity: on ? 1 : 0.55}}>
            <Txt size={fit(x, 58)} color={on ? c : '#6b7ea3'}>{x}</Txt>
          </div>
        </Pop>;
      })}
    </div>
  </>;
};
const GLOW = {screen: SScreen, tiles: STiles};
const GlowCaption = ({words, t}) => (
  <div style={{position: 'absolute', left: 40, right: 40, top: 1060, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', direction: 'rtl', columnGap: 12, rowGap: 4}}>
    {words.map((w, i) => { const on = t >= w.start, live = on && (!words[i + 1] || t < words[i + 1].start);
      return <span key={i} style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, lineHeight: 1.3, color: live ? CY : CREAM, opacity: on ? 1 : 0.3}}>{w.text}</span>; })}
  </div>
);
const Pills = ({m}) => {
  const ts = m.titles || [], cur = m.index || 0;
  if (ts.length < 2) return null;
  return <div style={{position: 'absolute', top: 52, left: 30, right: 30, display: 'flex', justifyContent: 'center', gap: 10, direction: 'rtl', flexWrap: 'nowrap'}}>
    {ts.map((x, i) => <div key={i} style={{fontFamily: FONT, fontWeight: 800, fontSize: 22, padding: '3px 16px', borderRadius: 999, color: i === m.pillIdx ? '#031018' : '#7f93b8', background: i === m.pillIdx ? CY : '#0F1D3D', boxShadow: i === m.pillIdx ? `0 0 20px ${CY}` : 'none', whiteSpace: 'nowrap'}}>{x}</div>)}
  </div>;
};
const GlowLayer = ({motion, f, fps, width, height}) => {
  const S = GLOW[motion.kind], t = f / fps, dur = motion.dur || 5;
  const k = Math.min(width / W, height / H);
  return <AbsoluteFill style={{zIndex: 20, background: `radial-gradient(circle at 20% 15%, #0B3B5A55 0%, transparent 45%), radial-gradient(circle at 85% 80%, #0B5A4A44 0%, transparent 45%), ${GBG}`, overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: (width - W * k) / 2, top: (height - H * k) / 2, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0'}}>
      <Dust f={f} />
      <Pills m={motion} />
      <S m={motion} t={t} dur={dur} fps={fps} />
      <GlowCaption words={motion.words || []} t={t} />
      <div style={{position: 'absolute', left: 40, right: 40, bottom: 44, height: 8, borderRadius: 4, background: '#ffffff20', overflow: 'hidden', direction: 'rtl'}}><div style={{height: '100%', width: `${(((motion.index || 0) + cl(t / dur)) / Math.max(1, motion.total || 1)) * 100}%`, background: CY, boxShadow: `0 0 14px ${CY}`}} /></div>
      <Clicks m={motion} fps={fps} />
    </div>
  </AbsoluteFill>;
};

export const DirectLayer = ({motion, f, fps, width, height}) => {
  if (STUDIO_KINDS.includes(motion.kind)) return <StudioLayer motion={motion} f={f} fps={fps} width={width} height={height} />;
  if (GLOW[motion.kind]) return <GlowLayer motion={motion} f={f} fps={fps} width={width} height={height} />;
  const S = SCENE[motion.kind];
  if (!S) return null;
  const t = f / fps, dur = motion.dur || 5;
  const k = Math.min(width / W, height / H);
  const seg = Math.min(motion.total || 1, 8), cur = (motion.index || 0) % 8;
  return (
    <AbsoluteFill style={{zIndex: 20, background: `radial-gradient(circle at 50% 38%, #123A7A 0%, ${BG} 62%, #040F24 100%)`, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: (width - W * k) / 2, top: (height - H * k) / 2, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0'}}>
        <Dust f={f} />
        <div style={{position: 'absolute', top: 44, left: 40, right: 40, display: 'flex', gap: 8, direction: 'rtl'}}>
          {Array.from({length: seg}, (_, i) => <div key={i} style={{flex: 1, height: 8, borderRadius: 4, background: i < cur ? YEL : '#ffffff30', overflow: 'hidden'}}>{i === cur ? <div style={{height: '100%', width: `${cl(t / dur) * 100}%`, background: YEL}} /> : null}</div>)}
        </div>
        <S m={motion} t={t} dur={dur} fps={fps} />
        <Caption words={motion.words || []} t={t} />
        <Clicks m={motion} fps={fps} />
      </div>
    </AbsoluteFill>
  );
};
