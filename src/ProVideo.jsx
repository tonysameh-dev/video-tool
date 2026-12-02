import React, {useMemo} from 'react';
import {
  AbsoluteFill, Img, OffthreadVideo, Sequence, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';
import {isFullscreen} from './directKinds';
import {Graphics} from './Graphics';
import {StoryBackdrop} from './Story';
import {AudioC} from './audio';
import {DEFAULTS, EMPHASIS_WORDS, GRADES, CAMERAS, TRANSITIONS, getStyle, getPalette, creditsFrames} from './config';

const {fontFamily} = loadFont('normal', {weights: ['600', '800'], subsets: ['arabic', 'latin']});

const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);

const norm = (s) => String(s)
  .replace(/[ً-ْٰـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/[^ء-ي]/g, '');
const EMPH = new Set(EMPHASIS_WORDS.map(norm));

const isEmph = (text) => {
  const n = norm(text);
  if (!n || n.length < 4) return false;
  for (const w of EMPH) if (w === n || n.startsWith(w) || w.startsWith(n)) return true;
  return false;
};

export const makePages = (words, S) => {
  const pages = [];
  let cur = [];
  words.forEach((w) => {
    const prev = cur[cur.length - 1];
    const gapBreak = prev && w.start - prev.end > S.gap;
    const lenBreak = cur.length >= S.maxWords;
    if ((gapBreak || lenBreak) && cur.length) { pages.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?؟]$/.test(w.text)) { pages.push(cur); cur = []; }
  });
  if (cur.length) pages.push(cur);
  return pages.map((ws) => ({words: ws, start: ws[0].start, end: ws[ws.length - 1].end}));
};

const cameraFor = (key, t, W, H) => {
  const cam = CAMERAS[key] || CAMERAS.slow;
  const ph = t * cam.speed;
  return {
    x: Math.sin(ph * 1.7 + 0.4) * W * cam.amp * 0.45,
    y: Math.sin(ph * 1.1 + 1.1) * H * cam.amp * 0.35,
    z: 1 + cam.amp * Math.sin(ph * 0.9 + 0.3),
    r: Math.sin(ph * 0.55) * 0.22,
  };
};

const SegVideo = ({src, startFrom, atF, idx, fade, cutfx}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const n = Math.max(1, durationInFrames - 1);

  const kinds = ['whip', 'glitch', 'shake', 'zoom'];
  const kind = cutfx === 'mix' ? kinds[idx % kinds.length] : cutfx;
  const k = idx === 0 ? 0 : Math.pow(1 - cl(f / 8), 2);
  let tx = 0, ty = 0, rot = 0, filter = 'none', sc = 1;
  if (k > 0) {
    if (kind === 'whip') { tx = k * 90 * (idx % 2 ? 1 : -1); filter = `blur(${k * 14}px)`; sc = 1 + k * 0.08; }
    if (kind === 'glitch') { tx = Math.sin(f * 9) * k * 16; filter = `drop-shadow(${k * 14}px 0 0 rgba(255,50,90,0.7)) drop-shadow(${-k * 14}px 0 0 rgba(0,215,255,0.7))`; }
    if (kind === 'shake') { tx = Math.sin(f * 7) * k * 18; ty = Math.cos(f * 9) * k * 12; rot = Math.sin(f * 5) * k * 1.4; }
    if (kind === 'zoom') { sc = 1 + k * 0.18; filter = `blur(${k * 4}px) brightness(${1 + k * 0.18})`; }
  }

  const fin = Math.round(0.5 * fps);
  const fout = Math.round(0.9 * fps);
  const fadeIn = atF === 0 ? Math.pow(1 - cl(f / fin), 2) : 0;
  const fadeOut = fade ? Math.pow(cl((f - (n - fout)) / fout), 2) : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`,
        filter,
        opacity: 1 - Math.max(fadeIn, fadeOut),
      }}
    >
      <OffthreadVideo
        src={src}
        startFrom={startFrom}
        volume={(lf) => 1 - Math.max(fadeIn, fadeOut)}
        style={{width: '100%', height: '100%', objectFit: 'cover'}}
      />
    </AbsoluteFill>
  );
};

const IntroTransition = ({kind, children}) => {
  const f = useCurrentFrame();
  const {width} = useVideoConfig();
  const T = TRANSITIONS[kind] || TRANSITIONS.fade;
  const d = Math.max(1, T.frames);
  const p = cl(f / d);
  const st = {width: '100%', height: '100%'};
  if (kind === 'none') return <AbsoluteFill style={st}>{children}</AbsoluteFill>;
  if (kind === 'blur') return <AbsoluteFill style={{...st, opacity: p, filter: `blur(${(1 - p) * 26}px)`, transform: `scale(${1 + (1 - p) * 0.04})`}}>{children}</AbsoluteFill>;
  if (kind === 'zoom') return <AbsoluteFill style={{...st, opacity: p, transform: `scale(${1.14 - 0.14 * eo(p)})`}}>{children}</AbsoluteFill>;
  if (kind === 'slide') return <AbsoluteFill style={{...st, opacity: p, transform: `translateX(${(1 - eo(p)) * width * 0.2}px)`}}>{children}</AbsoluteFill>;
  return <AbsoluteFill style={{...st, opacity: eo(p)}}>{children}</AbsoluteFill>;
};

const Word = ({w, active, S, accent, fontSize, frame, fps}) => {
  const emph = !!w.emph;
  const pop = active ? spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 13, stiffness: 240}}) : 0;
  const color = emph ? accent : active ? (S.activeColor || accent) : S.color;
  let outline = 'none';
  if (S.backdrop !== 'blur') {
    const o = Math.max(2, Math.round(fontSize * 0.05));
    outline = `${o}px ${o}px 0 rgba(0,0,0,0.85), -${o}px ${o}px 0 rgba(0,0,0,0.85), ${o}px -${o}px 0 rgba(0,0,0,0.85), -${o}px -${o}px 0 rgba(0,0,0,0.85)`;
  }
  return (
    <span
      style={{
        display: 'inline-block',
        padding: `0 ${fontSize * 0.07}px`,
        color,
        textShadow: `${outline}, ${S.shadow}`,
        transform: active ? `scale(${1 + 0.06 * pop})` : 'none',
      }}
    >
      {w.text}
    </span>
  );
};

const Caption = ({words, S, accent, height}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => makePages(words, S), [words, S]);
  const idx = pages.findIndex((pg, i) => {
    const nextPg = pages[i + 1];
    const hide = nextPg ? Math.min(nextPg.start, pg.end + 0.9) : pg.end + 0.9;
    return t >= pg.start - 0.04 && t < hide;
  });
  if (idx < 0) return null;
  const page = pages[idx];
  const nextPg = pages[idx + 1];
  const hideAt = nextPg ? Math.min(nextPg.start, page.end + 0.9) : page.end + 0.9;
  const entry = eo((t - (page.start - 0.04)) / 0.22);
  const exit = eo((t - (hideAt - 0.16)) / 0.16);

  const fs = Math.round(height * S.size);
  const placeY = S.place === 'center' ? height * 0.5 : S.place === 'mid' ? height * 0.7 : height * 0.86;

  return (
    <div
      style={{
        position: 'absolute', left: 0, right: 0, top: placeY - fs * 0.8,
        display: 'flex', justifyContent: 'center', padding: '0 8%',
        opacity: entry * (1 - exit),
        transform: `translateY(${(1 - entry) * 18 - exit * 10}px)`,
      }}
    >
      <div
        style={{
          direction: 'rtl',
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
          columnGap: fs * 0.14, rowGap: fs * 0.06,
          fontFamily, fontWeight: S.font.weight, fontSize: fs,
          letterSpacing: S.font.letterSpacing, lineHeight: S.font.lineHeight,
          color: S.color,
          background: S.backdrop === 'blur' ? 'rgba(8,8,10,0.42)' : 'transparent',
          borderRadius: fs * 0.28,
          padding: S.backdrop === 'blur' ? `${fs * 0.26}px ${fs * 0.44}px` : 0,
          textAlign: 'center',
          maxWidth: '100%',
        }}
      >
        {page.words.map((w, i) => {
          const nxt = page.words[i + 1];
          const active = t >= w.start && (!nxt || t < nxt.start);
          return <Word key={i} w={w} active={active} S={S} accent={accent} fontSize={fs} frame={frame} fps={fps} />;
        })}
      </div>
    </div>
  );
};

const Hook = ({text, accent, ink, fontSize, width}) => {
  const f = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const end = Math.round(2.8 * fps);
  if (!text || f > end) return null;
  const p = spring({frame: f, fps, config: {damping: 12, stiffness: 180}});
  const out = eo((f - (end - 0.35 * fps)) / (0.35 * fps));
  return (
    <div style={{position: 'absolute', top: height * 0.13, left: 0, right: 0, display: 'flex', justifyContent: 'center', padding: '0 8%', opacity: 1 - out}}>
      <div
        style={{
          direction: 'rtl', fontFamily, fontWeight: 800, fontSize: fontSize * 0.8,
          color: ink, background: accent,
          padding: `${fontSize * 0.2}px ${fontSize * 0.5}px`,
          borderRadius: fontSize * 0.24,
          boxShadow: '0 18px 45px rgba(0,0,0,0.45)',
          transform: `scale(${0.82 + 0.18 * p}) rotate(${(1 - p) * -2}deg)`,
          textAlign: 'center', maxWidth: width * 0.84, lineHeight: 1.35,
        }}
      >
        {text}
      </div>
    </div>
  );
};

const LowerThird = ({text, accent, ink, fontSize, width, height}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f > 6 * fps) return null;
  const kin = spring({frame: f, fps, config: {damping: 15}});
  const kout = spring({frame: f - 4.2 * fps, fps, config: {damping: 15}});
  return (
    <div
      style={{
        position: 'absolute', top: height * 0.3, right: width * 0.07,
        display: 'flex', alignItems: 'stretch',
        transform: `translateX(${(kin - kout) * width * 0.32}px)`,
        opacity: kin * (1 - kout),
      }}
    >
      <div style={{width: Math.max(5, fontSize * 0.09), background: accent, borderRadius: 99, marginLeft: fontSize * 0.22}} />
      <div
        style={{
          direction: 'rtl', fontFamily, fontWeight: 800, fontSize: fontSize * 0.6,
          color: ink, background: accent,
          padding: `${fontSize * 0.14}px ${fontSize * 0.42}px`,
          borderRadius: fontSize * 0.16,
          boxShadow: '0 10px 26px rgba(0,0,0,0.4)',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Cta = ({text, accent, ink, fontSize, endF}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = endF - Math.round(3.4 * fps);
  if (f < start || f >= endF) return null;
  const p = spring({frame: f - start, fps, config: {damping: 14}});
  return (
    <div style={{position: 'absolute', bottom: fontSize * 2.4, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
      <div
        style={{
          direction: 'rtl', fontFamily, fontWeight: 800, fontSize: fontSize * 0.68,
          color: ink, background: accent,
          padding: `${fontSize * 0.18}px ${fontSize * 0.55}px`,
          borderRadius: 999,
          boxShadow: `0 12px 32px rgba(0,0,0,0.5), 0 0 40px ${accent}55`,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};

const ProgressBar = ({accent, total}) => {
  const f = useCurrentFrame();
  const {width, durationInFrames} = useVideoConfig();
  const p = Math.min(1, f / Math.max(1, (total || durationInFrames) - 1));
  return (
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: Math.max(4, width * 0.003), background: 'rgba(255,255,255,0.12)'}}>
      <div style={{width: `${p * 100}%`, height: '100%', background: accent, boxShadow: `0 0 14px ${accent}`}} />
    </div>
  );
};

const EndCredits = ({startFrame, durF, bg, logo, heading, text, accent, ink, font}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const f = frame - startFrame;
  if (f < 0) return null;

  const fadeInF = Math.round(0.6 * fps);
  const fadeOutF = Math.round(0.6 * fps);
  const opacity = f < fadeInF ? eo(f / fadeInF) : (durF - f < fadeOutF ? eo((durF - f) / fadeOutF) : 1);

  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const lineH = height * 0.062;
  const headingH = heading ? height * 0.1 : 0;
  const logoH = logo ? height * 0.16 : 0;
  const listH = lines.length * lineH;
  const totalContentH = headingH + logoH + listH + height * 0.08;

  const travel = height + totalContentH;
  const p = cl(f / Math.max(1, durF));
  const y = height - travel * p;

  return (
    <AbsoluteFill style={{opacity, zIndex: 50}}>
      <AbsoluteFill style={{background: '#000'}}>
        {bg ? (
          <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55}} />
        ) : null}
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.75), rgba(0,0,0,0.88))'}} />
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        {logo ? (
          <Img src={staticFile(logo)} style={{height: logoH, marginBottom: height * 0.03, objectFit: 'contain'}} />
        ) : null}
        {heading ? (
          <div
            style={{
              direction: 'rtl', fontFamily: font, fontWeight: 800, color: accent,
              fontSize: height * 0.044, marginBottom: height * 0.035, textAlign: 'center',
              maxWidth: width * 0.8, textShadow: '0 4px 20px rgba(0,0,0,0.6)',
            }}
          >
            {heading}
          </div>
        ) : null}
        {lines.map((line, i) => {
          const [a, b] = line.includes(':') ? line.split(/:(.+)/) : [null, line];
          return (
            <div
              key={i}
              style={{
                direction: 'rtl', fontFamily: font, textAlign: 'center',
                color: '#F2F2F0', fontSize: height * 0.03,
                height: lineH, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                maxWidth: width * 0.78,
              }}
            >
              {a ? (
                <>
                  <span style={{fontWeight: 700, color: accent}}>{a.trim()}</span>
                  <span style={{opacity: 0.85}}>{b.trim()}</span>
                </>
              ) : (
                <span style={{fontWeight: 700}}>{b}</span>
              )}
            </div>
          );
        })}
      </div>
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, #000 0%, rgba(0,0,0,0) 10%, rgba(0,0,0,0) 90%, #000 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

const Vignette = () => (
  <>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,0.5) 100%)', pointerEvents: 'none'}} />
    <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 34%)', pointerEvents: 'none'}} />
  </>
);

const Grain = () => {
  const f = useCurrentFrame();
  const id = 'grain-' + (f % 7);
  return (
    <AbsoluteFill style={{opacity: 0.055, pointerEvents: 'none', mixBlendMode: 'overlay'}}>
      <svg width="100%" height="100%">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 20} />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

const Letterbox = () => {
  const {height} = useVideoConfig();
  const bar = height * 0.052;
  return (
    <>
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: bar, background: '#000'}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: bar, background: '#000'}} />
    </>
  );
};

export const ProVideo = (props) => {
  const p = {...DEFAULTS, ...props};
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const S = {...getStyle(p.style), ...(p.place ? {place: p.place} : {})};
  const P = getPalette(p.palette);
  const accent = P.accent;
  const t = frame / fps;

  const creditsF = creditsFrames(p);
  const baseF = Math.max(1, durationInFrames - creditsF);
  const inMain = frame < baseF;

  const cam = p.camera === 'none' ? {x: 0, y: 0, z: 1, r: 0} : cameraFor(p.camera, t, width, height);
  const segs = p.segments && p.segments.length ? p.segments : [{fromF: 0, durF: baseF, atF: 0}];
  const words = useMemo(
    () => (p.words || []).map((w) => ({...w, emph: p.emphasis === false ? false : (w.emph ?? isEmph(w.text))})),
    [p.words, p.emphasis],
  );
  const fontSize = Math.round(Math.min(width, height) * S.size);
  const grade = (GRADES[p.grade] || GRADES.none).css;

  const voice = useMemo(() => {
    const arr = new Uint8Array(durationInFrames + 1);
    words.forEach((w) => {
      const a = Math.max(0, Math.floor((w.start - 0.1) * fps));
      const b = Math.min(durationInFrames, Math.ceil((w.end + 0.2) * fps));
      for (let i = a; i <= b; i++) arr[i] = 1;
    });
    return arr;
  }, [words, durationInFrames, fps]);

  return (
    <AbsoluteFill style={{backgroundColor: '#000', overflow: 'hidden'}}>
      <IntroTransition kind={p.transitionIn}>
        <AbsoluteFill
          style={{
            transform: `translate(${cam.x}px, ${cam.y}px) rotate(${cam.r}deg) scale(${cam.z})`,
            transformOrigin: '50% 45%',
            filter: grade,
          }}
        >
          {p.video ? segs.map((s, i) => (
            <Sequence key={i} from={s.atF} durationInFrames={s.durF}>
              <SegVideo src={staticFile(p.video)} startFrom={s.fromF} atF={s.atF} idx={i} fade={p.fadeOut} cutfx={p.cutTransition} />
            </Sequence>
          )) : null}
        </AbsoluteFill>
        {p.scenes && p.scenes.length ? (
          <StoryBackdrop scenes={p.scenes} accent={accent} ink={P.ink} font={fontFamily} endF={baseF} />
        ) : null}
      </IntroTransition>

      {p.letterbox ? <Letterbox /> : null}
      <Graphics
        elements={p.elements || []}
        S={{...S, palette: [accent], accent, accentText: P.ink, activeColor: S.activeColor || accent}}
        font={fontFamily}
        sfx={!!p.sfx}
      />
      {p.vignette ? <Vignette /> : null}
      {p.captions !== false && words.length && inMain ? <Caption words={words.filter((w) => !(p.scenes || []).some((sc) => sc.motion && isFullscreen(sc.motion.kind) && w.start >= sc.start - 0.01 && w.start < sc.end))} S={S} accent={accent} height={height} /> : null}

      {p.hook ? <Hook text={p.hook} accent={accent} ink={P.ink} fontSize={fontSize} width={width} /> : null}
      {p.lowerThird ? <LowerThird text={p.lowerThird} accent={accent} ink={P.ink} fontSize={fontSize} width={width} height={height} /> : null}
      {p.progress && inMain ? <ProgressBar accent={accent} total={baseF} /> : null}
      {p.grain ? <Grain /> : null}
      {p.cta ? <Cta text={p.cta} accent={accent} ink={P.ink} fontSize={fontSize} endF={baseF} /> : null}

      {creditsF ? (
        <EndCredits
          startFrame={baseF} durF={creditsF}
          bg={p.creditsBg} logo={p.creditsLogo} heading={p.creditsHeading} text={p.creditsText}
          accent={accent} ink={P.ink} font={fontFamily}
        />
      ) : null}

      {}
      {p.narration ? <AudioC src={staticFile(p.narration)} volume={1} /> : null}
      {p.music ? (
        <AudioC
          src={staticFile(String(p.music).replace(/^\/?public\//, ''))}
          loop
          volume={(f) => {
            const base = p.duck ? 1 - 0.62 * voice[Math.min(f, voice.length - 1)] : 1;
            const inFade = Math.min(1, f / fps);
            const outFade = Math.min(1, (durationInFrames - f) / (fps * 1.8));
            const swell = creditsF ? 1 + 0.5 * cl((f - baseF) / fps) : 1;
            return (p.musicVolume || 0.18) * base * inFade * outFade * swell;
          }}
        />
      ) : null}
      {p.sfx && p.cut ? segs.slice(1).map((s, i) => (
        <Sequence key={'w' + i} from={Math.max(0, s.atF - 3)} durationInFrames={40}>
          <AudioC src={staticFile('sfx/' + (i % 2 ? 'swoosh' : 'whoosh') + '.wav')} volume={0.12} />
        </Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
