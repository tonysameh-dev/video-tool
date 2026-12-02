import React from 'react';

const CREAM = '#F4EBDD';
const DARK = '#0F1420';
const RED = '#FF5A5F';
const cl = (x) => Math.min(1, Math.max(0, x));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);
const pt = (cx, cy, r, deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
const line = {fill: 'none', stroke: CREAM, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round'};
const Svg = ({children}) => <svg viewBox="0 0 200 200" width="100%" height="100%" style={{overflow: 'visible'}}>{children}</svg>;
const bounce = (x) => { const e = eo(x); return e + Math.sin(e * Math.PI) * 0.12; };

const Clock = ({f, fps, accent}) => {
  const p = eo((f - 6) / (fps * 2.4));
  const deg = p * 350;
  const [x, y] = pt(100, 100, 78, deg);
  const [hx, hy] = pt(100, 100, 66, deg);
  return (
    <Svg>
      <circle cx="100" cy="100" r="88" fill={DARK} stroke={CREAM} strokeWidth="7" />
      <path d={`M100 100 L100 22 A78 78 0 ${deg > 180 ? 1 : 0} 1 ${x} ${y} Z`} fill={accent} opacity="0.93" />
      {Array.from({length: 12}, (_, i) => {
        const [x1, y1] = pt(100, 100, i % 3 === 0 ? 68 : 73, i * 30);
        const [x2, y2] = pt(100, 100, 81, i * 30);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={CREAM} strokeWidth="4" strokeLinecap="round" />;
      })}
      <line x1="100" y1="100" x2={hx} y2={hy} stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="100" r="6" fill={CREAM} />
    </Svg>
  );
};

const Hourglass = ({f, fps, accent}) => {
  const p = ((f % (fps * 6)) / (fps * 6));
  const glass = 'M65 25 C65 85 100 90 100 100 C100 110 65 115 65 175 H135 C135 115 100 110 100 100 C100 90 135 85 135 25 Z';
  const topY = 40 + 58 * p;
  const botY = 172 - 62 * p;
  return (
    <Svg>
      <defs><clipPath id="hg-clip"><path d={glass} /></clipPath></defs>
      <g clipPath="url(#hg-clip)">
        <rect x="55" y={topY} width="90" height={100 - topY + 5} fill={accent} />
        <rect x="55" y={botY} width="90" height={180 - botY} fill={accent} />
        {p < 0.97 ? <line x1="100" y1="100" x2="100" y2={botY} stroke={accent} strokeWidth="3" /> : null}
      </g>
      <path d={glass} {...line} />
      <line x1="52" y1="25" x2="148" y2="25" {...line} strokeWidth="9" />
      <line x1="52" y1="175" x2="148" y2="175" {...line} strokeWidth="9" />
    </Svg>
  );
};

const Flask = ({f, accent}) => {
  const outline = 'M80 18 V78 L38 158 Q30 176 50 176 H150 Q170 176 162 158 L120 78 V18';
  const inner = 'M84 22 V80 L44 158 Q40 170 52 170 H148 Q160 170 156 158 L116 80 V22 Z';
  const lvl = 128 + Math.sin(f * 0.12) * 2.5;
  const bubble = (off, x, r, sp) => {
    const y = 168 - ((f * sp + off) % 62);
    return <circle key={off} cx={x + Math.sin((f + off) * 0.1) * 4} cy={y} r={r} fill={CREAM} opacity={0.85} />;
  };
  return (
    <Svg>
      <defs><clipPath id="fl-clip"><path d={inner} /></clipPath></defs>
      <g clipPath="url(#fl-clip)">
        <path d={`M0 ${lvl} Q50 ${lvl - 7} 100 ${lvl} T200 ${lvl} V200 H0 Z`} fill={accent} opacity="0.85" />
        {bubble(0, 80, 8, 0.9)}{bubble(21, 118, 5, 1.2)}{bubble(40, 100, 6.5, 0.7)}
      </g>
      <path d={outline} {...line} strokeWidth="6" />
      <line x1="70" y1="18" x2="130" y2="18" {...line} strokeWidth="6" />
    </Svg>
  );
};

const Chart = ({f, fps, accent}) => {
  const hs = [40, 68, 98, 130];
  const xs = [46, 80, 114, 148];
  const trend = eo((f - 42) / 26);
  const pts = xs.map((x, i) => [x + 11, 170 - hs[i] - 14]);
  const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  return (
    <Svg>
      <path d="M26 24 V170 H184" {...line} strokeWidth="5" />
      {xs.map((x, i) => {
        const h = hs[i] * eo((f - 6 - i * 7) / 18);
        return <rect key={i} x={x} y={170 - h} width="22" height={h} rx="4" fill={accent} opacity={0.88} />;
      })}
      <path d={d} {...line} strokeWidth="5" strokeDasharray="260" strokeDashoffset={260 * (1 - trend)} />
      {trend > 0.9 ? <path d={`M${pts[3][0] - 14} ${pts[3][1] + 2} L${pts[3][0]} ${pts[3][1]} L${pts[3][0] - 2} ${pts[3][1] + 15}`} {...line} /> : null}
    </Svg>
  );
};

const Bulb = ({f, fps, accent}) => {
  const glow = 0.3 + 0.2 * Math.sin(f * 0.14);
  const pop = bounce((f - 3) / 14);
  const rays = [-135, -90, -45, 0, 45, 90, 135].map((a, i) => {
    const [x1, y1] = pt(100, 82, 62, a);
    const [x2, y2] = pt(100, 82, 80, a);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="6" strokeLinecap="round" opacity={0.45 + 0.55 * Math.abs(Math.sin(f * 0.1 + i))} />;
  });
  return (
    <Svg>
      {rays}
      <g transform={`translate(100 100) scale(${0.6 + 0.4 * pop}) translate(-100 -100)`}>
        <path d="M72 120 Q58 100 58 80 A42 42 0 1 1 142 80 Q142 100 128 120 V136 H72 Z" fill={accent} fillOpacity={glow} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
        <path d="M88 112 L94 92 L100 102 L106 92 L112 112" {...line} stroke={accent} />
        <path d="M78 150 H122 M86 164 H114" {...line} />
      </g>
    </Svg>
  );
};

const Heart = ({f, accent}) => {
  const beat = Math.max(0, Math.sin(f * 0.22));
  const s = 1 + 0.08 * beat * beat;
  const prog = (f % 90) / 90;
  return (
    <Svg>
      <g transform={`translate(100 92) scale(${s}) translate(-100 -92)`}>
        <path d="M100 146 C26 100 38 36 100 70 C162 36 174 100 100 146 Z" fill={accent} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      </g>
      <path d="M12 176 H58 L68 160 L80 192 L92 154 L102 178 L110 176 H188" {...line} strokeWidth="4" strokeDasharray="300" strokeDashoffset={300 * (1 - prog)} />
    </Svg>
  );
};

const Coins = ({f, accent}) => {
  const coin = (i, cy) => {
    const y = cy - 90 * (1 - bounce((f - 4 - i * 9) / 16));
    const op = cl((f - 4 - i * 9) / 5);
    return (
      <g key={i} opacity={op} transform={`translate(0 ${y - cy})`}>
        <path d={`M48 ${cy} V${cy + 16} A52 15 0 0 0 152 ${cy + 16} V${cy}`} fill={accent} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
        <ellipse cx="100" cy={cy} rx="52" ry="15" fill={accent} stroke={CREAM} strokeWidth="5" />
        <ellipse cx="100" cy={cy} rx="36" ry="9" fill="none" stroke={CREAM} strokeWidth="2.5" opacity="0.7" />
      </g>
    );
  };
  return <Svg>{coin(0, 150)}{coin(1, 124)}{coin(2, 98)}<text x="100" y={106 - 0} textAnchor="middle" fontSize="26" fontWeight="800" fill={DARK} opacity={cl((f - 30) / 8)} fontFamily="sans-serif">$</text></Svg>;
};

const Check = ({f, accent}) => {
  const c = eo(f / 18);
  const k = eo((f - 14) / 14);
  return (
    <Svg>
      <circle cx="100" cy="100" r="78" fill={accent} fillOpacity={0.14 * c} stroke={accent} strokeWidth="8" strokeDasharray="490" strokeDashoffset={490 * (1 - c)} transform="rotate(-90 100 100)" />
      <path d="M62 104 L90 132 L140 76" {...line} strokeWidth="12" strokeDasharray="150" strokeDashoffset={150 * (1 - k)} />
    </Svg>
  );
};
const Cross = ({f}) => {
  const c = eo(f / 18);
  const k1 = eo((f - 12) / 9);
  const k2 = eo((f - 19) / 9);
  return (
    <Svg>
      <circle cx="100" cy="100" r="78" fill={RED} fillOpacity={0.14 * c} stroke={RED} strokeWidth="8" strokeDasharray="490" strokeDashoffset={490 * (1 - c)} transform="rotate(-90 100 100)" />
      <path d="M68 68 L132 132" {...line} strokeWidth="12" strokeDasharray="95" strokeDashoffset={95 * (1 - k1)} />
      <path d="M132 68 L68 132" {...line} strokeWidth="12" strokeDasharray="95" strokeDashoffset={95 * (1 - k2)} />
    </Svg>
  );
};

const Magnifier = ({f, accent}) => {
  const t = f / 30;
  const dx = Math.sin(t * 1.4) * 14;
  const dy = Math.cos(t * 1.9) * 9;
  return (
    <Svg>
      <g transform={`translate(${dx} ${dy})`}>
        <circle cx="88" cy="88" r="52" fill={accent} fillOpacity="0.13" stroke={CREAM} strokeWidth="8" />
        <line x1="126" y1="126" x2="172" y2="172" stroke={CREAM} strokeWidth="14" strokeLinecap="round" />
        <text x="88" y="108" textAnchor="middle" fontSize="62" fontWeight="800" fill={accent} fontFamily="sans-serif">?</text>
      </g>
    </Svg>
  );
};

const Battery = ({f, fps, accent}) => {
  const lv = 0.12 + 0.78 * eo((f - 6) / (fps * 2));
  return (
    <Svg>
      <rect x="28" y="62" width="134" height="86" rx="14" fill="none" stroke={CREAM} strokeWidth="6" />
      <rect x="164" y="88" width="14" height="34" rx="5" fill={CREAM} />
      <rect x="37" y="71" width={116 * lv} height="68" rx="7" fill={accent} />
      <path d="M100 74 L76 108 H94 L86 136 L116 98 H98 Z" fill={DARK} stroke={CREAM} strokeWidth="3" strokeLinejoin="round" opacity={cl((f - 20) / 10)} />
    </Svg>
  );
};

const Drop = ({f, fps, accent}) => {
  const shape = 'M100 22 C100 22 52 86 52 122 A48 48 0 0 0 148 122 C148 86 100 22 100 22 Z';
  const lvl = 170 - 105 * eo((f - 4) / (fps * 1.6));
  const rip = (off) => { const q = ((f + off) % 60) / 60; return <ellipse key={off} cx="100" cy="184" rx={20 + 50 * q} ry={4 + 9 * q} fill="none" stroke={CREAM} strokeWidth="3" opacity={1 - q} />; };
  return (
    <Svg>
      <defs><clipPath id="dr-clip"><path d={shape} /></clipPath></defs>
      <g clipPath="url(#dr-clip)"><path d={`M30 ${lvl} Q65 ${lvl - 6} 100 ${lvl} T170 ${lvl} V200 H30 Z`} fill={accent} opacity="0.9" /></g>
      <path d={shape} {...line} strokeWidth="6" />
      {rip(0)}{rip(30)}
    </Svg>
  );
};

const Moon = ({f, accent}) => {
  const star = (x, y, s, o) => {
    const k = 0.6 + 0.4 * Math.sin(f * 0.12 + o);
    return <path key={o} d={`M${x} ${y - s * k} L${x + s * 0.28} ${y} L${x} ${y + s * k} L${x - s * 0.28} ${y} Z M${x - s * k} ${y} L${x} ${y + s * 0.28} L${x + s * k} ${y} L${x} ${y - s * 0.28} Z`} fill={CREAM} opacity={0.5 + 0.5 * k} />;
  };
  const z = (o, x, sz) => { const q = ((f + o) % 90) / 90; return <text key={o} x={x + q * 14} y={70 - q * 40} fontSize={sz} fontWeight="800" fill={accent} opacity={Math.sin(q * Math.PI)} fontFamily="sans-serif">z</text>; };
  return (
    <Svg>
      <defs><mask id="mo-mask"><rect width="200" height="200" fill="#fff" /><circle cx="116" cy="88" r="50" fill="#000" /></mask></defs>
      <circle cx="90" cy="104" r="58" fill={CREAM} mask="url(#mo-mask)" />
      {star(150, 150, 14, 0)}{star(40, 40, 11, 2)}{star(168, 60, 9, 4)}
      {z(0, 138, 22)}{z(30, 150, 30)}{z(60, 160, 38)}
    </Svg>
  );
};

const Flame = ({f, accent}) => {
  const fl = 1 + 0.05 * Math.sin(f * 0.45) + 0.02 * Math.sin(f * 0.9);
  const sk = Math.sin(f * 0.3) * 2;
  return (
    <Svg>
      <g transform={`translate(100 184) scale(${1 - (fl - 1) * 0.5} ${fl}) skewX(${sk}) translate(-100 -184)`}>
        <path d="M100 20 C108 60 158 80 150 130 C145 165 122 184 100 184 C76 184 52 165 52 130 C52 100 76 92 80 62 C92 76 96 54 100 20 Z" fill={accent} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
        <path d="M100 102 C106 122 126 132 122 152 C119 168 108 174 100 174 C88 174 78 166 78 152 C78 132 96 126 100 102 Z" fill="#FFE2A8" opacity="0.92" />
      </g>
    </Svg>
  );
};

const Target = ({f, accent}) => {
  const a = bounce((f - 6) / 14);
  const hit = cl((f - 18) / 10);
  return (
    <Svg>
      <circle cx="96" cy="108" r="76" {...line} />
      <circle cx="96" cy="108" r="52" {...line} />
      <circle cx="96" cy="108" r="28" fill={accent} stroke={CREAM} strokeWidth="5" />
      <g transform={`translate(${(1 - a) * 70} ${(1 - a) * -70})`}>
        <line x1="100" y1="104" x2="160" y2="44" stroke={CREAM} strokeWidth="6" strokeLinecap="round" />
        <path d="M148 40 L166 38 L164 56 M140 48 L158 46 M152 56 L154 38" {...line} strokeWidth="4" />
      </g>
      <circle cx="96" cy="108" r={20 + 26 * hit} fill="none" stroke={accent} strokeWidth="4" opacity={1 - hit} />
    </Svg>
  );
};

const Trend = ({f, accent, down}) => {
  const p = eo((f - 4) / 30);
  const col = down ? RED : accent;
  const pts = down ? [[22, 52], [70, 96], [104, 78], [172, 144]] : [[22, 148], [70, 108], [104, 124], [172, 56]];
  const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  const [ex, ey] = pts[3];
  const head = down ? `M${ex - 30} ${ey + 2} L${ex} ${ey} L${ex - 4} ${ey - 30}` : `M${ex - 30} ${ey - 2} L${ex} ${ey} L${ex - 4} ${ey + 30}`;
  return (
    <Svg>
      <path d="M20 176 H184" {...line} strokeWidth="4" opacity="0.55" />
      <path d={d} fill="none" stroke={col} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="330" strokeDashoffset={330 * (1 - p)} />
      {p > 0.92 ? <path d={head} fill="none" stroke={col} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
};

const Cup = ({f, accent}) => {
  const steam = (off, x) => {
    const q = ((f + off) % 70) / 70;
    return <path key={off} d={`M${x} 74 Q${x - 7} 60 ${x} 48 Q${x + 7} 36 ${x} 24`} fill="none" stroke={CREAM} strokeWidth="5" strokeLinecap="round" opacity={Math.sin(q * Math.PI) * 0.85} transform={`translate(0 ${-q * 14})`} />;
  };
  return (
    <Svg>
      {steam(0, 70)}{steam(23, 100)}{steam(46, 130)}
      <path d="M44 88 H156 V124 Q156 164 100 164 Q44 164 44 124 Z" fill={DARK} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="100" cy="88" rx="56" ry="10" fill={accent} stroke={CREAM} strokeWidth="5" />
      <path d="M156 100 H168 Q186 100 186 120 Q186 140 164 140 H152" fill="none" stroke={CREAM} strokeWidth="6" strokeLinecap="round" />
      <path d="M30 176 H170" {...line} strokeWidth="6" />
    </Svg>
  );
};

const Brain = ({f, accent}) => {
  const pulse = (k) => 0.35 + 0.65 * Math.max(0, Math.sin(f * 0.16 - k * 0.9));
  const fold = 'M78 72 C92 76 94 90 82 96 M110 50 C106 66 114 74 126 72 M96 112 C104 100 120 102 124 114 M66 112 C76 106 88 110 88 120 M132 92 C140 88 148 94 146 104';
  return (
    <Svg>
      <path d="M60 112 C38 102 36 70 62 62 C64 40 94 32 108 48 C124 34 154 44 152 70 C172 78 170 106 152 114 C156 134 136 144 120 136 C114 152 84 154 78 138 C66 142 52 130 60 112 Z" fill={accent} fillOpacity={0.12 + 0.12 * pulse(0)} stroke={CREAM} strokeWidth="5.5" strokeLinejoin="round" />
      <path d={fold} fill="none" stroke={CREAM} strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
      <path d="M100 142 V168" {...line} strokeWidth="9" />
      {[[70, 84], [104, 62], [134, 100], [100, 118], [74, 118]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={4 + 3 * pulse(k)} fill={accent} opacity={pulse(k)} />)}
    </Svg>
  );
};

const Phone = ({f, accent}) => {
  const pulse = 0.5 + 0.5 * Math.sin(f * 0.18);
  const badge = bounce((f - 12) / 12);
  return (
    <Svg>
      <rect x="58" y="16" width="84" height="168" rx="16" fill={DARK} stroke={CREAM} strokeWidth="6" />
      <rect x="68" y="34" width="64" height="124" rx="6" fill={accent} fillOpacity={0.14 + 0.14 * pulse} />
      <path d="M88 24 H112" {...line} strokeWidth="4" />
      <path d="M76 52 H124 M76 68 H112 M76 84 H120" {...line} strokeWidth="4" opacity="0.7" />
      <circle cx="100" cy="124" r="16" fill="none" stroke={accent} strokeWidth="5" opacity={0.4 + 0.6 * pulse} />
      <circle cx="100" cy="124" r={6 + 14 * ((f % 40) / 40)} fill="none" stroke={accent} strokeWidth="3" opacity={1 - (f % 40) / 40} />
      <g transform={`translate(142 36) scale(${badge})`}><circle r="17" fill={RED} /><text y="7" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="sans-serif">3</text></g>
    </Svg>
  );
};

const Sun = ({f, accent}) => (
  <Svg>
    <g transform={`rotate(${f * 0.6} 100 100)`}>
      {Array.from({length: 12}, (_, i) => {
        const len = 16 + 7 * Math.sin(f * 0.12 + i);
        const [x1, y1] = pt(100, 100, 52, i * 30);
        const [x2, y2] = pt(100, 100, 52 + len, i * 30);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="8" strokeLinecap="round" />;
      })}
    </g>
    <circle cx="100" cy="100" r="36" fill={accent} stroke={CREAM} strokeWidth="6" />
  </Svg>
);

const Dumbbell = ({f, accent}) => {
  const lift = Math.sin(f * 0.1);
  return (
    <Svg>
      <g transform={`translate(0 ${-lift * 22}) rotate(${lift * -4} 100 100)`}>
        <line x1="40" y1="100" x2="160" y2="100" stroke={CREAM} strokeWidth="9" strokeLinecap="round" />
        <rect x="22" y="62" width="16" height="76" rx="6" fill={accent} stroke={CREAM} strokeWidth="4" />
        <rect x="40" y="74" width="12" height="52" rx="5" fill={accent} stroke={CREAM} strokeWidth="4" />
        <rect x="162" y="62" width="16" height="76" rx="6" fill={accent} stroke={CREAM} strokeWidth="4" />
        <rect x="148" y="74" width="12" height="52" rx="5" fill={accent} stroke={CREAM} strokeWidth="4" />
      </g>
      <ellipse cx="100" cy="176" rx={52 - lift * 8} ry="6" fill="#000" opacity="0.3" />
    </Svg>
  );
};

const Scale = ({f, accent}) => {
  const t = eo((f - 4) / 40);
  const ang = -62 + t * 100 + Math.sin(f * 0.35) * 6 * (1 - t);
  const [nx, ny] = pt(100, 98, 36, ang);
  return (
    <Svg>
      <rect x="36" y="30" width="128" height="140" rx="24" fill={DARK} stroke={CREAM} strokeWidth="6" />
      <path d="M62 98 A38 38 0 0 1 138 98" fill="none" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
      <path d="M118 62 A38 38 0 0 1 138 98" fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" />
      {[-60, -30, 0, 30, 60].map((a) => { const [x1, y1] = pt(100, 98, 30, a); const [x2, y2] = pt(100, 98, 37, a); return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={CREAM} strokeWidth="3" />; })}
      <line x1="100" y1="98" x2={nx} y2={ny} stroke={accent} strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="98" r="6" fill={CREAM} />
      <rect x="62" y="128" width="30" height="24" rx="8" fill="none" stroke={CREAM} strokeWidth="4" />
      <rect x="108" y="128" width="30" height="24" rx="8" fill="none" stroke={CREAM} strokeWidth="4" />
    </Svg>
  );
};

const Thermo = ({f, fps, accent}) => {
  const lvl = 112 - 62 * eo((f - 6) / (fps * 1.8));
  return (
    <Svg>
      <path d="M86 40 a14 14 0 0 1 28 0 V112 a32 32 0 1 1 -28 0 Z" fill={DARK} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="100" cy="146" r="21" fill={RED} />
      <rect x="95" y={lvl} width="10" height={146 - lvl} rx="5" fill={RED} />
      {[56, 74, 92].map((y) => <line key={y} x1="122" y1={y} x2="140" y2={y} stroke={CREAM} strokeWidth="4" strokeLinecap="round" />)}
      <circle cx="100" cy="146" r="21" fill="none" stroke={accent} strokeWidth="3" opacity={0.3 + 0.3 * Math.sin(f * 0.2)} transform="scale(1)" />
    </Svg>
  );
};

const Eye = ({f, accent}) => {
  const k = f % 100;
  const blink = k > 88 ? 1 - 0.94 * Math.sin(((k - 88) / 12) * Math.PI) : 1;
  const look = Math.sin(f * 0.05) * 12;
  return (
    <Svg>
      <g transform={`translate(0 100) scale(1 ${blink}) translate(0 -100)`}>
        <defs><clipPath id="ey-clip"><path d="M16 100 Q100 24 184 100 Q100 176 16 100 Z" /></clipPath></defs>
        <path d="M16 100 Q100 24 184 100 Q100 176 16 100 Z" fill="#E9E3D6" />
        <g clipPath="url(#ey-clip)">
          <circle cx={100 + look} cy="100" r="36" fill={accent} stroke={DARK} strokeWidth="4" />
          <circle cx={100 + look} cy="100" r="15" fill={DARK} />
          <circle cx={92 + look} cy="90" r="6" fill="#fff" opacity="0.9" />
        </g>
        <path d="M16 100 Q100 24 184 100 Q100 176 16 100 Z" fill="none" stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      </g>
    </Svg>
  );
};

const Pill = ({f, accent}) => {
  const bob = Math.sin(f * 0.09) * 7;
  const r = -35 + Math.sin(f * 0.06) * 6;
  return (
    <Svg>
      <g transform={`translate(0 ${bob}) rotate(${r} 100 100)`}>
        <path d="M66 74 H100 V126 H66 A26 26 0 0 1 66 74 Z" fill={accent} />
        <path d="M100 74 H134 A26 26 0 0 1 134 126 H100 Z" fill="#F4EBDD" fillOpacity="0.14" />
        <rect x="40" y="74" width="120" height="52" rx="26" fill="none" stroke={CREAM} strokeWidth="6" />
        <line x1="100" y1="74" x2="100" y2="126" stroke={CREAM} strokeWidth="5" />
        <path d="M54 88 Q58 82 66 82" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      </g>
      {[[40, 52, 0], [160, 140, 3], [150, 46, 6]].map(([x, y, o], k) => <circle key={k} cx={x} cy={y} r={3 + 2 * Math.sin(f * 0.15 + o)} fill={CREAM} opacity="0.7" />)}
    </Svg>
  );
};

const Shield = ({f, accent}) => {
  const c = eo((f - 8) / 14);
  const ring = (f % 70) / 70;
  return (
    <Svg>
      <path d="M100 20 L160 42 V100 C160 140 130 164 100 180 C70 164 40 140 40 100 V42 Z" fill="none" stroke={accent} strokeWidth="4" opacity={1 - ring} transform={`translate(100 100) scale(${1 + 0.18 * ring}) translate(-100 -100)`} />
      <path d="M100 20 L160 42 V100 C160 140 130 164 100 180 C70 164 40 140 40 100 V42 Z" fill={accent} fillOpacity="0.2" stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      <path d="M72 100 L94 122 L130 78" {...line} strokeWidth="11" strokeDasharray="120" strokeDashoffset={120 * (1 - c)} />
    </Svg>
  );
};

const Glass = ({f, fps, accent}) => {
  const body = 'M54 36 H146 L134 172 H66 Z';
  const inner = 'M58 40 H142 L131 168 H69 Z';
  const lvl = 160 - 100 * eo((f - 4) / (fps * 1.8));
  return (
    <Svg>
      <defs><clipPath id="gl-clip"><path d={inner} /></clipPath></defs>
      <g clipPath="url(#gl-clip)">
        <path d={`M30 ${lvl} Q65 ${lvl - 7} 100 ${lvl} T170 ${lvl} V200 H30 Z`} fill={accent} opacity="0.85" transform={`translate(${Math.sin(f * 0.1) * 6} 0)`} />
        {[0, 1, 2].map((i) => { const y = 164 - ((f * 0.8 + i * 22) % 100); return y > lvl ? <circle key={i} cx={84 + i * 16} cy={y} r={3 + i} fill={CREAM} opacity="0.7" /> : null; })}
      </g>
      <path d={body} {...line} strokeWidth="6" />
    </Svg>
  );
};

const Sugar = ({f, accent}) => {
  const cube = (i, x, y, rot) => {
    const a = bounce((f - 4 - i * 9) / 14);
    return (
      <g key={i} opacity={cl((f - 4 - i * 9) / 5)} transform={`translate(0 ${-80 * (1 - a)}) rotate(${rot} ${x + 26} ${y + 26})`}>
        <rect x={x} y={y} width="52" height="52" rx="9" fill="#F4EBDD" fillOpacity="0.16" stroke={CREAM} strokeWidth="5" />
        <path d={`M${x + 10} ${y + 14} H${x + 24}`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      </g>
    );
  };
  const spark = (x, y, o) => { const k = Math.max(0, Math.sin(f * 0.14 + o)); return <path key={o} d={`M${x} ${y - 9 * k} V${y + 9 * k} M${x - 9 * k} ${y} H${x + 9 * k}`} stroke={accent} strokeWidth="4" strokeLinecap="round" />; };
  return <Svg>{cube(0, 40, 118, -4)}{cube(1, 108, 118, 5)}{cube(2, 74, 62, -2)}{spark(32, 60, 0)}{spark(170, 90, 2)}{spark(150, 40, 4)}</Svg>;
};

const Calendar = ({f, accent}) => {
  const n = Math.floor(Math.max(0, f - 8) / 2);
  return (
    <Svg>
      <rect x="28" y="34" width="144" height="146" rx="16" fill={DARK} stroke={CREAM} strokeWidth="6" />
      <path d="M28 70 V50 Q28 34 44 34 H156 Q172 34 172 50 V70 Z" fill={accent} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      <path d="M68 22 V46 M132 22 V46" {...line} strokeWidth="8" />
      {Array.from({length: 28}, (_, k) => {
        const cx = 48 + (k % 7) * 17;
        const cy = 90 + Math.floor(k / 7) * 22;
        const on = k < n;
        return <rect key={k} x={cx - 6} y={cy - 6} width="12" height="12" rx="3" fill={on ? accent : CREAM} fillOpacity={on ? 1 : 0.25} />;
      })}
    </Svg>
  );
};

const Apple = ({f, accent}) => {
  const bob = Math.sin(f * 0.08) * 4;
  return (
    <Svg>
      <g transform={`translate(0 ${bob})`}>
        <path d="M100 62 C80 44 42 54 42 102 C42 142 68 176 100 166 C132 176 158 142 158 102 C158 54 120 44 100 62 Z" fill={accent} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
        <path d="M100 60 C100 46 104 34 112 26" {...line} strokeWidth="6" />
        <g transform={`rotate(${Math.sin(f * 0.1) * 6} 104 40)`}><path d="M104 40 C116 24 136 28 140 38 C128 50 112 50 104 40 Z" fill="#8FD18F" stroke={CREAM} strokeWidth="4" strokeLinejoin="round" /></g>
        <path d="M62 96 C62 84 70 76 80 74" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
      </g>
    </Svg>
  );
};

const starPts = (cx, cy, R, r) => Array.from({length: 10}, (_, i) => {
  const a = (i * 36 * Math.PI) / 180;
  const rr = i % 2 === 0 ? R : r;
  return `${cx + rr * Math.sin(a)},${cy - rr * Math.cos(a)}`;
}).join(' ');
const spark4 = (x, y, k, color, key) => (
  <path key={key} d={`M${x} ${y - 10 * k} V${y + 10 * k} M${x - 10 * k} ${y} H${x + 10 * k}`} stroke={color} strokeWidth="4" strokeLinecap="round" />
);

const Rocket = ({f, accent}) => {
  const rise = bounce((f - 2) / 24);
  const y = (1 - rise) * 100 + Math.sin(f * 0.12) * 4;
  const fl = 16 + Math.sin(f * 0.9) * 7;
  return (
    <Svg>
      {[0, 1, 2, 3, 4].map((i) => {
        const yy = (f * 4 + i * 37) % 150;
        return <line key={i} x1={38 + i * 31} y1={10 + yy} x2={38 + i * 31} y2={30 + yy} stroke={CREAM} strokeWidth="3" strokeLinecap="round" opacity={0.3 * (1 - yy / 150)} />;
      })}
      <g transform={`translate(0 ${y})`}>
        <path d={`M86 138 Q100 ${138 + fl * 2.4} 114 138 Z`} fill="#FFB547" />
        <path d={`M93 138 Q100 ${138 + fl * 1.4} 107 138 Z`} fill="#fff" opacity="0.9" />
        <path d="M78 108 L50 146 L78 136 Z" fill={accent} stroke={CREAM} strokeWidth="4" strokeLinejoin="round" />
        <path d="M122 108 L150 146 L122 136 Z" fill={accent} stroke={CREAM} strokeWidth="4" strokeLinejoin="round" />
        <path d="M100 16 C130 48 132 98 122 138 H78 C68 98 70 48 100 16 Z" fill={DARK} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
        <circle cx="100" cy="72" r="14" fill={accent} stroke={CREAM} strokeWidth="5" />
      </g>
    </Svg>
  );
};

const Globe = ({f, accent}) => {
  const rot = (f * 0.012) % 1;
  const oa = f * 0.05;
  const ox = 100 + 98 * Math.cos(oa);
  const oy = 100 + 26 * Math.sin(oa);
  return (
    <Svg>
      <circle cx="100" cy="100" r="76" fill={accent} fillOpacity="0.18" stroke={CREAM} strokeWidth="6" />
      {[0, 1, 2, 3].map((i) => {
        const a = (rot + i / 4) % 1;
        return <ellipse key={i} cx="100" cy="100" rx={Math.abs(Math.cos(a * Math.PI)) * 76} ry="76" fill="none" stroke={CREAM} strokeWidth="3" opacity="0.55" />;
      })}
      {[-42, 0, 42].map((dy) => {
        const w = Math.sqrt(76 * 76 - dy * dy);
        return <path key={dy} d={`M${100 - w} ${100 + dy} Q100 ${100 + dy + 12} ${100 + w} ${100 + dy}`} fill="none" stroke={CREAM} strokeWidth="3" opacity="0.5" />;
      })}
      <ellipse cx="100" cy="100" rx="98" ry="26" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.5" />
      <circle cx={ox} cy={oy} r="7" fill={accent} stroke={CREAM} strokeWidth="3" />
    </Svg>
  );
};

const Book = ({f, accent}) => {
  const k = (f % 60) / 60;
  const p = Math.min(1, k / 0.6);
  const w = Math.cos(p * Math.PI) * 72;
  return (
    <Svg>
      <path d="M100 56 Q64 40 26 52 V152 Q64 140 100 156 Z" fill={DARK} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      <path d="M100 56 Q136 40 174 52 V152 Q136 140 100 156 Z" fill={DARK} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M42 ${76 + i * 17} Q66 ${70 + i * 17} 88 ${78 + i * 17}`} {...line} strokeWidth="3.5" opacity="0.4" />)}
      {[0, 1, 2].map((i) => <path key={i} d={`M118 ${78 + i * 17} Q140 ${70 + i * 17} 160 ${76 + i * 17}`} {...line} strokeWidth="3.5" opacity="0.4" />)}
      <path d={`M100 56 Q${100 + w * 0.6} 42 ${100 + w} 52 V152 Q${100 + w * 0.6} 140 100 156 Z`} fill={accent} fillOpacity="0.9" stroke={CREAM} strokeWidth="4" strokeLinejoin="round" />
      {spark4(158, 34, Math.max(0, Math.sin(f * 0.15)), accent, 's')}
    </Svg>
  );
};

const Lock = ({f, accent}) => {
  const k = eo((f - 12) / 14);
  const ring = k > 0.99 ? ((f - 26) % 60) / 60 : 1;
  return (
    <Svg>
      {k > 0.99 ? <circle cx="100" cy="124" r={50 + 40 * ring} fill="none" stroke={accent} strokeWidth="4" opacity={0.6 * (1 - ring)} /> : null}
      <path d="M66 94 V66 A34 34 0 0 1 134 66 V94" {...line} strokeWidth="11" transform={`translate(0 ${-(1 - k) * 22}) rotate(${(1 - k) * -14} 134 94)`} />
      <rect x="50" y="92" width="100" height="78" rx="15" fill={accent} stroke={CREAM} strokeWidth="6" />
      <circle cx="100" cy="124" r="10" fill={DARK} />
      <rect x="96" y="128" width="8" height="20" rx="4" fill={DARK} />
    </Svg>
  );
};

const Trophy = ({f, accent}) => {
  const cup = 'M64 38 H136 V84 C136 112 118 124 100 124 C82 124 64 112 64 84 Z';
  const sx = -60 + ((f * 3.2) % 260);
  return (
    <Svg>
      <defs><clipPath id="tr-clip"><path d={cup} /></clipPath></defs>
      <path d="M64 52 H42 C42 84 54 94 70 96 M136 52 H158 C158 84 146 94 130 96" {...line} strokeWidth="6" />
      <path d={cup} fill={accent} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
      <g clipPath="url(#tr-clip)"><rect x={sx} y="20" width="22" height="120" fill="#fff" opacity="0.35" transform={`rotate(20 ${sx} 80)`} /></g>
      <rect x="91" y="124" width="18" height="26" fill={DARK} stroke={CREAM} strokeWidth="5" />
      <rect x="64" y="150" width="72" height="18" rx="7" fill={DARK} stroke={CREAM} strokeWidth="5" />
      {spark4(40, 36, Math.max(0, Math.sin(f * 0.16)), accent, 'a')}
      {spark4(164, 62, Math.max(0, Math.sin(f * 0.16 + 2)), accent, 'b')}
      {spark4(150, 24, Math.max(0, Math.sin(f * 0.16 + 4)), CREAM, 'c')}
    </Svg>
  );
};

const gearShape = (cx, cy, r, n, rot, fill, key) => (
  <g key={key} transform={`rotate(${rot} ${cx} ${cy})`}>
    {Array.from({length: n}, (_, i) => <rect key={i} x={cx - r * 0.15} y={cy - r - r * 0.2} width={r * 0.3} height={r * 0.32} rx={r * 0.06} fill={fill} stroke={CREAM} strokeWidth="3" transform={`rotate(${(i * 360) / n} ${cx} ${cy})`} />)}
    <circle cx={cx} cy={cy} r={r} fill={fill} stroke={CREAM} strokeWidth="5" />
    <circle cx={cx} cy={cy} r={r * 0.38} fill={DARK} stroke={CREAM} strokeWidth="4" />
  </g>
);
const Gear = ({f, accent}) => {
  const k = eo(f / 14);
  return (
    <Svg>
      <g opacity={k}>
        {gearShape(80, 88, 42, 10, f * 1.1, accent, 'g1')}
        {gearShape(146, 142, 26, 7, -f * 1.57 + 10, '#F4EBDD22', 'g2')}
      </g>
    </Svg>
  );
};

const Megaphone = ({f, accent}) => {
  const shake = Math.sin(f * 0.6) * 1.2;
  return (
    <Svg>
      <g transform={`rotate(${shake} 80 100)`}>
        <path d="M44 82 H70 L132 48 V152 L70 118 H44 Q34 118 34 108 V92 Q34 82 44 82 Z" fill={accent} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
        <path d="M52 118 L60 158 H78 L72 120" fill={DARK} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      </g>
      {[0, 1, 2].map((i) => {
        const ph = (((f * 0.04 - i * 0.28) % 1) + 1) % 1;
        const x = 146 + i * 17;
        return <path key={i} d={`M${x} ${100 - 14 - i * 9} Q${x + 12} 100 ${x} ${100 + 14 + i * 9}`} {...line} stroke={accent} strokeWidth="6" opacity={Math.sin(ph * Math.PI)} />;
      })}
    </Svg>
  );
};

const Person = ({cx, cy, s, color, a}) => (
  <g opacity={a} transform={`translate(${cx} ${cy + (1 - a) * 30}) scale(${s}) translate(${-cx} ${-cy})`}>
    <circle cx={cx} cy={cy - 30} r="20" fill={color} stroke={CREAM} strokeWidth="5" />
    <path d={`M${cx - 36} ${cy + 50} C${cx - 36} ${cy + 8} ${cx + 36} ${cy + 8} ${cx + 36} ${cy + 50} Z`} fill={color} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
  </g>
);
const Users = ({f, accent}) => (
  <Svg>
    <Person cx={52} cy={110} s={0.72} color="#2A3350" a={cl((f - 12) / 8)} />
    <Person cx={148} cy={110} s={0.72} color="#2A3350" a={cl((f - 18) / 8)} />
    <Person cx={100} cy={100} s={1} color={accent} a={cl((f - 4) / 8)} />
    {spark4(100, 26, Math.max(0, Math.sin(f * 0.15)), accent, 'u')}
  </Svg>
);

const Pin = ({f, accent}) => {
  const drop = bounce((f - 2) / 18);
  const ph = (f % 50) / 50;
  return (
    <Svg>
      <ellipse cx="100" cy="172" rx={14 + 50 * ph} ry={4 + 12 * ph} fill="none" stroke={accent} strokeWidth="4" opacity={1 - ph} />
      <ellipse cx="100" cy="172" rx="14" ry="4.5" fill="#000" opacity="0.4" />
      <g transform={`translate(0 ${-(1 - drop) * 90})`}>
        <path d="M100 170 C62 124 56 100 56 84 A44 44 0 0 1 144 84 C144 100 138 124 100 170 Z" fill={accent} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
        <circle cx="100" cy="82" r="17" fill={DARK} stroke={CREAM} strokeWidth="5" />
      </g>
    </Svg>
  );
};

const Warning = ({f}) => {
  const k = bounce((f - 2) / 14);
  const sh = f > 14 && f < 40 ? Math.sin(f * 1.3) * 4 : 0;
  return (
    <Svg>
      <g transform={`translate(100 100) scale(${0.5 + 0.5 * k}) rotate(${sh}) translate(-100 -100)`}>
        <path d="M100 28 L178 162 H22 Z" fill="#FFC043" fillOpacity="0.95" stroke={CREAM} strokeWidth="7" strokeLinejoin="round" />
        <path d="M100 76 V116" {...line} stroke={DARK} strokeWidth="13" />
        <circle cx="100" cy="137" r="8" fill={DARK} />
      </g>
    </Svg>
  );
};

const Laptop = ({f, accent}) => {
  const widths = [70, 48, 84, 56];
  return (
    <Svg>
      <rect x="36" y="40" width="128" height="88" rx="9" fill={DARK} stroke={CREAM} strokeWidth="6" />
      <path d="M18 138 H182 L170 156 H30 Z" fill="#2A3350" stroke={CREAM} strokeWidth="5" strokeLinejoin="round" />
      {widths.map((w, i) => <rect key={i} x={52 + (i === 1 || i === 3 ? 14 : 0)} y={56 + i * 16} width={w * eo((f - 6 - i * 10) / 14)} height="8" rx="4" fill={i % 2 ? CREAM : accent} opacity={i % 2 ? 0.6 : 1} />)}
      {Math.floor(f / 10) % 2 === 0 ? <rect x="140" y="104" width="6" height="12" rx="2" fill={accent} /> : null}
    </Svg>
  );
};

const Stars = ({f, accent}) => (
  <Svg>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = bounce((f - 4 - i * 7) / 12);
      return (
        <g key={i} transform={`translate(${30 + i * 35} 100) scale(${a}) translate(${-(30 + i * 35)} -100)`} opacity={cl((f - 4 - i * 7) / 4)}>
          <polygon points={starPts(30 + i * 35, 100, 17, 7.5)} fill={accent} stroke={CREAM} strokeWidth="3.5" strokeLinejoin="round" />
        </g>
      );
    })}
    {spark4(100, 56, Math.max(0, Math.sin(f * 0.14)), accent, 's1')}
    {spark4(148, 150, Math.max(0, Math.sin(f * 0.14 + 3)), CREAM, 's2')}
  </Svg>
);

const Wifi = ({f, accent}) => {
  const lvl = Math.floor((f / 12) % 4);
  return (
    <Svg>
      {[34, 62, 90].map((R, i) => (
        <path key={R} d={`M${100 - R * 0.707} ${150 - R * 0.707} A${R} ${R} 0 0 1 ${100 + R * 0.707} ${150 - R * 0.707}`} {...line} strokeWidth="11" stroke={i < lvl || lvl === 0 ? accent : CREAM} opacity={i < lvl || lvl === 0 ? 1 : 0.25} />
      ))}
      <circle cx="100" cy="150" r="10" fill={accent} stroke={CREAM} strokeWidth="4" />
    </Svg>
  );
};

const Mic = ({f, accent}) => (
  <Svg>
    {[0, 1, 2].map((i) => {
      const ph = ((f * 0.025 + i / 3) % 1);
      return <circle key={i} cx="100" cy="76" r={34 + 62 * ph} fill="none" stroke={accent} strokeWidth="3.5" opacity={0.55 * (1 - ph)} />;
    })}
    <rect x="76" y="26" width="48" height="94" rx="24" fill={accent} stroke={CREAM} strokeWidth="6" />
    {[0, 1, 2].map((i) => <path key={i} d={`M88 ${50 + i * 18} H112`} stroke={DARK} strokeWidth="4" strokeLinecap="round" opacity="0.5" />)}
    <path d="M60 94 V102 A40 40 0 0 0 140 102 V94" {...line} strokeWidth="6" />
    <path d="M100 142 V168 M72 168 H128" {...line} strokeWidth="6" />
  </Svg>
);

export const ART = {
  clock: Clock, hourglass: Hourglass, flask: Flask, chart: Chart, bulb: Bulb, heart: Heart,
  coins: Coins, check: Check, cross: Cross, magnifier: Magnifier, battery: Battery, drop: Drop,
  moon: Moon, flame: Flame, target: Target,
  cup: Cup, brain: Brain, phone: Phone, sun: Sun, dumbbell: Dumbbell, scale: Scale, thermo: Thermo,
  eye: Eye, pill: Pill, shield: Shield, glass: Glass, sugar: Sugar, calendar: Calendar, apple: Apple,
  rocket: Rocket, globe: Globe, book: Book, lock: Lock, trophy: Trophy, gear: Gear, megaphone: Megaphone,
  users: Users, pin: Pin, warning: Warning, laptop: Laptop, stars: Stars, wifi: Wifi, mic: Mic,
  up: (props) => <Trend {...props} />,
  down: (props) => <Trend {...props} down />,
};
