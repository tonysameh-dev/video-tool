export const STYLES = {
  reels: {
    label: 'ريلز', maxWords: 3, maxGap: 0.6,
    color: '#FFFFFF', activeColor: '#FFD500', activeBg: null, box: null,
    outline: true, weight: 800, bottomPct: 0.2, sizePct: 0.085, pop: true,
    accent: '#FFD500', accentText: '#14172A',
    transition: 'pop',
  },
  calm: {
    label: 'هادي', maxWords: 6, maxGap: 0.8,
    color: '#FFFFFF', activeColor: '#FFFFFF', activeBg: null, box: 'rgba(0,0,0,0.55)',
    outline: false, weight: 600, bottomPct: 0.1, sizePct: 0.05, pop: false,
    accent: '#FFFFFF', accentText: '#111111',
    transition: 'fade',
  },
  edu: {
    label: 'تعليمي', maxWords: 4, maxGap: 0.7,
    color: '#FFFFFF', activeColor: '#FFFFFF', activeBg: '#2563EB', box: null,
    outline: true, weight: 800, bottomPct: 0.18, sizePct: 0.07, pop: true,
    accent: '#2563EB', accentText: '#FFFFFF',
    transition: 'slide',
  },
  bold: {
    label: 'بولد', maxWords: 2, maxGap: 0.5,
    color: '#FFFFFF', activeColor: '#FFD500', activeBg: null, box: null,
    outline: true, weight: 800, bottomPct: 0.3, sizePct: 0.11, pop: true,
    accent: '#FFD500', accentText: '#14172A',
    transition: 'bounce',
  },
};

export const THEMES = {
  neon:   {label: 'نيون',   palette: ['#00F5D4', '#F15BB5', '#FEE440', '#9B5DE5'], text: '#0B0B1A', grad: ['#00F5D4', '#9B5DE5']},
  sunset: {label: 'غروب',   palette: ['#FF6B35', '#FFC300', '#FF3D81', '#FFE066'], text: '#1A0B0B', grad: ['#FF6B35', '#FF3D81']},
  mint:   {label: 'نعناع',  palette: ['#2EE59D', '#00C2FF', '#B8F2E6', '#FFE66D'], text: '#06201A', grad: ['#2EE59D', '#00C2FF']},
  royal:  {label: 'ملكي',   palette: ['#C9A227', '#FFFFFF', '#8E44FF', '#F5E6A8'], text: '#14102A', grad: ['#C9A227', '#8E44FF']},
  fire:   {label: 'نار',    palette: ['#FF2E2E', '#FF9F1C', '#FFD60A', '#FFFFFF'], text: '#1A0505', grad: ['#FF2E2E', '#FF9F1C']},
  candy:  {label: 'كاندي',  palette: ['#FF5DA2', '#7C4DFF', '#00E5FF', '#FFD166'], text: '#1A0B20', grad: ['#FF5DA2', '#7C4DFF']},
};

export const applyTheme = (S, themeKey) => {
  const T = THEMES[themeKey];
  if (!T) return {...S, palette: [S.accent], grad: [S.accent, S.accent]};
  return {
    ...S, palette: T.palette, grad: T.grad,
    accent: T.palette[0], accentText: T.text,
    activeColor: S.activeBg || S.activeColor === '#FFFFFF' ? S.activeColor : T.palette[0],
    activeBg: S.activeBg ? T.palette[0] : null,
  };
};
