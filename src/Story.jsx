import {RichScene} from './RichScene';
import {MotionCard, KineticLayer} from './Motion';
import {DirectLayer} from './Direct';
import {DIRECT_KINDS} from './directKinds';
import React from 'react';
import {AbsoluteFill, Img, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ART} from './Arts';

const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);

const Counter = ({num, f, fps, u, accent, font}) => {
  const p = num.kind === 'year' ? 1 : eo((f - 6) / (fps * 1.3));
  const decimals = Number.isInteger(num.value) ? 0 : 1;
  const v = num.value * p;
  const text = num.kind === 'year'
    ? String(Math.round(num.value))
    : (decimals ? v.toFixed(1) : Math.round(v).toLocaleString('en-US'));
  const isPct = num.unit === '%';
  return (
    <div style={{direction: 'rtl', textAlign: 'center', fontFamily: font, fontWeight: 800, color: '#fff', lineHeight: 1.05}}>
      <span
        style={{
          fontSize: u * 0.17, color: accent,
          textShadow: `0 0 60px ${accent}88, 0 8px 30px rgba(0,0,0,0.6)`,
          unicodeBidi: 'isolate', direction: 'ltr', display: 'inline-block',
        }}
      >
        {text}{isPct ? '%' : ''}
      </span>
      {num.unit && !isPct ? (
        <span style={{fontSize: u * 0.065, marginRight: u * 0.025, textShadow: '0 4px 20px rgba(0,0,0,0.6)'}}>
          {num.unit}
        </span>
      ) : null}
    </div>
  );
};

const CREAM = '#F4EBDD';

const ChapterHeader = ({chap, gt, accent, font, width, height, u}) => {
  const prog = cl((gt - chap.cs) / Math.max(0.1, chap.ce - chap.cs));
  return (
    <div style={{position: 'absolute', top: height * 0.055, left: width * 0.08, right: width * 0.08}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'rtl', fontFamily: font}}>
        <div style={{display: 'flex', alignItems: 'center', gap: u * 0.022}}>
          <div
            style={{
              width: u * 0.062, height: u * 0.062, borderRadius: '50%', background: accent, color: '#111',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: u * 0.034,
            }}
          >
            {chap.i + 1}
          </div>
          <span style={{color: '#fff', fontWeight: 800, fontSize: u * 0.04}}>{chap.name}</span>
        </div>
        {chap.next ? <span style={{color: 'rgba(255,255,255,0.45)', fontWeight: 600, fontSize: u * 0.034}}>{chap.next}</span> : null}
      </div>
      <div style={{marginTop: u * 0.02, height: Math.max(3, u * 0.004), background: 'rgba(255,255,255,0.14)', borderRadius: 99, position: 'relative', direction: 'rtl'}}>
        <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: `${prog * 100}%`, background: accent, borderRadius: 99}} />
      </div>
    </div>
  );
};

const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BASES = [['#0B0F17', '#111827'], ['#0E0B1A', '#1A1433'], ['#07131A', '#0E2230'], ['#130B12', '#26121F']];
const SECOND = ['#6C5CE7', '#14B8A6', '#FF7A9C', '#4DA3FF'];

const Backdrop = ({gf, fps, width, height, accent, idx, u}) => {
  const t = gf / fps;
  const [c1, c2] = BASES[idx % BASES.length];
  const sec = SECOND[idx % SECOND.length];
  const orb = (k, color, size, alpha) => {
    const x = width * (0.5 + 0.4 * Math.sin(t * (0.19 + k * 0.06) + k * 2.1));
    const y = height * (0.5 + 0.36 * Math.cos(t * (0.15 + k * 0.05) + k * 1.3));
    return (
      <div key={k} style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', background: `radial-gradient(circle, ${color}${alpha} 0%, rgba(0,0,0,0) 66%)`}} />
    );
  };
  const g = u * 0.075;
  const sweep = ((t % 7) / 7) * width * 1.9 - width * 0.45;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(${165 + 10 * Math.sin(t * 0.2)}deg, ${c1} 0%, ${c2} 100%)`}} />
      {orb(0, accent, Math.max(width, height) * 0.75, '26')}
      {orb(1, sec, Math.max(width, height) * 0.7, '30')}
      {orb(2, accent, Math.max(width, height) * 0.45, '18')}
      <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <pattern id="story-grid" width={g} height={g} patternUnits="userSpaceOnUse" patternTransform={`translate(${-((t * 9) % g)} ${-((t * 6) % g)})`}>
            <path d={`M ${g} 0 L 0 0 0 ${g}`} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1.5" />
          </pattern>
          <radialGradient id="story-grid-fade" cx="50%" cy="48%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.15" />
          </radialGradient>
          <mask id="story-grid-mask"><rect width="100%" height="100%" fill="url(#story-grid-fade)" /></mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#story-grid)" mask="url(#story-grid-mask)" />
        {Array.from({length: 22}, (_, i) => {
          const sp = 14 + rnd(i + 9) * 26;
          const x = rnd(i) * width + Math.sin(t * 0.5 + i) * u * 0.012;
          const y = height + 30 - ((t * sp + rnd(i + 50) * (height + 60)) % (height + 60));
          const r = u * (0.0025 + rnd(i + 20) * 0.005);
          const tw = 0.15 + 0.4 * Math.abs(Math.sin(t * 1.2 + i * 1.7));
          return <circle key={i} cx={x} cy={y} r={r} fill={i % 3 === 0 ? accent : '#fff'} opacity={tw} />;
        })}
      </svg>
      <div style={{position: 'absolute', top: -height * 0.2, left: sweep, width: width * 0.2, height: height * 1.4, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.045), rgba(255,255,255,0))', transform: 'rotate(18deg)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

const Stage = ({f, A, accent}) => {
  const ring = eo(f / 20);
  const pulse = (f % 64) / 64;
  const c = A / 2;
  return (
    <svg width={A} height={A} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <circle cx={c} cy={c} r={A * 0.58} fill="none" stroke={accent} strokeWidth={A * 0.008} strokeDasharray={`${A * 0.04} ${A * 0.07}`} opacity={0.5 * ring} transform={`rotate(${f * 0.5} ${c} ${c})`} />
      <circle cx={c} cy={c} r={A * (0.46 + 0.3 * pulse)} fill="none" stroke={accent} strokeWidth={A * 0.006} opacity={0.35 * (1 - pulse) * ring} />
      {[0, 1, 2].map((i) => {
        const a = ((f * 1.3 + i * 120) * Math.PI) / 180;
        const r = A * 0.63;
        return <circle key={i} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a) * 0.92} r={A * (i === 0 ? 0.024 : 0.014)} fill={i === 1 ? '#fff' : accent} opacity={0.9 * ring} />;
      })}
      {f < 26 ? Array.from({length: 12}, (_, i) => {
        const a = ((i * 30 + rnd(i) * 20) * Math.PI) / 180;
        const d = A * (0.3 + 0.5 * eo(f / 22));
        return <circle key={i} cx={c + d * Math.cos(a)} cy={c + d * Math.sin(a)} r={A * 0.016 * (1 - f / 28)} fill={i % 2 ? accent : '#fff'} opacity={1 - f / 26} />;
      }) : null}
    </svg>
  );
};

const ArtItem = ({k, f, fps, accent, size, cx, cy, delay, i}) => {
  const C = ART[k];
  if (!C) return null;
  const lf = Math.max(0, f - delay);
  const pop = spring({frame: f - 3 - delay, fps, config: {damping: 11, stiffness: 140}});
  const bob = Math.sin((f + i * 11) * 0.07) * size * 0.022;
  const rot = (1 - Math.min(1, pop)) * -14 + Math.sin((f + i * 7) * 0.05) * 1.6;
  return (
    <div style={{position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size, opacity: cl((f - delay) / 6), transform: `translateY(${bob}px) rotate(${rot}deg) scale(${0.55 + 0.45 * pop})`}}>
      <Stage f={lf} A={size} accent={accent} />
      <div style={{position: 'absolute', left: size * 0.2, top: size * 1.02, width: size * 0.6, height: size * 0.07, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(0,0,0,0.5), rgba(0,0,0,0) 70%)', transform: `scaleX(${1 - (bob / size) * 4})`}} />
      <div style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 12px 22px rgba(0,0,0,0.45))'}}>
        <C f={lf} fps={fps} accent={accent} />
      </div>
    </div>
  );
};

const PctRing = ({f, fps, A, accent, value}) => {
  const r = A * 0.47;
  const circ = 2 * Math.PI * r;
  const prog = cl(value / 100) * eo((f - 6) / (fps * 1.3));
  return (
    <svg width={A} height={A} style={{position: 'absolute', left: 0, top: 0}}>
      <circle cx={A / 2} cy={A / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={A * 0.026} />
      <circle cx={A / 2} cy={A / 2} r={r} fill="none" stroke={accent} strokeWidth={A * 0.03} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - prog)} transform={`rotate(-90 ${A / 2} ${A / 2})`} style={{filter: `drop-shadow(0 0 ${A * 0.03}px ${accent})`}} />
    </svg>
  );
};


const AssetCard = ({asset, f, fps, width, height, accent, font, ink}) => {
  const u = Math.min(width, height);
  const vertical = height > width;
  const start = Math.round((asset.beat || 0.4) * fps);
  const k = spring({frame: f - start, fps, config: {damping: 15, stiffness: 110}});
  if (f < start) return null;
  const h = height * (vertical ? 0.4 : 0.56);
  const w = h * 0.369;
  const cx = width / 2, top = height * (vertical ? 0.2 : 0.2);
  const drift = 1 + 0.04 * cl((f - start) / (fps * 4));
  return (
    <div style={{position: 'absolute', left: cx - w / 2, top, width: w, opacity: cl(k * 1.4), transform: `translateY(${(1 - k) * 40}px) scale(${0.9 + 0.1 * k})`}}>
      <div style={{position: 'absolute', left: -u * 0.03, right: -u * 0.03, top: -u * 0.065, display: 'flex', justifyContent: 'center'}}>
        <div style={{direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: u * 0.03, color: ink, background: accent, padding: `${u * 0.007}px ${u * 0.03}px`, borderRadius: 999, whiteSpace: 'nowrap'}}>{asset.note}</div>
      </div>
      <div style={{width: w, height: h, borderRadius: u * 0.03, overflow: 'hidden', border: `3px solid ${accent}`, boxShadow: `0 16px 50px ${accent}33, 0 10px 40px rgba(0,0,0,0.5)`, background: '#071E44'}}>
        <Img src={staticFile(asset.file)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${drift})`}} />
      </div>
      <div style={{marginTop: u * 0.02, textAlign: 'center', direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: u * 0.04, color: CREAM, textShadow: '0 4px 16px rgba(0,0,0,0.7)'}}>{asset.label}</div>
    </div>
  );
};

const Scene = ({sc, accent, ink, font, durF, from}) => {
  const f = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = f / fps;
  const idx = sc.idx;
  const u = Math.min(width, height);
  const vertical = height > width;
  const FADE = 10;
  const op = Math.min(cl(f / FADE), cl((durF - f) / FADE));
  const p = cl(f / Math.max(1, durF));

  const artCY = height * (vertical ? 0.4 : 0.47);
  const A = Math.min(width * (vertical ? 0.5 : 0.66), height * (vertical ? 0.28 : 0.4));
  const popF = spring({frame: f - 3, fps, config: {damping: 12, stiffness: 150}});
  const pillP = spring({frame: f - 2, fps, config: {damping: 15, stiffness: 150}});
  const hasImg = !!sc.image;
  const motion = sc.motion && sc.motion.kind ? sc.motion : null;
  const asset = !motion && sc.asset && sc.asset.file ? sc.asset : null;
  const rich = !asset && !motion && sc.visual && sc.visual.type !== 'classic' && sc.visual.labels?.length >= 2;
  const artKeys = (sc.art || (sc.num ? '' : sc.autoArt) || '').split(',').filter((k) => ART[k]).slice(0, 3);
  const showArts = !asset && !motion && !hasImg && artKeys.length > 0;
  const accentPill = idx % 2 === 0;

  const variant = idx % 4;
  const chapStart = !!(sc.chap && Math.abs(sc.start - sc.chap.cs) < 0.02);
  const wipe = variant === 3 || chapStart;
  const e = 1 - eo(f / 14);
  const enter =
    variant === 0 ? `translateY(${e * height * 0.05}px)`
    : variant === 1 ? `scale(${1 + e * 0.12})`
    : variant === 2 ? `translateX(${e * width * 0.06 * (idx % 4 === 2 ? -1 : 1)}px)`
    : 'none';
  const cam = `scale(${1 + 0.05 * p}) translate(${(idx % 2 ? -1 : 1) * p * width * 0.008}px, ${-p * height * 0.006}px)`;

  const n = artKeys.length;
  const size = n === 1 ? A : n === 2 ? A * 0.74 : A * 0.56;
  const offs = n === 1 ? [0] : n === 2 ? [-A * 0.5, A * 0.5] : [-A * 0.62, 0, A * 0.62];
  const showKw = !!sc.kw && !sc.num && sc.kw.length <= 24 && !hasImg;
  const kwP = spring({frame: f - 14, fps, config: {damping: 11, stiffness: 140}});

  return (
    <AbsoluteFill style={{opacity: op}}>
      <Backdrop gf={from + f} fps={fps} width={width} height={height} accent={accent} idx={idx} u={u} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(0,0,0,0.32) 100%)'}} />

      {hasImg ? (
        <>
          <AbsoluteFill style={{overflow: 'hidden'}}>
            <Img
              src={staticFile(sc.image)}
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                transform: `scale(${1.06 + 0.16 * p}) translate(${(idx % 2 ? -1 : 1) * p * 2.2}%, ${(idx % 3 ? 1 : -1) * p * 1.2}%)`,
              }}
            />
          </AbsoluteFill>
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,6,10,0.65) 0%, rgba(5,6,10,0.2) 42%, rgba(5,6,10,0.82) 100%)'}} />
        </>
      ) : null}

      <AbsoluteFill style={{transform: `${enter} ${cam}`, transformOrigin: '50% 45%'}}>
        {}
        {sc.title ? (
          <div
            style={{
              position: 'absolute', top: height * (sc.chap ? (vertical ? 0.158 : 0.175) : 0.075), left: 0, right: 0,
              display: 'flex', justifyContent: 'center', opacity: pillP, transform: `translateY(${(1 - pillP) * -20 + Math.sin(t * 1.3) * u * 0.004}px) scale(${0.92 + 0.08 * pillP})`,
            }}
          >
            <div
              style={{
                direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: u * 0.046, lineHeight: 1.25, textAlign: 'center',
                color: accentPill ? ink : CREAM, background: accentPill ? accent : 'rgba(255,255,255,0.12)',
                padding: `${u * 0.018}px ${u * 0.05}px`, borderRadius: 999, maxWidth: width * 0.84,
                boxShadow: accentPill ? `0 10px 30px ${accent}44` : 'none',
                border: accentPill ? 'none' : '1.5px solid rgba(255,255,255,0.18)',
                backdropFilter: accentPill ? undefined : 'blur(6px)',
              }}
            >
              {sc.title}
            </div>
          </div>
        ) : null}

        {}
        {!rich && showArts ? artKeys.map((k, i) => (
          <ArtItem key={k + i} k={k} i={i} f={f} fps={fps} accent={accent} size={size} cx={width / 2 + offs[i]} cy={artCY} delay={Array.isArray(sc.artBeats) && sc.artBeats[i] != null ? Math.round(sc.artBeats[i] * fps) : i * 6} />
        )) : null}

        {}
        {!rich && !asset && !motion && !showArts && (sc.num || !hasImg) ? (
          <div style={{position: 'absolute', left: '50%', top: artCY - A / 2, width: A, height: A, marginLeft: -A / 2, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {!hasImg ? <Stage f={f} A={A} accent={accent} /> : null}
            {sc.num && sc.num.unit === '%' ? <PctRing f={f} fps={fps} A={A} accent={accent} value={sc.num.value} /> : null}
            {sc.num ? (
              <div style={{transform: `scale(${0.8 + 0.2 * popF})`, opacity: popF, position: 'relative'}}>
                <Counter num={sc.num} f={f} fps={fps} u={u} accent={accent} font={font} />
              </div>
            ) : (
              <div
                style={{
                  fontSize: A * 0.6, lineHeight: 1, position: 'relative',
                  transform: `scale(${0.4 + 0.6 * popF}) translateY(${Math.sin(t * 1.7) * A * 0.03}px) rotate(${Math.sin(t * 1.1) * 3}deg)`,
                  filter: 'drop-shadow(0 14px 30px rgba(0,0,0,0.5))',
                }}
              >
                {sc.emoji}
              </div>
            )}
          </div>
        ) : null}

        {}
        {!rich && !asset && !motion && showKw ? (
          <div style={{position: 'absolute', left: 0, right: 0, top: artCY + A / 2 + height * 0.04, display: 'flex', justifyContent: 'center', opacity: cl(kwP), transform: `scale(${0.6 + 0.4 * kwP}) rotate(${-3 * kwP}deg)`}}>
            <div
              style={{
                direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: u * 0.048, color: accent, textAlign: 'center',
                background: 'rgba(255,255,255,0.07)', border: `2px solid ${accent}`, borderRadius: u * 0.02,
                padding: `${u * 0.01}px ${u * 0.035}px`, boxShadow: `0 8px 26px ${accent}33`, maxWidth: width * 0.8,
              }}
            >
              {sc.kw}
            </div>
          </div>
        ) : null}
      </AbsoluteFill>

      {motion && motion.kind !== 'kinetic' && !DIRECT_KINDS.includes(motion.kind) ? <MotionCard motion={motion} f={f} fps={fps} width={width} height={height} accent={accent} font={font} ink={ink} /> : null}
      {asset ? <AssetCard asset={asset} f={f} fps={fps} width={width} height={height} accent={accent} font={font} ink={ink} /> : null}

      {rich ? <RichScene visual={sc.visual} f={f} fps={fps} durF={durF} width={width} height={height} accent={accent} font={font} sceneIndex={idx} /> : null}

      {}
      {wipe && f < 20 ? (
        <div
          style={{
            position: 'absolute', top: -20, bottom: -20, left: (-0.4 + 1.8 * cl(f / 18)) * width, width: width * 0.38,
            background: `linear-gradient(90deg, ${accent}00, ${accent}, ${accent}00)`, transform: 'skewX(-12deg)', opacity: 0.8,
          }}
        />
      ) : null}

      {sc.chap ? <ChapterHeader chap={sc.chap} gt={sc.start + t} accent={accent} font={font} width={width} height={height} u={u} /> : null}
      {motion && DIRECT_KINDS.includes(motion.kind) ? <DirectLayer motion={motion} f={f} fps={fps} width={width} height={height} /> : null}
      {motion && motion.kind === 'kinetic' ? <KineticLayer motion={motion} f={f} fps={fps} width={width} height={height} font={font} /> : null}
    </AbsoluteFill>
  );
};

export const StoryBackdrop = ({scenes, accent, ink, font, endF}) => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#07090F'}}>
      {scenes.map((sc, i) => {
        const from = Math.round(sc.start * fps);
        const isLast = i === scenes.length - 1;
        const dur = isLast
          ? Math.max(12, (endF || from + Math.round((sc.end - sc.start) * fps)) - from)
          : Math.max(12, Math.round((sc.end - sc.start) * fps) + 10);
        return (
          <Sequence key={i} from={from} durationInFrames={dur}>
            <Scene sc={sc} accent={accent} ink={ink || '#111'} font={font} durF={dur} from={from} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
