export const FPS = 30;

export const SIZES = {
  youtube: {label: 'يوتيوب أفقي 1080p', width: 1920, height: 1080},
  youtube4k: {label: 'يوتيوب 4K', width: 3840, height: 2160},
  shorts: {label: 'شورتس / ريلز 1080×1920', width: 1080, height: 1920},
  square: {label: 'مربع 1080', width: 1080, height: 1080},
};

export const PALETTES = {
  amber:   {label: 'عنبري سينمائي', accent: '#F5B942', ink: '#17120A'},
  ice:     {label: 'أزرق ثلجي',     accent: '#5AC8FF', ink: '#05131F'},
  emerald: {label: 'زمردي',          accent: '#34D399', ink: '#04140E'},
  rose:    {label: 'وردي',           accent: '#FF7A9C', ink: '#1C0710'},
  royal:   {label: 'ملكي',           accent: '#B79CFF', ink: '#0F0820'},
  mono:    {label: 'نظيف (أبيض)',    accent: '#FFFFFF', ink: '#111111'},
};

export const GRADES = {
  none:      {label: 'زي ما هو',       css: 'none'},
  cinematic: {label: 'سينمائي دافئ',   css: 'contrast(1.14) saturate(0.92) brightness(0.97) sepia(0.10) hue-rotate(-6deg)'},
  teal:      {label: 'كحلي/برتقالي',   css: 'contrast(1.16) saturate(1.08) hue-rotate(-10deg) brightness(0.98)'},
  noir:      {label: 'أبيض وأسود',     css: 'grayscale(1) contrast(1.22) brightness(0.95)'},
  vivid:     {label: 'حاد ومشبع',      css: 'contrast(1.1) saturate(1.38) brightness(1.02)'},
  soft:      {label: 'ناعم',           css: 'contrast(0.96) saturate(0.9) brightness(1.04) sepia(0.04)'},
};

export const CAMERAS = {
  slow:   {label: 'انزلاق هادي',    amp: 0.035, speed: 0.006},
  drift:  {label: 'دريفت لليسار',   amp: 0.06,  speed: 0.011},
  punch:  {label: 'بانش-إن',        amp: 0.09,  speed: 0.02},
  float:  {label: 'عائم',           amp: 0.05,  speed: 0.008},
};

export const TRANSITIONS = {
  fade:  {label: 'فيد ناعم',       frames: 24},
  blur:  {label: 'فيد بضباب',      frames: 24},
  zoom:  {label: 'زووم-إن',        frames: 22},
  slide: {label: 'انزلاق',         frames: 22},
  none:  {label: 'قطع مباشر',      frames: 0},
};

export const STYLES = {
  cinema: {
    label: 'سينمائي',
    font: {weight: 600, letterSpacing: 0.5, lineHeight: 1.4},
    size: 0.052,
    maxWords: 7,
    color: '#FFFFFF',
    activeColor: null,
    activeBg: null,
    box: null,
    shadow: '0 2px 18px rgba(0,0,0,0.65)',
    backdrop: 'none',
    place: 'bottom',
    gap: 0.12,
  },
  modern: {
    label: 'مودرن',
    font: {weight: 800, letterSpacing: 0, lineHeight: 1.3},
    size: 0.058,
    maxWords: 5,
    color: '#FFFFFF',
    activeColor: null,
    activeBg: null,
    box: null,
    shadow: '0 4px 26px rgba(0,0,0,0.8)',
    backdrop: 'blur',
    place: 'bottom',
    gap: 0.1,
  },
  documentary: {
    label: 'دوكيومنتري',
    font: {weight: 600, letterSpacing: 0.2, lineHeight: 1.5},
    size: 0.046,
    maxWords: 9,
    color: '#F6F1E7',
    activeColor: '#FFFFFF',
    activeBg: null,
    box: null,
    shadow: '0 2px 10px rgba(0,0,0,0.9)',
    backdrop: 'none',
    place: 'bottom',
    gap: 0.14,
  },
  explainer: {
    label: 'شرح (بولد + كلمة مميزة)',
    font: {weight: 800, letterSpacing: 0, lineHeight: 1.35},
    size: 0.04,
    maxWords: 6,
    color: '#F6F1E7',
    activeColor: '#F6F1E7',
    activeBg: null,
    box: null,
    shadow: '0 4px 22px rgba(0,0,0,0.75)',
    backdrop: 'none',
    place: 'bottom',
    gap: 0.12,
  },
  bold: {
    label: 'بولد (شورتس)',
    font: {weight: 800, letterSpacing: 0, lineHeight: 1.25},
    size: 0.075,
    maxWords: 3,
    color: '#FFFFFF',
    activeColor: null,
    activeBg: null,
    box: null,
    shadow: '0 6px 30px rgba(0,0,0,0.85)',
    backdrop: 'blur',
    place: 'center',
    gap: 0.08,
  },
};

export const DEFAULTS = {
  size: 'youtube',
  style: 'cinema',
  place: 'bottom',
  palette: 'amber',
  grade: 'cinematic',
  camera: 'slow',
  transitionIn: 'fade',
  fadeOut: true,
  vignette: true,
  grain: true,
  zoom: true,
  captions: true,
  cut: true,
  cutTransition: 'mix',
  flash: false,
  progress: true,
  cta: '',
  hook: '',
  lowerThird: '',
  sfx: true,
  music: 'sfx/music_chill.wav',
  musicVolume: 0.18,
  duck: true,
  thumb: true,
  thumbAt: 0,

  credits: false,
  creditsDuration: 10,
  creditsBg: '',
  creditsLogo: '',
  creditsHeading: '',
  creditsText: '',
};

export const EMPHASIS_WORDS = [
  'أهم', 'أهم شيء', 'السر', 'الحقيقة', 'أكبر', 'أفضل', 'أسرع', 'مستحيل', 'مجانًا',
  'سريع', 'خطأ', 'مهم', 'أول', 'أخير', 'دايمًا', 'ابدأ', 'دلوقتي', 'جديد',
];

export const baseFrames = (p) => {
  const segs = Array.isArray(p.segments) ? p.segments : [];
  const segEnd = segs.reduce((m, sg) => Math.max(m, (sg.atF || 0) + (sg.durF || 0)), 0);
  return Math.max(1, segEnd || Math.round((p.duration || 5) * FPS));
};
export const creditsFrames = (p) => (p.credits ? Math.max(FPS, Math.round((p.creditsDuration || 10) * FPS)) : 0);

export const getSize = (id) => SIZES[id] || SIZES.youtube;
export const getPalette = (id) => PALETTES[id] || PALETTES.amber;
export const getStyle = (id) => STYLES[id] || STYLES.cinema;
export const getGrade = (id) => GRADES[id] || GRADES.none;
