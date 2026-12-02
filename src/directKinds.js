// Full-screen "direct" scenes (cobalt/yellow/coral look). They draw their own caption, so the global caption skips them.
export const DIRECT_KINDS = ['burst', 'myth', 'warn', 'choice', 'focus', 'screen', 'tiles', 'studio', 'studioType'];
// "Studio" scenes: dark charcoal + orange motion-graphics pack (see src/Studio.jsx).
export const STUDIO_KINDS = ['studio', 'studioType'];
export const FULLSCREEN_KINDS = ['kinetic', ...DIRECT_KINDS];
export const isFullscreen = (k) => FULLSCREEN_KINDS.includes(k);
