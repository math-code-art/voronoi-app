import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ dark: false, scenes: [] }));
vi.mock('./lens-backdrop.js', () => ({
  isDarkTheme: () => state.dark,
  createBackdrop: vi.fn(() => {
    const scene = Object.fromEntries(['start', 'setDark', 'setRunning', 'setReducedMotion', 'resize', 'dispose'].map(name => [name, vi.fn()]));
    state.scenes.push(scene);
    return scene;
  }),
}));
import { mountBackdrop } from './backdrop-controller.js';
afterEach(() => { vi.unstubAllGlobals(); state.scenes = []; state.dark = false; });

function environment() {
  const motion = new EventTarget(), scheme = new EventTarget();
  motion.matches = false;
  const doc = new EventTarget(), win = new EventTarget();
  const frames = new Map(); let id = 0;
  const observers = [];
  class Observer {
    constructor(callback) { this.callback = callback; this.disconnect = vi.fn(); observers.push(this); }
    observe() {}
  }
  doc.documentElement = { getAttribute: () => null };
  doc.hidden = false;
  Object.assign(win, {
    matchMedia: query => query.includes('reduced-motion') ? motion : scheme,
    ResizeObserver: Observer, MutationObserver: Observer,
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: key => frames.delete(key),
  });
  return { doc, win, motion, scheme, observers, frames };
}

it('follows theme and motion live, pauses on hiding, and releases observers/listeners/queued resize', () => {
  const env = environment();
  const controller = mountBackdrop({}, env), scene = state.scenes[0];
  expect(scene.start).toHaveBeenCalledOnce();
  expect(scene.setRunning).toHaveBeenLastCalledWith(true);
  state.dark = true; env.observers[1].callback();
  expect(scene.setDark).toHaveBeenLastCalledWith(true);
  env.doc.hidden = true; env.doc.dispatchEvent(new Event('visibilitychange'));
  expect(scene.setRunning).toHaveBeenLastCalledWith(false);
  env.doc.hidden = false; env.win.dispatchEvent(new Event('pageshow'));
  expect(scene.setRunning).toHaveBeenLastCalledWith(true);
  env.motion.matches = true; env.motion.dispatchEvent(new Event('change'));
  expect(scene.setReducedMotion).toHaveBeenLastCalledWith(true);
  env.observers[0].callback(); env.observers[0].callback();
  expect(env.frames.size).toBe(1);
  controller.dispose();
  expect(env.frames.size).toBe(0);
  for (const observer of env.observers) expect(observer.disconnect).toHaveBeenCalledOnce();
  const calls = scene.setRunning.mock.calls.length;
  env.doc.dispatchEvent(new Event('visibilitychange'));
  env.win.dispatchEvent(new Event('pageshow'));
  expect(scene.setRunning.mock.calls).toHaveLength(calls);
  expect(scene.dispose).toHaveBeenCalledOnce();
});

it('keeps one scene for repeated page-loads and replaces it only when the canvas changes', async () => {
  vi.resetModules();
  const env = environment(); let canvas = {};
  env.doc.getElementById = () => canvas;
  vi.stubGlobal('document', env.doc); vi.stubGlobal('window', env.win);
  const { installBackdrop } = await import('./backdrop-controller.js');
  installBackdrop(); installBackdrop();
  env.doc.dispatchEvent(new Event('astro:page-load'));
  expect(state.scenes).toHaveLength(1);
  canvas = {};
  env.doc.dispatchEvent(new Event('astro:page-load'));
  expect(state.scenes).toHaveLength(2);
  expect(state.scenes[0].dispose).toHaveBeenCalledOnce();
});
