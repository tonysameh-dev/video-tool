import React from 'react';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';

const {fontFamily: FONT} = loadFont('normal', {weights: ['600', '800', '900'], subsets: ['arabic', 'latin']});
const BG = '#071E44', YEL = '#FFC93C', ORG = '#FF6B3D', BLU = '#3FA9F5', GRN = '#4CD08A', RED = '#FF4D5A', CREAM = '#F4EBDD';
const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);
const W = 720, H = 1280;

// ---- word timing: weight words by length inside each narrated line ----
export const wordTimes = (text, dur, pause) => {
  const ws = text.split(/\s+/).filter(Boolean);
  const wt = ws.map((w) => w.replace(/[^\u0600-\u06FF]/g, '').length + 1.5);
  const place = (from, to, i0, i1) => { const sub = wt.slice(i0, i1), tot = sub.reduce((a, b) => a + b, 0); let acc = 0; return sub.map((v) => { const s = from + (acc / tot) * (to - from); acc += v; return s; }); };
  const cut = pause ? ws.findIndex((w) => /[،,]$/.test(w)) : -1;
  let starts;
  if (cut >= 0) starts = [...place(0.05, pause[0] - 0.05, 0, cut + 1), ...place(pause[1], dur - 0.1, cut + 1, ws.length)];
  else { const w2 = ws.map((w, i) => wt[i] + (/[،,.!؟?]$/.test(w) ? 2.2 : 0)); const tot = w2.reduce((a, b) => a + b, 0); let acc = 0; starts = w2.map((v) => { const s = 0.05 + (acc / tot) * Math.max(0.5, dur - 0.2); acc += v; return s; }); }
  return ws.map((w, i) => ({text: w, start: starts[i]}));
};

const Txt = ({children, size = 60, color = CREAM, weight = 900, style}) => (
  <div style={{direction: 'rtl', fontFamily: FONT, fontWeight: weight, fontSize: size, color, lineHeight: 1.25, textAlign: 'center', ...style}}>{children}</div>
);
const Pop = ({t, at = 0, children, style, damp = 11}) => {
  const {fps} = useVideoConfig();
  const k = spring({frame: Math.round((t - at) * fps), fps, config: {damping: damp, stiffness: 170}});
  if (t < at) return null;
  return <div style={{opacity: cl(k * 2), transform: `scale(${0.6 + 0.4 * k})`, ...style}}>{children}</div>;
};

// ---- caption: whole line always visible (dim), spoken words light up ----
const Caption = ({words, t}) => (
  <div style={{position: 'absolute', left: 40, right: 40, top: 890, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', direction: 'rtl', columnGap: 16, rowGap: 6}}>
    {words.map((w, i) => {
      const on = t >= w.start, live = on && (!words[i + 1] || t < words[i + 1].start);
      return <span key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: 50, lineHeight: 1.3, color: live ? YEL : CREAM, opacity: on ? 1 : 0.28, display: 'inline-block', transform: `scale(${live ? 1.08 : 1})`, textShadow: '0 4px 18px rgba(0,0,0,.6)'}}>{w.text}</span>;
    })}
  </div>
);

// ---- shared icons ----
const Burst = ({size, t, color = YEL, text = 'طَق!'}) => {
  const pts = Array.from({length: 24}, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 0.62 : 1; return `${50 + Math.cos(a) * 50 * r},${50 + Math.sin(a) * 50 * r}`; }).join(' ');
  return <div style={{position: 'relative', width: size, height: size}}>
    <svg viewBox="0 0 100 100" width={size} height={size}><polygon points={pts} fill={color} /></svg>
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Txt size={size * 0.3} color={BG}>{text}</Txt></div>
  </div>;
};
const Ring = ({cx, cy, t, at, color = BLU, max = 70}) => {
  const p = cl((t - at) / 0.7);
  if (t < at || p >= 1) return null;
  return <div style={{position: 'absolute', left: cx - max * p, top: cy - max * p, width: max * p * 2, height: max * p * 2, borderRadius: '50%', border: `${6 * (1 - p) + 1}px solid ${color}`, opacity: 1 - p}} />;
};

// S1: hook, burst + flipping calendar ("كل يوم")
const S1 = ({t, dur, words}) => {
  const day = 1 + Math.floor(Math.max(0, t - 0.35) / 0.1) % 31;
  const beats = [0.2, 0.9, 1.6];
  const last = beats.filter((b) => t >= b).pop();
  const pulse = last != null ? 1 + 0.25 * Math.max(0, 1 - (t - last) * 5) : 1;
  return <>
    <div style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${pulse}) rotate(${Math.sin(t * 9) * 3}deg)`}}>
      <Pop t={t} at={0.05}><Burst size={380} t={t} /></Pop>
    </div>
    {beats.map((b, i) => <Ring key={i} cx={W / 2} cy={310} t={t} at={b} color={YEL} max={260} />)}
    <Pop t={t} at={words[Math.max(0, words.length - 2)].start - 0.1} style={{position: 'absolute', top: 560, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{width: 300, height: 290, borderRadius: 28, background: CREAM, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.5)'}}>
        <div style={{height: 70, background: RED}}><Txt size={44} color="#fff" style={{paddingTop: 8}}>كل يوم</Txt></div>
        <Txt size={150} color={BG} style={{marginTop: 4}}>{day}</Txt>
      </div>
    </Pop>
  </>;
};

// S2: myth then evidence
const S2 = ({t, dur, words}) => {
  const bus = words.findIndex((w) => w.text.startsWith('بس'));
  const tB = bus > 0 ? words[bus].start : dur * 0.45;
  const A = t < tB;
  const crowd = [0, 1, 2];
  return <>
    {A ? <>
      <div style={{position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 36}}>
        {crowd.map((i) => <Pop key={i} t={t} at={0.1 + i * 0.12}><svg width="120" height="170" viewBox="0 0 120 170"><circle cx="60" cy="42" r="32" fill={CREAM} /><path d="M10 160 Q10 90 60 90 Q110 90 110 160 Z" fill={CREAM} /></svg></Pop>)}
      </div>
      <Pop t={t} at={Math.max(0.5, words[Math.min(words.length - 1, 2)].start)} style={{position: 'absolute', top: 480, left: 90, right: 90}}>
        <div style={{background: CREAM, borderRadius: 40, padding: '26px 20px', position: 'relative', transform: `rotate(${Math.sin(t * 7) * 1.5}deg)`}}>
          <Txt size={92} color={RED}>خشونة؟!</Txt>
          <div style={{position: 'absolute', top: -22, left: '50%', width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderBottom: `26px solid ${CREAM}`, transform: 'translateX(-50%)'}} />
        </div>
      </Pop>
    </> : <>
      {(() => { const k = t - tB; const p = eo(k / 0.6), brk = eo((k - 0.7) / 0.4);
        return <div style={{position: 'absolute', top: 170, left: 0, right: 0, height: 700}}>
          <Pop t={k} at={0}><div style={{position: 'absolute', top: 0, left: 160, right: 160, background: BLU, borderRadius: 34, padding: '18px 10px'}}><Txt size={54} color={BG}>طقطقة الصوابع</Txt></div></Pop>
          <Pop t={k} at={0.25}><div style={{position: 'absolute', top: 470, left: 160, right: 160, background: ORG, borderRadius: 34, padding: '18px 10px'}}><Txt size={54} color={BG}>خشونة المفاصل</Txt></div></Pop>
          <svg width={W} height={700} style={{position: 'absolute', top: 0, left: 0}}>
            <line x1={W / 2} y1={110} x2={W / 2} y2={110 + 120 * p} stroke={CREAM} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" opacity={1 - brk * 0.7} />
            <line x1={W / 2} y1={470 - 120 * p} x2={W / 2} y2={470} stroke={CREAM} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" opacity={1 - brk * 0.7} />
            <g opacity={brk} transform={`translate(${W / 2} 290) scale(${0.5 + 0.5 * brk})`}><circle r="60" fill={RED} /><path d="M-26 -26 L26 26 M26 -26 L-26 26" stroke="#fff" strokeWidth="12" strokeLinecap="round" /></g>
          </svg>
          <Pop t={k} at={1.0} style={{position: 'absolute', top: 372, left: 0, right: 0}}><div style={{display: 'flex', justifyContent: 'center'}}><div style={{background: BG, padding: '2px 22px', borderRadius: 18}}><Txt size={40} color={YEL}>الدراسات: ما لقتش علاقة</Txt></div></div></Pop>
        </div>; })()}
    </>}
  </>;
};

// S3: joint illustration with zoom, bubble pops, label arrows
const S3 = ({t, dur, words}) => {
  const iF = words.findIndex((w) => w.text.includes('فقاعات')), iS = words.findIndex((w) => w.text.startsWith('سائل')), iM = words.findIndex((w) => w.text.startsWith('عضم'));
  const tF = iF >= 0 ? words[iF].start : 1, tS = iS >= 0 ? words[iS].start : 2, tM = iM >= 0 ? words[iM].start : dur * 0.65;
  const zoom = 1.2 + 1.6 * eo(t / 1.1);
  const IW = 280, IH = IW * (1165 / 430), jx = 0.5, jy = 0.535;
  const bubbles = [[0.425, 0.532], [0.475, 0.53], [0.66, 0.532]];
  const boxW = 600, boxH = 700;
  const sc = zoom * (boxH * 1.0) / IH * 1.0;
  const px = (fx) => boxW / 2 + (fx - jx) * IW * sc, py = (fy) => boxH / 2 + (fy - jy) * IH * sc;
  const shown = cl(t / 0.4);
  return <>
    <div style={{position: 'absolute', top: 150, left: (W - boxW) / 2, width: boxW, height: boxH, borderRadius: 40, overflow: 'hidden', background: '#071E44', border: `5px solid ${YEL}`, opacity: shown, boxShadow: '0 20px 70px rgba(0,0,0,.55)'}}>
      <Img src={staticFile('library/finger-joint.png')} style={{position: 'absolute', width: IW * sc, height: IH * sc, left: boxW / 2 - jx * IW * sc, top: boxH / 2 - jy * IH * sc}} />
      {bubbles.map(([fx, fy], i) => <Ring key={i} cx={px(fx)} cy={py(fy)} t={t} at={tF + 0.1 + i * 0.22} color="#fff" max={52} />)}
      {t > tF && bubbles.map(([fx, fy], i) => <div key={'b' + i} style={{position: 'absolute', left: px(fx) - 38, top: py(fy) - 38, width: 76, height: 76, borderRadius: '50%', border: `4px solid ${YEL}`, opacity: 0.55 + 0.45 * Math.sin(t * 6 + i)}} />)}
    </div>
    <Pop t={t} at={0.1} style={{position: 'absolute', top: 124, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}><div style={{background: YEL, color: BG, fontFamily: FONT, fontWeight: 900, fontSize: 34, padding: '4px 30px', borderRadius: 999}}>رسم توضيحي</div></Pop>
    <Pop t={t} at={tF} style={{position: 'absolute', top: 245, left: 20}}><div style={{background: BG, border: `4px solid ${YEL}`, borderRadius: 24, padding: '8px 22px'}}><Txt size={44} color={YEL}>فقاعات غاز</Txt></div></Pop>
    <Pop t={t} at={tS} style={{position: 'absolute', top: 700, right: 14}}><div style={{background: BG, border: `4px solid ${BLU}`, borderRadius: 24, padding: '8px 22px'}}><Txt size={44} color={BLU}>سائل المفصل</Txt></div></Pop>
    <Pop t={t} at={tM} style={{position: 'absolute', top: 440, left: 70, right: 70}}>
      <div style={{background: RED, borderRadius: 30, padding: '16px 10px', position: 'relative', transform: 'rotate(-4deg)'}}>
        <Txt size={64} color="#fff">عضم بيحتك؟</Txt>
        <div style={{position: 'absolute', left: -10, right: -10, top: '50%', height: 10 * eo((t - tM - 0.3) / 0.25), background: BG, transform: 'translateY(-50%)'}} />
      </div>
    </Pop>
  </>;
};

// S4: caution
const S4 = ({t, dur, words}) => {
  const iW = words.findIndex((w) => w.text.startsWith('وجع')), iR = words.findIndex((w) => w.text.startsWith('ورم')), iK = words.findIndex((w) => w.text.startsWith('اكشف')), iB = words.findIndex((w) => w.text.startsWith('ومتطقطقهاش'));
  const tW = iW >= 0 ? words[iW].start : 0.8, tR = iR >= 0 ? words[iR].start : 1.3, tK = iK >= 0 ? words[iK].start : 2, tB = iB >= 0 ? words[iB].start : 3;
  return <>
    <Pop t={t} at={tW} style={{position: 'absolute', top: 190, left: 60, width: 280}}>
      <div style={{background: ORG, borderRadius: 36, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="90" height="110" viewBox="0 0 90 110"><path d="M52 4 L14 62 H40 L30 106 L76 44 H48 Z" fill={YEL} stroke={BG} strokeWidth="5" strokeLinejoin="round" /></svg>
        <Txt size={64} color={BG}>وجع</Txt>
      </div>
    </Pop>
    <Pop t={t} at={tR} style={{position: 'absolute', top: 190, right: 60, width: 280}}>
      <div style={{background: RED, borderRadius: 36, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r={30 + 14 * (0.5 + 0.5 * Math.sin(t * 5))} fill="#ffd0d0" stroke={BG} strokeWidth="5" /></svg>
        <Txt size={64} color="#fff">ورم</Txt>
      </div>
    </Pop>
    <Pop t={t} at={tK} style={{position: 'absolute', top: 520, left: 110, right: 110}}>
      <div style={{background: GRN, borderRadius: 44, padding: '26px 10px', textAlign: 'center'}}>
        <svg width="100" height="100" viewBox="0 0 100 100"><rect x="34" y="8" width="32" height="84" rx="8" fill="#fff" /><rect x="8" y="34" width="84" height="32" rx="8" fill="#fff" /></svg>
        <Txt size={78} color={BG}>اكشف</Txt>
      </div>
    </Pop>
    <Pop t={t} at={tB} style={{position: 'absolute', top: 810, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{position: 'relative', width: 110, height: 110}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: '50%', border: `12px solid ${RED}`}} />
        <div style={{position: 'absolute', left: 8, right: 8, top: 50, height: 12, background: RED, transform: 'rotate(-45deg)'}} />
        <Txt size={34} color={CREAM} style={{paddingTop: 34}}>طَق</Txt>
      </div>
    </Pop>
  </>;
};

// S5: viewer question
const S5 = ({t, dur, words}) => {
  const iS = words.findIndex((w) => w.text.startsWith('بتطقطق')), iB = words.findIndex((w) => w.text.startsWith('بيعصبك'));
  const tS = iS >= 0 ? words[iS].start : 0.8, tB = iB >= 0 ? words[iB].start : 2.2;
  return <>
    <Pop t={t} at={0.05} style={{position: 'absolute', top: 160, left: 0, right: 0}}><Txt size={190} color={YEL} style={{transform: `rotate(${Math.sin(t * 4) * 6}deg)`}}>؟</Txt></Pop>
    <Pop t={t} at={tS} style={{position: 'absolute', top: 500, left: 50, width: 300}}>
      <div style={{background: BLU, borderRadius: 40, padding: '36px 10px', transform: `scale(${1 + 0.03 * Math.sin(t * 6)})`}}><Txt size={62} color={BG}>بتطقطق</Txt></div>
    </Pop>
    <Pop t={t} at={tB} style={{position: 'absolute', top: 500, right: 50, width: 300}}>
      <div style={{background: ORG, borderRadius: 40, padding: '36px 10px', transform: `scale(${1 + 0.03 * Math.sin(t * 6 + 2)})`}}><Txt size={62} color={BG}>بيعصبك</Txt></div>
    </Pop>
    <Pop t={t} at={tB + 0.5} style={{position: 'absolute', top: 760, left: 0, right: 0}}><Txt size={46} color={CREAM} weight={800}>قولنا في الكومنتات</Txt></Pop>
  </>;
};

const SCENES = [S1, S2, S3, S4, S5];
const Dust = ({f}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 26}, (_, i) => { const x = (i * 137) % W, y = (H - ((i * 211 + f * (0.4 + (i % 5) * 0.15)) % H)); return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill="#fff" opacity={0.08 + (i % 4) * 0.03} />; })}
  </svg>
);

// props: lines [{text}], starts [s], durs [s], total (s)
export const KnuckleShort = ({lines, starts, durs, speech, pauses, total}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  let idx = 0; starts.forEach((s, i) => { if (t >= s - 0.001) idx = i; });
  const Scene = SCENES[idx], lt = t - starts[idx];
  const words = wordTimes(lines[idx].text, (speech || durs)[idx], pauses && pauses[idx]);
  const flash = cl(1 - lt / 0.12);
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 38%, #123A7A 0%, ${BG} 62%, #040F24 100%)`, overflow: 'hidden'}}>
      <Dust f={f} />
      <div style={{position: 'absolute', top: 44, left: 40, right: 40, display: 'flex', gap: 8, direction: 'rtl'}}>
        {lines.map((_, i) => <div key={i} style={{flex: 1, height: 8, borderRadius: 4, background: '#ffffff30', overflow: 'hidden'}}><div style={{height: '100%', width: `${cl((t - starts[i]) / durs[i]) * 100}%`, background: YEL}} /></div>)}
      </div>
      <div style={{position: 'absolute', top: 66, right: 40, background: ORG, color: BG, fontFamily: FONT, fontWeight: 900, fontSize: 30, padding: '4px 22px', borderRadius: 999, direction: 'rtl'}}>هيحصل إيه؟</div>
      <Scene key={idx} t={lt} dur={durs[idx]} words={words} />
      <Caption words={words} t={lt} />
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: flash * 0.12}} />
    </AbsoluteFill>
  );
};
