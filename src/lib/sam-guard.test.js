import { describe, it, expect } from 'vitest';
import { createSamGuard, decideSamLoad, isPhone, SAM_NOTE_KEY } from './sam-guard.js';

function fakeStorage(note) {
  const data = new Map(note ? [[SAM_NOTE_KEY, note]] : []);
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    note: () => data.get(SAM_NOTE_KEY) ?? null,
  };
}
/** What the next visit decides, on a computer unless told otherwise. */
const nextVisit = (storage, options) => decideSamLoad({ crashed: createSamGuard(() => storage).crashed(), ...options });

describe('when the model may load', () => {
  it.each([
    ['computer, fresh visit', {}, 'load'],
    ['phone, tab just opened', { phone: true }, 'wait'],
    ['phone, first selection', { phone: true, requested: true }, 'load'],
    ['computer after a crash', { crashed: true }, 'blocked'],
    ['phone after a crash', { crashed: true, phone: true }, 'blocked'],
    ['phone after a crash, tapping again', { crashed: true, phone: true, requested: true }, 'blocked'],
    ['computer, Try anyway', { crashed: true, tryAnyway: true }, 'load'],
    ['phone, Try anyway', { crashed: true, tryAnyway: true, phone: true, requested: true }, 'load'],
    ['phone, back from the Tutorial after Try anyway worked', { tryAnyway: true, phone: true }, 'wait'],
  ])('%s', (_, input, expected) => expect(decideSamLoad(input)).toBe(expected));
});

describe('the note in browser storage', () => {
  it('starts clean and writes nothing until the model starts', () => {
    const storage = fakeStorage(), guard = createSamGuard(() => storage);
    expect(guard.crashed()).toBe(false);
    guard.stop(); guard.succeed();
    expect(storage.note()).toBe(null);
  });

  it('stays behind when the tab dies, and blocks the next visit', () => {
    const storage = fakeStorage(), guard = createSamGuard(() => storage);
    guard.begin();
    expect(guard.crashed()).toBe(false);
    expect(nextVisit(storage)).toBe('blocked');
  });

  it('is removed by the first encoded photo', () => {
    const storage = fakeStorage(), guard = createSamGuard(() => storage);
    guard.begin(); guard.succeed();
    expect(nextVisit(storage)).toBe('load');
  });

  it('is removed by an ordinary failure or by leaving midway', () => {
    const storage = fakeStorage(), guard = createSamGuard(() => storage);
    guard.begin(); guard.stop();
    expect(nextVisit(storage)).toBe('load');
  });

  it('comes back when the visitor returns and the model starts again', () => {
    const storage = fakeStorage(), guard = createSamGuard(() => storage);
    guard.begin(); guard.stop(); guard.begin();
    expect(nextVisit(storage)).toBe('blocked');
  });

  it('is kept when a crashed visitor leaves without trying', () => {
    const storage = fakeStorage('started');
    createSamGuard(() => storage).stop();
    expect(nextVisit(storage)).toBe('blocked');
  });

  it('is kept when Try anyway fails or is left midway', () => {
    const storage = fakeStorage('started'), guard = createSamGuard(() => storage);
    guard.begin(); guard.stop();
    expect(guard.crashed()).toBe(true);
    expect(nextVisit(storage)).toBe('blocked');
  });

  it('is not claimed when the page before this one was only slow to leave', () => {
    const storage = fakeStorage(), leaving = createSamGuard(() => storage);
    leaving.begin();
    const refreshed = createSamGuard(() => storage);   // opens before the old page has left
    leaving.stop();
    expect(refreshed.crashed()).toBe(false);
  });

  it('is forgotten when Try anyway works', () => {
    const storage = fakeStorage('started'), guard = createSamGuard(() => storage);
    guard.begin(); guard.succeed();
    expect(guard.crashed()).toBe(false);
    expect(nextVisit(storage)).toBe('load');
  });

  it.each([
    ['missing', () => null],
    ['blocked', () => { throw new Error('blocked'); }],
    ['throwing on every call', () => ({
      getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); },
    })],
  ])('never breaks the tool when storage is %s', (_, getStorage) => {
    const guard = createSamGuard(getStorage);
    expect(() => { guard.begin(); guard.stop(); guard.begin(); guard.succeed(); }).not.toThrow();
    expect(decideSamLoad({ crashed: guard.crashed() })).toBe('load');
  });
});

describe('telling phones from computers', () => {
  it.each([
    ['iPhone', { coarsePointer: true, screenWidth: 393, screenHeight: 852 }, true],
    ['phone held sideways', { coarsePointer: true, screenWidth: 915, screenHeight: 412 }, true],
    ['Android phone with plenty of memory', { coarsePointer: true, screenWidth: 412, screenHeight: 915, deviceMemory: 8 }, true],
    ['tablet with little memory', { coarsePointer: true, screenWidth: 800, screenHeight: 1280, deviceMemory: 4 }, true],
    ['iPad', { coarsePointer: true, screenWidth: 820, screenHeight: 1180 }, false],
    ['touch-screen exhibit computer', { coarsePointer: true, screenWidth: 1920, screenHeight: 1080, deviceMemory: 8 }, false],
    ['laptop', { screenWidth: 1440, screenHeight: 900, deviceMemory: 8 }, false],
    ['old laptop', { screenWidth: 1366, screenHeight: 768, deviceMemory: 2 }, false],
    ['nothing known', undefined, false],
  ])('%s', (_, device, expected) => expect(isPhone(device)).toBe(expected));
});
