import { reducedMotion } from './motion-preference.js';
import { createBackdrop, isDarkTheme } from './lens-backdrop.js';

/** Own the scene and its listeners independently of the Lens computation. */
export function mountBackdrop(canvas, { createScene = createBackdrop, doc = document, win = window } = {}) {
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const scheme = win.matchMedia('(prefers-color-scheme: dark)');
  const scene = createScene(canvas, { reducedMotion: reducedMotion(doc, win.matchMedia.bind(win)), dark: isDarkTheme(doc) });
  let resizeFrame = 0;
  let suspended = false;

  const sync = () => {
    scene.setDark(isDarkTheme(doc));
    scene.setRunning(!suspended && !doc.hidden && doc.documentElement.getAttribute('data-portal') !== 'open');
  };
  const onMotion = () => scene.setReducedMotion(reducedMotion(doc, win.matchMedia.bind(win)));
  const onResize = () => {
    if (resizeFrame) return;
    resizeFrame = win.requestAnimationFrame(() => {
      resizeFrame = 0;
      scene.resize();
    });
  };
  const hide = () => { suspended = true; sync(); };
  const show = () => { suspended = false; sync(); };
  const resize = new win.ResizeObserver(onResize);
  const theme = new win.MutationObserver(sync);
  resize.observe(canvas);
  theme.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-portal'] });
  doc.addEventListener('visibilitychange', sync);
  doc.addEventListener('astro:after-swap', sync);
  doc.addEventListener('portal:start', sync);
  win.addEventListener('pagehide', hide);
  win.addEventListener('pageshow', show);
  win.addEventListener('vorolens:motion-change', onMotion);
  scheme.addEventListener('change', sync);
  motion.addEventListener('change', onMotion);
  scene.start();
  sync();

  return {
    dispose() {
      resize.disconnect();
      theme.disconnect();
      win.cancelAnimationFrame(resizeFrame);
      doc.removeEventListener('visibilitychange', sync);
      doc.removeEventListener('astro:after-swap', sync);
      doc.removeEventListener('portal:start', sync);
      win.removeEventListener('pagehide', hide);
      win.removeEventListener('pageshow', show);
      win.removeEventListener('vorolens:motion-change', onMotion);
      scheme.removeEventListener('change', sync);
      motion.removeEventListener('change', onMotion);
      scene.dispose();
    },
  };
}

let installed = false;
let currentCanvas = null;
let currentScene = null;
export function installBackdrop() {
  if (installed) return;
  installed = true;
  const mount = () => {
    const canvas = document.getElementById('lens-backdrop');
    if (canvas === currentCanvas) return;
    currentScene?.dispose();
    currentCanvas = canvas;
    currentScene = canvas ? mountBackdrop(canvas) : null;
  };
  document.addEventListener('astro:page-load', mount);
  mount();
}
