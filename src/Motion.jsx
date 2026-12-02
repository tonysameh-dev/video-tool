import React from 'react';
import {spring} from 'remotion';

const cl = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { const p = cl(x); return 1 - Math.pow(1 - p, 3); };
const CREAM = '#F4EBDD', ORANGE = '#FF6B3D', BLUE = '#3FA9F5', GREEN = '#6BC96B', DIM = '#314459', PANEL = '#14233A';
const fmt = (n) => Number.isInteger(n) ? Math.round(n).toLocaleString('en-US') : n.toFixed(1);
const Txt = ({x, y, size = 34, fill = CREAM, weight = 800, anchor = 'middle', font, children, opacity = 1}) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight} textAnchor={anchor} fontFamily={font} opacity={opacity} direction="rtl" style={{unicodeBidi: 'plaintext'}}>{children}</text>
);

function Ring({m, t, font}) {
  const v = m.values[0], p = ease(t / 1.4), R = 190, C = 2 * Math.PI * R;
  return <g>
    <circle cx={300} cy={290} r={R} fill="none" stroke={DIM} strokeWidth={26} />
    <circle cx={300} cy={290} r={R} fill="none" stroke={BLUE} strokeWidth={26} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - (v / 100) * p)} transform="rotate(-90 300 290)" style={{filter: 'drop-shadow(0 0 14px #3FA9F5aa)'}} />
    <Txt x={300} y={322} size={110} font={font}>{fmt(v * p)}%</Txt>
    {m.labels[0] ? <Txt x={300} y={420} size={32} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Bars({m, t, font}) {
  const n = Math.min(3, m.values.length), mx = Math.max(100, ...m.values);
  return <g>{m.values.slice(0, n).map((v, i) => {
    const y = 130 + i * (n === 1 ? 0 : 140) + (n === 1 ? 120 : 0), p = ease((t - i * 0.3) / 1.1), W = 480;
    return <g key={i}>
      {m.labels[i] ? <Txt x={540} y={y - 18} size={30} anchor="end" fill="#9fb3c8" font={font}>{m.labels[i]}</Txt> : null}
      <rect x={60} y={y} width={W} height={46} rx={23} fill={DIM} />
      <rect x={60} y={y} width={Math.max(0, W * (v / mx) * p)} height={46} rx={23} fill={i % 2 ? BLUE : ORANGE} />
      <Txt x={60} y={y - 18} size={34} anchor="start" font={font}>{fmt(v * p)}{mx <= 100 ? '%' : ''}</Txt>
    </g>;
  })}</g>;
}
function Counter({m, t, font}) {
  const v = m.values[0], p = ease(t / 1.6);
  return <g>
    <Txt x={300} y={300} size={v >= 1e6 ? 96 : 130} font={font}>{fmt(v * p)}</Txt>
    <rect x={150} y={330} width={300 * p} height={6} rx={3} fill={ORANGE} />
    {m.unit ? <Txt x={300} y={395} size={34} fill="#9fb3c8" font={font}>{m.unit}</Txt> : null}
  </g>;
}
function Gauge({m, t, font}) {
  const range = m.values.length > 1, lo = range ? Math.min(...m.values) : null, hi = Math.max(...m.values);
  const max = Math.max(10, Math.ceil((hi * 1.4) / 10) * 10);
  const a = (v) => -135 + (v / max) * 270, p = ease(t / 1.5), cx = 300, cy = 270, R = 175;
  const pt = (deg, r) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
  const arc = (d0, d1, r) => { const [x0, y0] = pt(d0, r), [x1, y1] = pt(d1, r); return `M ${x0} ${y0} A ${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  const [nx, ny] = pt(a(hi * p), R - 30);
  const bandEnd = lo != null ? lo + (hi - lo) * p : 0;
  return <g>
    <circle cx={cx} cy={cy} r={R + 24} fill={PANEL} />
    <path d={arc(-135, 135, R)} stroke={DIM} strokeWidth={16} fill="none" strokeLinecap="round" />
    {range ? <path d={arc(a(lo), a(Math.max(lo + 0.01, bandEnd)), R)} stroke={GREEN} strokeWidth={22} fill="none" strokeLinecap="butt" /> : null}
    {Array.from({length: 7}, (_, i) => { const v = (max / 6) * i, [x, y] = pt(a(v), R - 44); return <Txt key={i} x={x} y={y + 8} size={22} fill="#5f7691" font={font}>{Math.round(v)}</Txt>; })}
    {range ? [lo, hi].map((v, i) => { const [x, y] = pt(a(v), R + 52); return <Txt key={i} x={x} y={y + 10} size={34} fill={GREEN} font={font} opacity={p}>{fmt(v)}</Txt>; })
      : <g><line x1={cx} y1={cy} x2={nx} y2={ny} stroke={ORANGE} strokeWidth={9} strokeLinecap="round" /><circle cx={cx} cy={cy} r={16} fill={CREAM} /></g>}
    <Txt x={cx} y={545} size={64} font={font} fill={range ? GREEN : CREAM}>{range ? `${fmt(lo)} – ${fmt(hi)}` : fmt(hi * p)}</Txt>
    {m.unit ? <Txt x={cx} y={592} size={30} fill="#9fb3c8" font={font}>{m.unit}</Txt> : null}
  </g>;
}
function Dots({m, t, font}) {
  const v = m.values[0], lit = Math.round(v), shown = Math.floor(t * 40);
  return <g>
    {Array.from({length: 100}, (_, i) => { const on = i < lit && i < shown; return <rect key={i} x={70 + (i % 10) * 49} y={80 + Math.floor(i / 10) * 40} width={38} height={30} rx={6} fill={on ? BLUE : DIM} opacity={on ? 1 : 0.7} />; })}
    <Txt x={300} y={535} size={52} font={font}>{fmt(Math.min(lit, shown))} / 100</Txt>
    {m.labels[0] ? <Txt x={300} y={578} size={28} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Strike({m, t, font}) {
  const n = Math.min(12, Math.round(m.values[0])), k = Math.min(n, Math.round(m.values.length > 1 ? m.values[1] : n)), cols = Math.min(6, n);
  return <g>
    {Array.from({length: n}, (_, i) => { const x = 300 + (i % cols - (cols - 1) / 2) * 90, y = 230 + Math.floor(i / cols) * 100, p = ease(t * 1.2 - 0.3 - i * 0.18);
      return <g key={i}><circle cx={x} cy={y} r={34} fill={PANEL} stroke={i < k && p > 0 ? ORANGE : '#5c7390'} strokeWidth={5} />
        {i < k ? <line x1={x - 26} y1={y + 26} x2={x - 26 + 52 * p} y2={y + 26 - 52 * p} stroke={ORANGE} strokeWidth={8} strokeLinecap="round" /> : null}</g>; })}
    <Txt x={300} y={500} size={60} font={font}>{fmt(Math.round(Math.min(k, Math.max(0, (t * 1.2 - 0.3) / 0.18))))} / {n}</Txt>
    {m.labels[0] ? <Txt x={300} y={550} size={28} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Fill({m, t, f, font}) {
  const down = m.trend === 'down', p = ease(t / 3), lvl = down ? 0.9 - 0.75 * p : 0.12 + 0.75 * p;
  const x0 = 200, w = 200, top = 140, h = 320, yw = top + h * (1 - lvl), wave = Math.sin(f * 0.15) * 5;
  return <g>
    <defs><clipPath id="tankclip"><rect x={x0} y={top} width={w} height={h} rx={26} /></clipPath></defs>
    {!down && p < 1 ? <path d={`M 150 90 Q 190 90 ${300 + Math.sin(f * 0.3) * 4} ${yw}`} stroke={BLUE} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.85} /> : null}
    <rect x={x0} y={top} width={w} height={h} rx={26} fill={PANEL} />
    <g clipPath="url(#tankclip)"><path d={`M ${x0} ${yw + wave} Q ${x0 + w / 4} ${yw - wave * 2} ${x0 + w / 2} ${yw + wave} T ${x0 + w} ${yw + wave} V ${top + h} H ${x0} Z`} fill={BLUE} opacity={0.95} /></g>
    <rect x={x0} y={top} width={w} height={h} rx={26} fill="none" stroke={CREAM} strokeWidth={8} />
    {down ? Array.from({length: 3}, (_, i) => <circle key={i} cx={x0 + w / 2 + 6} cy={top + h + 22 + ((f * 2 + i * 22) % 50)} r={6} fill={BLUE} opacity={0.8} />) : null}
    {m.labels[0] ? <Txt x={300} y={580} size={32} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Line({m, t, font}) {
  const pts = {up: [0.85, 0.7, 0.55, 0.4, 0.25, 0.1], down: [0.1, 0.25, 0.4, 0.55, 0.7, 0.85], dip: [0.3, 0.3, 0.8, 0.5, 0.35, 0.3], '': [0.5, 0.35, 0.6, 0.3, 0.55, 0.4]}[m.trend || ''];
  const X = (i) => 70 + (i / 5) * 460, Y = (v) => 150 + v * 300;
  let d = `M ${X(0)} ${Y(pts[0])}`; for (let i = 1; i < pts.length; i++) d += ` C ${X(i) - 46} ${Y(pts[i - 1])}, ${X(i) - 46} ${Y(pts[i])}, ${X(i)} ${Y(pts[i])}`;
  const p = ease(t / 2.2);
  return <g>
    <path d="M 70 130 V 470 H 540" stroke="#5c7390" strokeWidth={4} fill="none" />
    {[0.25, 0.5, 0.75].map((r) => <line key={r} x1={70} x2={540} y1={130 + r * 340} y2={130 + r * 340} stroke={DIM} strokeWidth={2} />)}
    <line x1={70} x2={540} y1={Y(0.5)} y2={Y(0.5)} stroke={ORANGE} strokeWidth={3} strokeDasharray="10 8" opacity={0.8} />
    <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={BLUE} strokeWidth={9} fill="none" strokeLinecap="round" style={{filter: 'drop-shadow(0 0 10px #3FA9F5aa)'}} />
    {m.labels[0] ? <Txt x={300} y={535} size={32} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Flow({m, t, f, font}) {
  const A = {x: 110, y: 300}, B = {x: 490, y: 300};
  const at = (u) => ({x: A.x + (B.x - A.x) * u, y: 300 - Math.sin(u * Math.PI) * 130});
  const on = ease(t / 0.8);
  return <g opacity={on}>
    <path d={`M ${A.x} ${A.y} Q 300 ${300 - 260} ${B.x} ${B.y}`} stroke={DIM} strokeWidth={6} fill="none" strokeDasharray="4 10" />
    {Array.from({length: 7}, (_, i) => { const u = ((f * 0.012 + i / 7) % 1), pt = at(u); return <circle key={i} cx={pt.x} cy={pt.y} r={11} fill={i % 2 ? BLUE : CREAM} opacity={Math.sin(u * Math.PI)} />; })}
    {[A, B].map((n, i) => <g key={i}><circle cx={n.x} cy={n.y} r={58} fill={PANEL} stroke={i ? BLUE : ORANGE} strokeWidth={6} />{m.labels[i] ? <Txt x={n.x} y={n.y + 100} size={30} font={font}>{m.labels[i]}</Txt> : null}</g>)}
  </g>;
}
function Columns({m, t, font}) {
  const hs = m.trend === 'down' ? [300, 140] : m.trend === 'up' ? [140, 300] : [260, 260];
  return <g>
    <line x1={90} x2={510} y1={470} y2={470} stroke="#5c7390" strokeWidth={5} />
    {hs.map((h, i) => { const p = ease((t - i * 0.35) / 1.1), x = i ? 340 : 120; return <g key={i}>
      <rect x={x} y={470 - h * p} width={140} height={h * p} rx={14} fill={i ? BLUE : ORANGE} />
      {m.labels[i] ? <Txt x={x + 70} y={520} size={30} font={font}>{m.labels[i]}</Txt> : null}</g>; })}
  </g>;
}


const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const COLD = [63, 169, 245], HOT = [255, 107, 61];
function Heater({m, t, f, font}) {
  const cyc = (t % 6) / 6, h = cyc < 0.5 ? cyc * 2 : 1 - (cyc - 0.5) * 1.4, on = cyc < 0.5; // heats for 3s, cools for 3s (illustrative cycle)
  const hh = Math.min(1, Math.max(0, h)), x0 = 190, w = 220, top = 80, ht = 380, ent = ease(t / 0.8);
  const zig = (y) => { let d = `M ${x0 + 40} ${y}`; for (let i = 0; i < 8; i++) d += ` l ${(w - 80) / 8} ${i % 2 ? 14 : -14}`; return d; };
  return <g opacity={ent}>
    <defs>
      <linearGradient id="hw" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={rgb(mix(COLD, HOT, hh * 0.65))} /><stop offset="1" stopColor={rgb(mix(COLD, HOT, hh))} /></linearGradient>
      <clipPath id="hclip"><rect x={x0 + 8} y={top + 8} width={w - 16} height={ht - 16} rx={64} /></clipPath>
    </defs>
    <rect x={x0 - 8} y={top - 8} width={w + 16} height={ht + 16} rx={80} fill={CREAM} />
    <g clipPath="url(#hclip)"><rect x={x0} y={top} width={w} height={ht} fill="url(#hw)" />
      {Array.from({length: 7}, (_, i) => { const u = ((f * 0.01 + i / 7) % 1); return <circle key={i} cx={x0 + 30 + ((i * 53) % (w - 60)) + Math.sin(f * 0.1 + i) * 6} cy={top + ht - 30 - u * (ht - 70)} r={5} fill="#ffffff" opacity={0.35 * hh + 0.1} />; })}
    </g>
    <path d={zig(top + ht - 70)} stroke={on ? '#FFD27A' : '#7a4a3a'} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{filter: on ? 'drop-shadow(0 0 14px #FF6B3D)' : 'none'}} />
    {on ? [0, 1, 2].map((i) => { const u = ((f * 0.02 + i / 3) % 1); return <path key={i} d={`M ${x0 + 70 + i * 40} ${top + ht - 90 - u * 120} q 10 -12 20 0 t 20 0`} stroke="#FF9A6B" strokeWidth={5} fill="none" opacity={1 - u} />; }) : null}
    <path d={`M ${x0 + 50} ${top + ht + 8} v 70`} stroke={rgb(COLD)} strokeWidth={14} strokeLinecap="round" />
    <path d={`M ${x0 + w - 50} ${top + ht + 8} v 70`} stroke={rgb(HOT)} strokeWidth={14} strokeLinecap="round" />
    <path d={`M ${x0 + w - 70} ${top - 8} v -34 h 150`} stroke={rgb(mix(COLD, HOT, hh))} strokeWidth={14} fill="none" strokeLinecap="round" />
    <circle cx={x0 - 60} cy={top + 120} r={30} fill={PANEL} stroke={on ? ORANGE : '#5c7390'} strokeWidth={6} />
    <circle cx={x0 - 60} cy={top + 120} r={12} fill={on ? ORANGE : '#5c7390'} />
    <Txt x={x0 - 60} y={top + 185} size={24} fill="#9fb3c8" font={font}>{on ? 'ON' : 'OFF'}</Txt>
    {m.labels[0] ? <Txt x={300} y={590} size={32} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
function Dam({m, t, f, font}) {
  const base = m.trend === 'down' ? 0.85 - 0.45 * ease(t / 4) : m.trend === 'up' ? 0.4 + 0.45 * ease(t / 4) : 0.65;
  const gy = 470, wallX = 270, wallW = 120, lvl = gy - 300 * base, wob = Math.sin(f * 0.12) * 4, ent = ease(t / 0.8);
  const lvl2 = gy - 40, flowOn = ease((t - 0.8) / 0.8);
  return <g opacity={ent}>
    <rect x={40} y={gy} width={520} height={40} fill="#233247" />
    <path d={`M 40 ${lvl + wob} Q 105 ${lvl - wob * 2} 170 ${lvl + wob} T ${wallX} ${lvl + wob} V ${gy} H 40 Z`} fill={BLUE} opacity={0.9} />
    {Array.from({length: 4}, (_, i) => { const u = ((f * 0.01 + i / 4) % 1); return <path key={i} d={`M ${50 + u * 200} ${lvl - 60 - i * 8} l 18 0 l -6 -6 m 6 6 l -6 6`} stroke={CREAM} strokeWidth={4} fill="none" opacity={Math.sin(u * Math.PI) * 0.6} />; })}
    <line x1={40} x2={wallX} y1={lvl} y2={lvl} stroke={CREAM} strokeWidth={2} strokeDasharray="8 8" opacity={0.5} />
    <path d={`M ${wallX} ${gy - 300} L ${wallX + wallW} ${gy - 300} L ${wallX + wallW + 20} ${gy} L ${wallX - 20} ${gy} Z`} fill="#8793a3" stroke={CREAM} strokeWidth={4} />
    <rect x={wallX + 10} y={gy - 36} width={wallW - 20} height={24} rx={4} fill="#0B1626" />
    <path d={`M ${wallX + wallW + 20} ${gy - 22} H 560 V ${gy} H ${wallX + wallW + 20} Z`} fill={BLUE} opacity={0.75 * flowOn} />
    {Array.from({length: 6}, (_, i) => { const u = ((f * 0.014 + i / 6) % 1); return <circle key={i} cx={wallX + wallW + 20 + u * 190} cy={gy - 14 + Math.sin(f * 0.2 + i) * 3} r={7} fill={CREAM} opacity={flowOn * Math.sin(u * Math.PI)} />; })}
    {m.labels[0] ? <Txt x={160} y={gy + 85} size={30} font={font}>{m.labels[0]}</Txt> : null}
    {m.labels[1] ? <Txt x={470} y={gy + 85} size={30} font={font}>{m.labels[1]}</Txt> : null}
  </g>;
}

// --- stick figure (articulated, poses and props are fixed vocabulary) ---
const POSES = { // angles in degrees from straight down: [upper arm, forearm bend], per side
  stand: {L: [12, 8], R: [-12, -8], legs: [8, -8]},
  wave: {L: [12, 8], R: [-150, -190], legs: [6, -6]},
  point: {L: [12, 8], R: [-85, -85], legs: [8, -8]},
  think: {L: [12, 8], R: [-35, -150], legs: [8, -8]},
  cheer: {L: [150, 160], R: [-150, -160], legs: [14, -14]},
  slump: {L: [4, 2], R: [-4, -2], legs: [4, -4]},
  walk: {L: [12, 8], R: [-12, -8], legs: [8, -8], walk: true},
};
export const FIGURE_POSES = Object.keys(POSES);
export const FIGURE_PROPS = ['none', 'phone', 'gift', 'coin', 'bag'];
export const FIGURE_MOODS = ['neutral', 'happy', 'sad', 'surprised'];
function Figure({m, t, f, font}) {
  const pose = POSES[m.pose] || POSES.stand, mood = m.mood || 'neutral';
  const pop = spring({frame: Math.round(t * 30), fps: 30, config: {damping: 13, stiffness: 120}});
  const sw = pose.walk ? Math.sin(f * 0.22) * 22 : 0, bob = Math.sin(f * 0.1) * 4, lean = m.pose === 'slump' ? 14 : 0;
  const hx = 300 + lean, hy = 170 + (m.pose === 'slump' ? 20 : 0) + bob, sx = 300 + lean * 0.6, sy = hy + 62, hipx = 300, hipy = 340;
  const lim = (x, y, ang, len) => [x + len * Math.sin((ang * Math.PI) / 180), y + len * Math.cos((ang * Math.PI) / 180)];
  const arm = (side) => { const [a1, a2] = pose[side]; const [ex, ey] = lim(sx, sy, a1, 85); const [wx, wy] = lim(ex, ey, a2, 80); return {ex, ey, wx, wy}; };
  const AL = arm('L'), AR = arm('R');
  const leg = (a, s) => { const [kx, ky] = lim(hipx, hipy, a + s, 95); const [fx, fy] = lim(kx, ky, a * 0.5 + s * 0.4, 95); return {kx, ky, fx, fy}; };
  const LL = leg(pose.legs[0], sw), LR = leg(pose.legs[1], -sw);
  const S = {stroke: CREAM, strokeWidth: 12, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none'};
  const mouth = {neutral: `M ${hx - 12} ${hy + 18} L ${hx + 12} ${hy + 18}`, happy: `M ${hx - 15} ${hy + 14} Q ${hx} ${hy + 32} ${hx + 15} ${hy + 14}`, sad: `M ${hx - 15} ${hy + 26} Q ${hx} ${hy + 10} ${hx + 15} ${hy + 26}`, surprised: ''}[mood];
  const hand = AL;
  const prop = m.prop === 'phone' ? <rect x={hand.wx - 14} y={hand.wy - 38} width={28} height={50} rx={6} fill={ORANGE} stroke={CREAM} strokeWidth={4} />
    : m.prop === 'gift' ? <g><rect x={hand.wx - 28} y={hand.wy - 10} width={56} height={44} fill={ORANGE} /><rect x={hand.wx - 4} y={hand.wy - 10} width={8} height={44} fill={CREAM} /><path d={`M ${hand.wx} ${hand.wy - 10} q -22 -26 -4 -22 M ${hand.wx} ${hand.wy - 10} q 22 -26 4 -22`} stroke={CREAM} strokeWidth={5} fill="none" /></g>
    : m.prop === 'coin' ? <g><circle cx={hand.wx} cy={hand.wy - 8} r={24} fill={ORANGE} stroke={CREAM} strokeWidth={4} /><Txt x={hand.wx} y={hand.wy + 2} size={26} fill={CREAM} font={font}>$</Txt></g>
    : m.prop === 'bag' ? <g><rect x={hand.wx - 28} y={hand.wy - 6} width={56} height={52} rx={8} fill={ORANGE} /><path d={`M ${hand.wx - 14} ${hand.wy - 6} q 14 -30 28 0`} stroke={CREAM} strokeWidth={5} fill="none" /></g> : null;
  return <g opacity={cl(pop * 1.5)} transform={`translate(0 ${(1 - pop) * 40})`}>
    <ellipse cx={300} cy={570} rx={150} ry={14} fill="#00000066" />
    <circle cx={hx} cy={hy} r={46} {...S} fill="#0B1626" />
    <circle cx={hx - 16} cy={hy - 8} r={5} fill={CREAM} /><circle cx={hx + 16} cy={hy - 8} r={5} fill={CREAM} />
    {mood === 'surprised' ? <circle cx={hx} cy={hy + 22} r={9} stroke={CREAM} strokeWidth={5} fill="none" /> : <path d={mouth} stroke={CREAM} strokeWidth={5} fill="none" strokeLinecap="round" />}
    <path d={`M ${hx} ${hy + 46} L ${sx} ${sy} L ${hipx} ${hipy}`} {...S} />
    <path d={`M ${sx} ${sy} L ${AL.ex} ${AL.ey} L ${AL.wx} ${AL.wy}`} {...S} />
    <path d={`M ${sx} ${sy} L ${AR.ex} ${AR.ey} L ${AR.wx} ${AR.wy}`} {...S} />
    <path d={`M ${hipx} ${hipy} L ${LL.kx} ${LL.ky} L ${LL.fx} ${LL.fy}`} {...S} />
    <path d={`M ${hipx} ${hipy} L ${LR.kx} ${LR.ky} L ${LR.fx} ${LR.fy}`} {...S} />
    {prop}
    {m.labels[0] ? <Txt x={300} y={605} size={30} fill="#9fb3c8" font={font}>{m.labels[0]}</Txt> : null}
  </g>;
}
const COMP = {ring: Ring, bars: Bars, counter: Counter, gauge: Gauge, dots: Dots, strike: Strike, fill: Fill, line: Line, flow: Flow, columns: Columns, heater: Heater, dam: Dam, figure: Figure};

export const MotionCard = ({motion, f, fps, width, height, accent, font, ink}) => {
  const C = COMP[motion.kind];
  const start = Math.round((motion.beat || 0.35) * fps);
  if (!C || f < start) return null;
  const lf = f - start, t = lf / fps, u = Math.min(width, height);
  const side = Math.min(width * 0.92, height * 0.46);
  return (
    <div style={{position: 'absolute', left: (width - side) / 2, top: height * 0.19, width: side, height: side * 1.05, opacity: cl(lf / 8)}}>
      {motion.note ? <div style={{position: 'absolute', top: -u * 0.05, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{direction: 'rtl', fontFamily: font, fontWeight: 800, fontSize: u * 0.03, color: ink, background: accent, padding: `${u * 0.007}px ${u * 0.03}px`, borderRadius: 999}}>{motion.note}</div></div> : null}
      <svg viewBox="0 0 600 630" width="100%" height="100%" style={{overflow: 'visible'}}><C m={motion} t={t} f={lf} font={font} /></svg>
    </div>
  );
};

// Kinetic typography: the scene's own words, revealed on the spoken word, one emphasis block. Full text stays on screen.
const norm = (s) => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
export const KineticLayer = ({motion, f, fps, width, height, font}) => {
  const light = motion.theme !== 'dark', u = Math.min(width, height);
  const bg = f < 3 ? '#E63027' : light ? '#EDEAE4' : '#111111', ink = f < 3 ? '#111' : light ? '#111111' : '#F4F1EA';
  const words = motion.words || [], n = words.length;
  const size = u * (n <= 3 ? 0.17 : n <= 6 ? 0.13 : n <= 10 ? 0.1 : n <= 16 ? 0.082 : 0.066);
  const emph = (motion.emphasis || []).map(norm);
  const isEmph = (w) => { const x = norm(w.text).replace(/[،؛؟.,!:"()«»]/g, '').trim(); return x && emph.some((e) => e.split(' ').includes(x)); };
  const t = f / fps;
  const seg = motion.total || 1, cur = motion.index || 0;
  return (
    <div style={{position: 'absolute', inset: 0, background: bg, zIndex: 20, overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: u * 0.045, left: u * 0.06, display: 'flex', gap: u * 0.008}}>
        {Array.from({length: Math.min(seg, 8)}, (_, i) => <div key={i} style={{width: u * 0.045, height: u * 0.006, background: i === cur % 8 ? '#E63027' : (light ? '#11111144' : '#F4F1EA44')}} />)}
      </div>
      {motion.title ? <div style={{position: 'absolute', top: u * 0.035, right: u * 0.06, direction: 'rtl', fontFamily: font, fontWeight: 700, fontSize: u * 0.026, color: ink, opacity: 0.6}}>{motion.title}</div> : null}
      <div style={{position: 'absolute', left: u * 0.05, right: u * 0.05, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: size * 0.28, rowGap: size * 0.12, fontFamily: font, fontWeight: 900, fontSize: size, lineHeight: 1.3, color: ink}}>
          {words.map((w, i) => {
            const at = Math.round((w.start - 0.05) * fps);
            const k = spring({frame: f - at, fps, config: {damping: 11, stiffness: 190}});
            const e = isEmph(w), live = t >= w.start && (!words[i + 1] || t < words[i + 1].start);
            return <span key={i} style={{display: 'inline-block', opacity: f >= at ? Math.min(1, k * 2) : 0, transform: `translateY(${(1 - Math.min(1, k)) * size * 0.3}px) scale(${(0.8 + 0.2 * Math.min(1.1, k)) * (live ? 1.06 : 1)})`,
              background: e ? '#E63027' : 'transparent', color: e ? '#fff' : ink, padding: e ? `0 ${size * 0.16}px` : 0, borderRadius: size * 0.08}}>{w.text}</span>;
          })}
        </div>
      </div>
    </div>
  );
};
