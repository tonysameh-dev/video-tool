import React, {useMemo} from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';
import {STYLES, applyTheme} from './styles';
import {Graphics} from './Graphics';
import {AudioC} from './audio';

const {fontFamily} = loadFont('normal', {weights: ['600', '800'], subsets: ['arabic', 'latin']});

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const EXIT = 0.15;
const FADE_IN = 0.4;
const FADE_OUT = 0.5;
const GRADES = {
  cine: 'contrast(1.12) saturate(0.95) brightness(0.98) sepia(0.08)',
  warm: 'contrast(1.06) saturate(1.2) sepia(0.15) hue-rotate(-6deg)',
  cool: 'contrast(1.08) saturate(1.05) hue-rotate(8deg) brightness(1.02)',
  vivid: 'contrast(1.1) saturate(1.35)',
};

const fadeAmount = (f, total, fps, on) => {
  if (!on || total < fps * 2) return 0;
  return clamp01(Math.max(1 - f / (FADE_IN * fps), (f - (total - FADE_OUT * fps)) / (FADE_OUT * fps)));
};

const CUT_FX = ['whip', 'glitch', 'shake', 'zoom'];
const SegVideo = ({src, startFrom, atF, idx, punch, total, fps, fade, cutfx = 'none'}) => {
  const f = useCurrentFrame();
  const kick = punch ? 0.05 * (1 - clamp01(f / 8)) ** 2 : 0;
  let sc = (punch && idx % 2 ? 1.12 : 1) * (punch ? 1 + 0.03 * Math.min(1, f / (fps * 2)) : 1) * (1 + kick);
  const kind = cutfx === 'mix' ? CUT_FX[idx % CUT_FX.length] : cutfx;
  const k = idx > 0 && punch ? (1 - clamp01(f / 9)) ** 2 : 0;
  let tx = 0, ty = 0, rot = 0, filter = 'none';
  if (k > 0) {
    if (kind === 'whip') { tx = k * 140 * (idx % 2 ? 1 : -1); filter = `blur(${k * 16}px)`; sc *= 1 + k * 0.12; }
    if (kind === 'glitch') { tx = Math.sin(f * 9) * k * 22; filter = `drop-shadow(${k * 18}px 0 0 rgba(255,0,70,0.75)) drop-shadow(${-k * 18}px 0 0 rgba(0,225,255,0.75)) hue-rotate(${k * 40}deg)`; }
    if (kind === 'shake') { tx = Math.sin(f * 7) * k * 26; ty = Math.cos(f * 9) * k * 20; rot = Math.sin(f * 5) * k * 2.5; }
    if (kind === 'zoom') { sc *= 1 + k * 0.25; filter = `blur(${k * 5}px) brightness(${1 + k * 0.25})`; }
  }
  return (
    <AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`, transformOrigin: '50% 40%', filter}}>
      <OffthreadVideo
        src={src}
        startFrom={startFrom}
        volume={(lf) => 1 - fadeAmount(lf + atF, total, fps, fade)}
        style={{width: '100%', height: '100%', objectFit: 'cover'}}
      />
    </AbsoluteFill>
  );
};

const Cta = ({text, S, fontSize, font}) => {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const start = durationInFrames - Math.round(3.2 * fps);
  if (frame < start || frame > durationInFrames - Math.round(0.5 * fps)) return null;
  const p = spring({frame: frame - start, fps, config: {damping: 14}});
  return (
    <div style={{position: 'absolute', top: height * 0.12, left: '50%', direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: fontSize * 0.7, background: `linear-gradient(135deg, ${S.palette[0]}, ${S.palette[1] || S.palette[0]})`, color: S.accentText, padding: `${fontSize * 0.18}px ${fontSize * 0.6}px`, borderRadius: 999, boxShadow: '0 10px 30px rgba(0,0,0,0.45)', whiteSpace: 'nowrap', opacity: p, transform: `translateX(-50%) translateY(${(1 - p) * -80}px) scale(${0.8 + 0.2 * p})`}}>
      {text}
    </div>
  );
};

const captionTransition = (tr, entry, exit, fontSize) => {
  const e = clamp01(entry);
  switch (tr) {
    case 'fade':
      return {opacity: e * (1 - exit)};
    case 'slide':
      return {
        opacity: clamp01(entry * 1.5) * (1 - exit),
        transform: `translateY(${(1 - entry) * fontSize - exit * fontSize * 0.6}px)`,
      };
    case 'blur': {
      const k = 1 - e + exit;
      return {
        opacity: e * (1 - exit),
        filter: `blur(${k * fontSize * 0.2}px)`,
        transform: `scale(${1 + 0.05 * k})`,
      };
    }
    case 'bounce': {
      return {transform: `scale(${0.4 + 0.6 * entry}) translateY(${(1 - entry) * 60}px) rotate(${(1 - entry) * -6}deg)`, opacity: Math.min(1, entry * 2) * (1 - exit)};
    }
    case 'rise':
      return {transform: `translateY(${(1 - entry) * fontSize * 1.4}px) scale(${0.9 + 0.1 * entry})`, opacity: Math.min(1, entry * 1.8) * (1 - exit), filter: `blur(${(1 - entry) * fontSize * 0.12}px)`};
    case 'none':
      return {};
    case 'pop':
    default:
      return {
        transform: `scale(${0.8 + 0.2 * entry}) translateY(${(1 - entry) * 30}px)`,
        opacity: Math.min(1, entry * 1.5),
      };
  }
};

const Hook = ({text, S, fontSize}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const end = Math.round(2.6 * fps);
  if (!text || frame > end) return null;
  const inP = spring({frame, fps, config: {damping: 11, stiffness: 170}});
  const outP = clamp01((frame - (end - 0.3 * fps)) / (0.3 * fps));
  return (
    <div style={{position: 'absolute', top: height * 0.17, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: 1 - outP}}>
      <div style={{direction: 'rtl', fontFamily, fontWeight: 800, fontSize: fontSize * 1.05, lineHeight: 1.3, textAlign: 'center', maxWidth: width * 0.86,
        color: S.accentText, background: `linear-gradient(135deg, ${S.palette[0]}, ${S.palette[1] || S.palette[0]})`, padding: `${fontSize * 0.2}px ${fontSize * 0.55}px`,
        borderRadius: fontSize * 0.35, boxShadow: '0 14px 40px rgba(0,0,0,0.5)', transform: `scale(${0.6 + 0.4 * inP}) rotate(${(1 - inP) * -5 - 1.5}deg)`, opacity: Math.min(1, inP * 2)}}>
        {text}
      </div>
    </div>
  );
};

const makePages = (words, S) => {
  const pages = [];
  let cur = [];
  words.forEach((w) => {
    const prev = cur[cur.length - 1];
    if (cur.length >= S.maxWords || (prev && w.start - prev.end > S.maxGap)) {
      pages.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.!?؟،,]$/.test(w.text)) {
      pages.push(cur);
      cur = [];
    }
  });
  if (cur.length) pages.push(cur);
  return pages.map((ws) => ({words: ws, start: ws[0].start, end: ws[ws.length - 1].end}));
};

const LowerThird = ({text, S, fontSize}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (frame > 6 * fps) return null;
  const inP = spring({frame, fps, config: {damping: 14}});
  const outP = spring({frame: frame - 4 * fps, fps, config: {damping: 14}});
  const x = (1 - inP + outP) * width * 0.7;
  return (
    <div
      style={{
        position: 'absolute', top: height * 0.1, right: width * 0.06,
        direction: 'rtl', fontFamily, fontWeight: 800,
        fontSize: fontSize * 0.62, background: `linear-gradient(135deg, ${S.palette[0]}, ${S.palette[1] || S.palette[0]})`, color: S.accentText,
        padding: `${fontSize * 0.15}px ${fontSize * 0.45}px`,
        borderRadius: fontSize * 0.25, transform: `translateX(${x}px)`,
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
      }}
    >
      {text}
    </div>
  );
};

export const CaptionedVideo = ({video, words, style = 'reels', zoom = true, lowerThird = '', transition = 'auto', fade = true, segments = [], elements = [], cut = false, fx = {}}) => {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const S = applyTheme(STYLES[style] || STYLES.reels, fx.theme);
  const t = frame / fps;
  const pages = useMemo(() => makePages(words, S), [words, style]);

  const duck = useMemo(() => {
    const arr = new Float32Array(durationInFrames + 1).fill(1);
    words.forEach((w) => {
      const a = Math.max(0, Math.floor((w.start - 0.1) * fps)), b = Math.min(durationInFrames, Math.ceil((w.end + 0.2) * fps));
      for (let i = a; i <= b; i++) arr[i] = 0;
    });
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) { let sum = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(arr.length - 1, i + 8); j++) { sum += arr[j]; n++; } out[i] = sum / n; }
    return out;
  }, [words, durationInFrames, fps]);

  const segs = segments && segments.length ? segments : [{fromF: 0, durF: durationInFrames, atF: 0}];
  const tr = transition === 'auto' ? (S.transition || 'pop') : transition;

  const hideAtOf = (i) => {
    const p = pages[i];
    const next = pages[i + 1];
    return next ? Math.min(next.start, p.end + 0.8) : p.end + 0.8;
  };
  const idx = pages.findIndex((p, i) => t >= p.start - 0.05 && t < hideAtOf(i));
  const page = idx >= 0 ? pages[idx] : null;
  const exit = page && tr !== 'pop' ? easeOut((t - (hideAtOf(idx) - EXIT)) / EXIT) : 0;

  let zoomScale = 1;
  if (zoom) {
    let last = -1;
    pages.forEach((p, i) => { if (p.start <= t) last = i; });
    if (last >= 0) {
      const p = pages[last];
      const dur = Math.max(1.2, p.end - p.start + 0.4);
      const prog = Math.min(1, Math.max(0, (t - p.start) / dur));
      zoomScale = last % 2 === 0 ? 1.02 + 0.06 * prog : 1.1 - 0.06 * prog;
    }
  }

  if (fx.camera) zoomScale = Math.max(zoomScale, 1.03);
  const cam = fx.camera ? `translate(${Math.sin(frame / 47) * width * 0.006}px, ${Math.cos(frame / 61) * height * 0.005}px) rotate(${Math.sin(frame / 83) * 0.35}deg)` : '';
  const fontSize = Math.round(Math.min(width, height) * S.sizePct);
  const o = Math.max(3, Math.round(fontSize * 0.06));
  const outline = S.outline
    ? [
        `${o}px 0 0 #000`, `-${o}px 0 0 #000`, `0 ${o}px 0 #000`, `0 -${o}px 0 #000`,
        `${o}px ${o}px 0 #000`, `-${o}px -${o}px 0 #000`, `${o}px -${o}px 0 #000`, `-${o}px ${o}px 0 #000`,
        `0 ${o * 2}px ${o * 2}px rgba(0,0,0,0.5)`,
      ].join(', ')
    : 'none';

  const entry = page
    ? spring({frame: frame - Math.round((page.start - 0.05) * fps), fps, config: {damping: 12, stiffness: 200}})
    : 1;

  const fadeOpacity = fadeAmount(frame, durationInFrames, fps, fade);
  let flashOpacity = 0;
  if (fx.flash && cut) {
    segs.forEach((s, i) => {
      const d = frame - s.atF;
      if (i > 0 && d >= 0 && d < 6) flashOpacity = Math.max(flashOpacity, 0.55 * (1 - d / 6));
    });
  }

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      {video ? (
        <AbsoluteFill style={{transform: `${cam} scale(${zoomScale})`, transformOrigin: '50% 40%', filter: GRADES[fx.grade] || 'none'}}>
          {segs.map((s, i) => (
            <Sequence key={i} from={s.atF} durationInFrames={s.durF}>
              <SegVideo src={staticFile(video)} startFrom={s.fromF} atF={s.atF} idx={i} punch={cut} total={durationInFrames} fps={fps} fade={fade} cutfx={fx.cutfx || 'none'} />
            </Sequence>
          ))}
        </AbsoluteFill>
      ) : null}

      {fx.vignette ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} /> : null}
      {fx.vignette ? <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(0,0,0,0.5), rgba(0,0,0,0) 45%)'}} /> : null}

      {fx.leaks ? (
        <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.35}}>
          {[0, 1].map((k) => {
            const ph = frame / fps * (0.35 + k * 0.2) + k * 2;
            return <div key={k} style={{position: 'absolute', width: width * 1.1, height: width * 1.1, borderRadius: '50%', left: (0.5 + 0.45 * Math.sin(ph)) * width - width * 0.55, top: (0.3 + 0.25 * Math.cos(ph * 0.8) + k * 0.35) * height - width * 0.55, background: `radial-gradient(circle, ${S.palette[k % S.palette.length]}aa 0%, transparent 62%)`}} />;
          })}
        </AbsoluteFill>
      ) : null}

      <Graphics elements={elements} S={S} font={fontFamily} sfx={!!fx.sfx} />

      {fx.hook ? <Hook text={fx.hook} S={S} fontSize={fontSize} /> : null}
      {lowerThird ? <LowerThird text={lowerThird} S={S} fontSize={fontSize} /> : null}

      {page ? (
        <div
          style={{
            position: 'absolute', left: 0, right: 0, bottom: height * S.bottomPct,
            padding: '0 6%', display: 'flex', justifyContent: 'center',
          }}
        >
          <div
            style={{
              direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
              columnGap: fontSize * 0.15, rowGap: fontSize * 0.1,
              fontFamily, fontWeight: S.weight, fontSize, lineHeight: 1.35,
              background: S.box || 'transparent',
              padding: S.box ? `${fontSize * 0.25}px ${fontSize * 0.45}px` : 0,
              borderRadius: fontSize * 0.3,
              ...captionTransition(tr, entry, exit, fontSize),
            }}
          >
            {page.words.map((w, i) => {
              const next = page.words[i + 1];
              const active = t >= w.start && (!next || t < next.start);
              const emph = !!w.emph && fx.emph !== false;
              const pop = t >= w.start
                ? spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 10, stiffness: 260}})
                : 0;
              return (
                <span
                  key={i}
                  style={{
                    color: emph ? S.palette[0] : active ? (fx.theme && S.activeColor !== '#FFFFFF' ? S.palette[(idx + i) % S.palette.length] : S.activeColor) : S.color,
                    background: active && S.activeBg ? S.activeBg : 'transparent',
                    borderRadius: fontSize * 0.2,
                    padding: `0 ${fontSize * 0.15}px`,
                    textShadow: emph ? `${outline}, 0 0 ${fontSize * 0.45}px ${S.palette[0]}99` : outline,
                    display: 'inline-block',
                    transform: `scale(${(active && S.pop ? 1 + 0.18 * pop : 1) * (emph ? 1.2 : 1)})`,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      {fx.progress ? <div style={{position: 'absolute', top: height * 0.035, left: width * 0.06, width: width * 0.88 * (frame / Math.max(1, durationInFrames - 1)), height: Math.max(6, width * 0.008), borderRadius: 99, background: `linear-gradient(90deg, ${S.palette[0]}, ${S.palette[1] || S.palette[0]})`, boxShadow: '0 2px 8px rgba(0,0,0,0.5)'}} /> : null}
      {flashOpacity > 0 ? <AbsoluteFill style={{backgroundColor: '#fff', opacity: flashOpacity}} /> : null}
      {fx.cta ? <Cta text={fx.cta} S={S} fontSize={fontSize} font={fontFamily} /> : null}
      {fx.sfx && cut ? segs.slice(1).map((s, i) => {
        const file = ['whoosh', 'swoosh'][i % 2];
        return (
          <Sequence key={'w' + i} from={Math.max(0, s.atF - 4)} durationInFrames={40}>
            <AudioC src={staticFile('sfx/' + file + '.wav')} volume={0.13} />
          </Sequence>
        );
      }) : null}
      {fx.sfx ? (() => {
        let last = -9;
        return words.filter((w) => w.emph && w.start - last >= 1.2 && ((last = w.start), true)).map((w, i) => (
          <Sequence key={'e' + i} from={Math.round(w.start * fps)} durationInFrames={20}>
            <AudioC src={staticFile('sfx/click.wav')} volume={0.22} />
          </Sequence>
        ));
      })() : null}
      {fx.sfx && !cut ? (
        <Sequence from={0} durationInFrames={Math.round(fps * 1.4)}>
          <AudioC src={staticFile('sfx/riser.wav')} volume={0.18} />
        </Sequence>
      ) : null}
      {fx.music ? (
        <AudioC src={staticFile(fx.music)} loop volume={(f) => (fx.duck === false ? 0.12 : 0.07 + 0.15 * duck[Math.min(f, duck.length - 1)]) * Math.min(1, f / fps) * Math.max(0, Math.min(1, (durationInFrames - f) / (fps * 1.5)))} />
      ) : null}

      {fadeOpacity > 0 ? <AbsoluteFill style={{backgroundColor: 'black', opacity: fadeOpacity}} /> : null}
    </AbsoluteFill>
  );
};
