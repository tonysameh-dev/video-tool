import React, {useMemo} from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';
import {Graphics} from './Graphics';

const {fontFamily} = loadFont('normal', {weights: ['600', '800'], subsets: ['arabic', 'latin']});
const clamp01 = (x) => Math.min(1, Math.max(0, x));

const S = {accent: '#FFFFFF', accentText: '#111111', palette: ['#FFFFFF'], grad: ['#FFFFFF', '#FFFFFF']};

const makePages = (words) => {
  const pages = [];
  let cur = [];
  words.forEach((w) => {
    const prev = cur[cur.length - 1];
    if (cur.length >= 6 || (prev && w.start - prev.end > 0.8)) { pages.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?؟]$/.test(w.text)) { pages.push(cur); cur = []; }
  });
  if (cur.length) pages.push(cur);
  return pages.map((ws) => ({words: ws, start: ws[0].start, end: ws[ws.length - 1].end}));
};

const WordCircle = ({p, size}) => (
  <svg viewBox="0 0 100 50" preserveAspectRatio="none" style={{position: 'absolute', left: '-14%', top: '-22%', width: '128%', height: '144%', overflow: 'visible', pointerEvents: 'none', filter: 'drop-shadow(0 0 3px #000)'}}>
    <path d="M 10 28 C 4 8, 86 0, 96 20 C 102 42, 24 54, 6 34 C 3 30, 8 22, 16 18"
      fill="none" stroke="#fff" strokeWidth={size * 0.075} strokeLinecap="round" vectorEffect="non-scaling-stroke"
      pathLength={1} strokeDasharray={1} strokeDashoffset={1 - (1 - Math.pow(1 - clamp01(p), 3))} opacity={p > 0 ? 1 : 0} />
  </svg>
);

export const EduVideo = ({video, words = [], segments = [], elements = []}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => makePages(words), [words]);
  const segs = segments.length ? segments : [{fromF: 0, durF: 99999, atF: 0}];

  const hideAt = (i) => { const p = pages[i], nx = pages[i + 1]; return nx ? Math.min(nx.start, p.end + 0.7) : p.end + 0.7; };
  const idx = pages.findIndex((p, i) => t >= p.start - 0.05 && t < hideAt(i));
  const page = idx >= 0 ? pages[idx] : null;
  const fontSize = Math.round(Math.min(width, height) * 0.052);
  const enter = page ? spring({frame: frame - Math.round((page.start - 0.05) * fps), fps, config: {damping: 16, stiffness: 220}}) : 1;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {video ? segs.map((s, i) => (
        <Sequence key={i} from={s.atF} durationInFrames={s.durF}>
          <AbsoluteFill>
            <OffthreadVideo src={staticFile(video)} startFrom={s.fromF} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          </AbsoluteFill>
        </Sequence>
      )) : null}

      <Graphics elements={elements} S={S} font={fontFamily} sfx={true} />

      {page ? (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: height * 0.07, display: 'flex', justifyContent: 'center', padding: '0 6%'}}>
          <div style={{direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: fontSize * 0.28, rowGap: fontSize * 0.1,
            fontFamily, fontWeight: 800, fontSize, lineHeight: 1.4, color: '#fff', background: 'rgba(0,0,0,0.62)', borderRadius: fontSize * 0.3,
            padding: `${fontSize * 0.22}px ${fontSize * 0.5}px`, opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - Math.min(1, enter)) * 14}px)`}}>
            {page.words.map((w, i) => {
              const circ = !!w.circle;
              const pop = circ ? spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 12, stiffness: 180}}) : 0;
              return (
                <span key={i} style={{position: 'relative', display: 'inline-block', transform: circ ? `scale(${1 + 0.08 * Math.min(1, pop)})` : 'none'}}>
                  {w.text}
                  {circ ? <WordCircle p={(t - w.start) / 0.5} size={fontSize} /> : null}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
