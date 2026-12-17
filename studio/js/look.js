// Look and feel: the theme (Glass, Flat, Light) and the background, saved in this browser.
// The same choices as Studio OS. The page's own photo is the default background.
const KEY = 'rasa-studio-look';
export const THEMES = [['glass', 'Glass', 'Frosted panels over the photo of each page'], ['flat', 'Flat', 'Solid and quiet, like a chat app'], ['light', 'Light', 'Flat and bright, for daytime']];
export const BACKS = [['scene', 'Changes with each page'], ['cycle', 'Changing photos'], ['aurora', 'Glow'], ['none', 'Plain'], ['bg-live', 'Show night'], ['bg-venues', 'Poolside'], ['bg-audience', 'Villa'], ['bg-crew', 'Light show'], ['bg-events', 'Gold'], ['bg-home', 'Chandeliers']];
const CYCLE = ['bg-live', 'bg-venues', 'bg-crew', 'bg-audience', 'bg-events', 'bg-home', 'bg-insights'];
let cyc = 0, hook = null;
// everyone starts Flat over the Glow (v2); an older saved choice is reset once to it
const D = { theme: 'flat', bg: 'aurora', v: 2 };
export const look = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '{}'); return l.v === 2 ? { ...D, ...l } : D; } catch { return D; } };
export function applyLook() {
  const l = look(), h = document.documentElement; h.dataset.theme = l.theme; h.dataset.bg = l.bg === 'aurora' || l.bg === 'none' ? l.bg : 'img';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', l.theme === 'light' ? '#f4f4f7' : l.theme === 'flat' ? '#131314' : '#0b0912');
  hook?.();
}
export function setLook(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...look(), ...o, v: 2 })); } catch {} applyLook(); }
export const onLook = f => { hook = f; };
// which photo to show: the page's own, a changing one, or the one you picked
export function pickBg(scene) { const l = look(); if (l.bg === 'scene') return scene; if (l.bg === 'cycle') return `img/${CYCLE[cyc % CYCLE.length]}.webp`; if (/^bg-/.test(l.bg)) return `img/${l.bg}.webp`; return null; }
setInterval(() => { if (look().bg === 'cycle' && !document.hidden) { cyc++; hook?.(); } }, 30000);
