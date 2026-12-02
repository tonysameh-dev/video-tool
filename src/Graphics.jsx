import React from 'react';
import {AudioC} from './audio';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const draw = (p) => ({pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - eo(p), opacity: p > 0 ? 1 : 0});
const gradOf = (C) => (C.el.color || C.col === C.col2 ? C.col : `linear-gradient(135deg, ${C.col}, ${C.col2})`);
const shadow = {filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.55))'};
const textOutline = '2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 6px 14px rgba(0,0,0,0.5)';

const Svg = ({C, children}) => (
  <svg width={C.W} height={C.H} style={{position: 'absolute', left: 0, top: 0, ...shadow}}>{children}</svg>
);
const stroke = (C) => ({fill: 'none', stroke: C.col, strokeWidth: 10 * C.u, strokeLinecap: 'round', strokeLinejoin: 'round'});

const Pill = ({C, x, y, text, dy = '-50%'}) => (
  <div
    style={{
      position: 'absolute', left: x, top: y, transform: `translate(-50%, ${dy}) scale(${0.8 + 0.2 * eo(C.f / (0.3 * C.fps))})`,
      opacity: eo(C.f / (0.3 * C.fps)), direction: 'rtl', fontFamily: C.font, fontWeight: 800,
      fontSize: 42 * C.u, background: gradOf(C), color: C.S.accentText, padding: `${8 * C.u}px ${24 * C.u}px`,
      borderRadius: 14 * C.u, whiteSpace: 'nowrap', boxShadow: '0 6px 18px rgba(0,0,0,0.4)',
    }}
  >
    {text}
  </div>
);

const Circle = ({C}) => {
  const {el, W, H} = C;
  const cx = (el.x / 100) * W, cy = (el.y / 100) * H;
  const rx = ((el.w || 30) / 200) * W, ry = ((el.h || 12) / 200) * H;
  const d = `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33}, ${cx + rx} ${cy - ry * 1.33}, ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33}, ${cx - rx * 1.06} ${cy + ry * 1.33}, ${cx - rx * 1.1} ${cy - ry * 0.35}`;
  return (
    <>
      <Svg C={C}><path d={d} {...stroke(C)} {...draw(C.f / (0.7 * C.fps))} /></Svg>
      {el.text ? <Pill C={C} x={cx} y={cy - ry - 30 * C.u} text={el.text} /> : null}
    </>
  );
};

const Box = ({C}) => {
  const {el, W, H} = C;
  const w = ((el.w || 60) / 100) * W, h = ((el.h || 25) / 100) * H;
  const x = (el.x / 100) * W - w / 2, y = (el.y / 100) * H - h / 2;
  const d = `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`;
  return (
    <>
      <Svg C={C}><path d={d} {...stroke(C)} {...draw(C.f / (0.8 * C.fps))} /></Svg>
      {el.text ? <Pill C={C} x={x + w / 2} y={y} text={el.text} /> : null}
    </>
  );
};

const Underline = ({C}) => {
  const {el, W, H, u} = C;
  const w = ((el.w || 40) / 100) * W, x = (el.x / 100) * W - w / 2, y = (el.y / 100) * H, a = 12 * u;
  const d = `M ${x} ${y} Q ${x + w / 8} ${y - a} ${x + w / 4} ${y} T ${x + w / 2} ${y} T ${x + (3 * w) / 4} ${y} T ${x + w} ${y}`;
  return <Svg C={C}><path d={d} {...stroke(C)} {...draw(C.f / (0.6 * C.fps))} /></Svg>;
};

const Arrow = ({C}) => {
  const {el, W, H, u} = C;
  const x1 = (el.x / 100) * W, y1 = (el.y / 100) * H;
  const x2 = ((el.x2 ?? 50) / 100) * W, y2 = ((el.y2 ?? 50) / 100) * H;
  const cx = (x1 + x2) / 2 - (y2 - y1) * 0.12, cy = (y1 + y2) / 2 + (x2 - x1) * 0.12;
  const a = Math.atan2(y2 - cy, x2 - cx), L = 48 * u;
  const head = `M ${x2 - L * Math.cos(a - 0.5)} ${y2 - L * Math.sin(a - 0.5)} L ${x2} ${y2} L ${x2 - L * Math.cos(a + 0.5)} ${y2 - L * Math.sin(a + 0.5)}`;
  return (
    <>
      <Svg C={C}>
        <path d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`} {...stroke(C)} {...draw(C.f / (0.6 * C.fps))} />
        <path d={head} {...stroke(C)} {...draw((C.f - 0.45 * C.fps) / (0.25 * C.fps))} />
      </Svg>
      {el.text ? <Pill C={C} x={x1} y={y1} text={el.text} dy="-130%" /> : null}
    </>
  );
};

const Title = ({C}) => {
  const {el, f, fps, u} = C;
  const fs = 72 * u * ((el.w || 100) / 100);
  const pop = eo(f / (0.4 * fps));
  return (
    <div
      style={{
        position: 'absolute', left: `${el.x}%`, top: `${el.y}%`,
        transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * pop})`, opacity: pop, direction: 'rtl',
        fontFamily: C.font, fontWeight: 800, fontSize: fs, color: '#fff', textShadow: textOutline,
        whiteSpace: 'nowrap', textAlign: 'center',
      }}
    >
      {el.text}
      <svg width="100%" height={fs * 0.35} viewBox="0 0 200 20" preserveAspectRatio="none" style={{display: 'block', overflow: 'visible'}}>
        <path d="M 4 10 Q 50 0 100 10 T 196 10" fill="none" stroke={C.col} strokeWidth={7} strokeLinecap="round" {...draw((f - 0.3 * fps) / (0.5 * fps))} />
      </svg>
    </div>
  );
};

const Num = ({C}) => {
  const {el, f, fps, u} = C;
  const [val = '', label = ''] = String(el.text || '').split('|');
  const m = val.match(/\d[\d.,]*/);
  const pre = m ? val.slice(0, m.index) : val;
  const post = m ? val.slice(m.index + m[0].length) : '';
  const target = m ? parseFloat(m[0].replace(/,/g, '')) : 0;
  const dec = m && m[0].includes('.') ? m[0].split('.')[1].length : 0;
  const shown = m ? (target * eo(f / (1.2 * fps))).toFixed(dec) : '';
  const fs = 150 * u * ((el.w || 100) / 100);
  const pop = eo(f / (0.35 * fps));
  return (
    <div
      style={{
        position: 'absolute', left: `${el.x}%`, top: `${el.y}%`,
        transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * pop})`, opacity: pop, textAlign: 'center',
        direction: 'rtl', fontFamily: C.font, background: gradOf(C), color: C.S.accentText,
        padding: `${fs * 0.12}px ${fs * 0.35}px`, borderRadius: fs * 0.18, boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
      }}
    >
      <Sparks f={f} fps={fps} u={u} col={C.col} />
      <div style={{fontWeight: 800, fontSize: fs, lineHeight: 1.1}}>{pre + shown + post}</div>
      {label ? <div style={{fontWeight: 600, fontSize: fs * 0.3}}>{label}</div> : null}
    </div>
  );
};

const Bullets = ({C}) => {
  const {el, f, fps, u} = C;
  const items = String(el.text || '').split('|').filter(Boolean);
  const fs = 52 * u * ((el.w || 100) / 100);
  return (
    <div
      style={{
        position: 'absolute', left: `${el.x}%`, top: `${el.y}%`, transform: 'translate(-50%, -50%)',
        direction: 'rtl', fontFamily: C.font, background: 'rgba(0,0,0,0.62)', borderRadius: fs * 0.4,
        padding: `${fs * 0.5}px ${fs * 0.8}px`, boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
      }}
    >
      {items.map((t, i) => {
        const t0 = el.at && el.at[i] != null ? el.at[i] : i * 0.45;
        const p = eo((f - t0 * fps) / (0.35 * fps));
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: fs * 0.3, margin: `${fs * 0.18}px 0`, opacity: p, transform: `translateX(${(1 - p) * 40}px)`}}>
            <svg width={fs} height={fs} viewBox="0 0 40 40">
              <path d="M 6 22 L 16 32 L 34 8" fill="none" stroke={C.col} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" {...draw((f - t0 * fps - 0.1 * fps) / (0.3 * fps))} />
            </svg>
            <span style={{color: '#fff', fontWeight: 800, fontSize: fs}}>{t}</span>
          </div>
        );
      })}
    </div>
  );
};

const Broll = ({C}) => {
  const {el, f, fps, W, H} = C;
  if (!el.file) return null;
  const isVid = /\.(mp4|mov|webm|mkv)$/i.test(el.file);
  const inP = eo(f / (0.25 * fps));
  const z = 1 + 0.08 * clamp01(f / ((el.dur || 3) * fps));
  const pip = (el.w || 100) < 100;
  const box = pip
    ? {position: 'absolute', width: `${el.w}%`, height: `${el.w * (W / H) * 0.56}%`, left: `${el.x}%`, top: `${el.y}%`, transform: `translate(-50%, -50%) scale(${0.9 + 0.1 * inP})`, borderRadius: 24, boxShadow: '0 16px 48px rgba(0,0,0,0.55)'}
    : {position: 'absolute', inset: 0, transform: `scale(${0.96 + 0.04 * inP})`};
  const media = {width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`};
  return (
    <div style={{...box, opacity: inP, overflow: 'hidden'}}>
      {isVid ? <OffthreadVideo src={staticFile(el.file)} muted style={media} /> : <Img src={staticFile(el.file)} style={media} />}
    </div>
  );
};

const Highlight = ({C}) => {
  const {el, W, H, f, fps} = C;
  const w = ((el.w || 40) / 100) * W, h = ((el.h || 6) / 100) * H;
  const x = (el.x / 100) * W - w / 2, y = (el.y / 100) * H - h / 2;
  const p = eo(f / (0.45 * fps));
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: h * 0.25, background: gradOf(C), opacity: 0.55, mixBlendMode: 'screen', transform: `scaleX(${p}) rotate(-1.5deg)`, transformOrigin: '100% 50%'}} />
  );
};

const Emoji = ({C}) => {
  const {el, f, fps, u} = C;
  const p = spring({frame: f, fps, config: {damping: 7, stiffness: 180}});
  const fs = 170 * u * ((el.w || 100) / 100);
  return (
    <div style={{position: 'absolute', left: `${el.x}%`, top: `${el.y}%`, fontSize: fs, lineHeight: 1,
      transform: `translate(-50%, -50%) scale(${p}) rotate(${Math.sin(f / 4) * 7 * (1 - clamp01(f / (fps * 2)))}deg)`, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.5))'}}>
      {el.text || '🔥'}
    </div>
  );
};

const Sparks = ({f, fps, u, col}) => {
  const p = clamp01(f / (0.7 * fps));
  if (p <= 0 || p >= 1) return null;
  return (
    <>
      {Array.from({length: 10}).map((_, i) => {
        const a = (i / 10) * Math.PI * 2, d = eo(p) * 260 * u;
        return <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: 16 * u, height: 16 * u, borderRadius: 99, background: col, opacity: 1 - p, transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(${1 - p * 0.6})`}} />;
      })}
    </>
  );
};

const Timeline = ({C}) => {
  const {el, f, fps, W, H, u} = C;
  const items = String(el.text || '').split('|').filter(Boolean).map((x) => { const [a, b = ''] = x.split('~'); return {a, b}; });
  const n = items.length;
  if (!n) return null;
  const at = el.at && el.at.length === n ? el.at : items.map((_, i) => i * 0.9);
  const hasLabel = items.some((x) => x.b);
  const pw = W * 0.88, ph = (hasLabel ? 190 : 130) * u;
  const padX = pw * 0.12;
  const xs = items.map((_, i) => (n === 1 ? pw / 2 : pw - padX - (i * (pw - 2 * padX)) / (n - 1)));
  const ly = ph * 0.38;
  const panelIn = eo(f / (0.3 * fps));
  return (
    <div style={{position: 'absolute', left: (W - pw) / 2, top: (el.y / 100) * H - ph / 2, width: pw, height: ph, borderRadius: 24 * u, background: 'rgba(10,10,10,0.68)', opacity: panelIn, transform: `translateY(${(1 - panelIn) * -20}px)`, boxShadow: '0 12px 36px rgba(0,0,0,0.45)'}}>
      <svg width={pw} height={ph} style={{position: 'absolute', left: 0, top: 0}}>
        {xs.slice(1).map((x, i) => {
          const p = eo((f - (at[i + 1] - 0.5) * fps) / (0.5 * fps));
          const x0 = xs[i];
          return <line key={i} x1={x0} y1={ly} x2={x0 + (x - x0) * p} y2={ly} stroke="#fff" strokeWidth={5 * u} strokeLinecap="round" opacity={0.9} />;
        })}
        {xs.map((x, i) => {
          const p = spring({frame: f - Math.round(at[i] * fps), fps, config: {damping: 10, stiffness: 200}});
          const cur = f >= at[i] * fps && (i === n - 1 || f < at[i + 1] * fps);
          return <circle key={i} cx={x} cy={ly} r={(cur ? 17 : 12) * u * Math.max(0, p)} fill="#fff" stroke="#000" strokeWidth={3 * u} />;
        })}
      </svg>
      {items.map((it, i) => {
        const p = eo((f - at[i] * fps) / (0.3 * fps));
        return (
          <div key={i} style={{position: 'absolute', left: xs[i], top: ly + 26 * u, transform: `translate(-50%, ${(1 - p) * 10}px)`, opacity: p, textAlign: 'center', direction: 'rtl', fontFamily: C.font, color: '#fff', whiteSpace: 'nowrap'}}>
            <div style={{fontWeight: 800, fontSize: 40 * u, lineHeight: 1.1}}>{it.a}</div>
            {it.b ? <div style={{fontWeight: 600, fontSize: 26 * u, opacity: 0.85}}>{it.b}</div> : null}
          </div>
        );
      })}
    </div>
  );
};

const Duration = ({C}) => {
  const {el, f, fps, W, H, u} = C;
  const pw = Math.min(W * 0.6, 640 * u), ph = 120 * u;
  const p = eo(f / (0.3 * fps));
  const fill = eo(f / (Math.min((el.dur || 3) - 0.6, 1.8) * fps));
  return (
    <div style={{position: 'absolute', left: (W - pw) / 2, top: (el.y / 100) * H - ph / 2, width: pw, height: ph, borderRadius: 22 * u, background: 'rgba(10,10,10,0.68)', opacity: p, transform: `scale(${0.9 + 0.1 * p})`, boxShadow: '0 12px 36px rgba(0,0,0,0.45)', direction: 'rtl', fontFamily: C.font, color: '#fff', textAlign: 'center'}}>
      <div style={{fontWeight: 800, fontSize: 46 * u, paddingTop: 14 * u}}>{el.text}</div>
      <div style={{position: 'absolute', left: pw * 0.1, right: pw * 0.1, bottom: 20 * u, height: 10 * u, borderRadius: 99, background: 'rgba(255,255,255,0.25)', overflow: 'hidden'}}>
        <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: '#fff', borderRadius: 99}} />
      </div>
    </div>
  );
};

const MAP = {circle: Circle, box: Box, underline: Underline, arrow: Arrow, title: Title, number: Num, bullets: Bullets, broll: Broll, highlight: Highlight, emoji: Emoji, timeline: Timeline, duration: Duration};

const SFX = {title: ['swoosh', 0.2], number: ['ding', 0.25], bullets: ['click', 0.25], circle: ['pop', 0.25], box: ['pop', 0.25],
  underline: ['swoosh', 0.15], arrow: ['swoosh', 0.2], emoji: ['pop', 0.3], highlight: ['swoosh', 0.12], timeline: ['swoosh', 0.15], duration: ['pop', 0.2]};

export const Graphics = ({elements = [], S, font, sfx = false}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height) / 1000;
  const pal = S.palette && S.palette.length ? S.palette : [S.accent];
  return (
    <AbsoluteFill>
      {sfx ? elements.filter((e) => SFX[e.type]).flatMap((el, i) => {
        const [file, vol] = SFX[el.type];
        const base = Math.round(el.start * fps);
        const hits = el.type === 'bullets' ? String(el.text || '').split('|').filter(Boolean).map((_, k) => base + Math.round(k * 0.45 * fps)) : [base];
        return hits.map((from, k) => (
          <Sequence key={'s' + i + '_' + k} from={from} durationInFrames={Math.round(fps * 1.2)}>
            <AudioC src={staticFile('sfx/' + file + '.wav')} volume={vol} />
          </Sequence>
        ));
      }) : null}
      {elements.map((el, i) => {
        const Comp = MAP[el.type];
        const f = frame - Math.round(el.start * fps);
        const durF = Math.round((el.dur || 3) * fps);
        if (!Comp || f < 0 || f > durF) return null;
        const out = 1 - clamp01((f - (durF - 0.3 * fps)) / (0.3 * fps));
        const C = {el, f, fps, W: width, H: height, u, S, font, col: el.color || pal[i % pal.length], col2: el.color || pal[(i + 1) % pal.length]};
        return (
          <AbsoluteFill key={i} style={{opacity: out}}>
            <Comp C={C} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
