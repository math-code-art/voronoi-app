import { describe, it, expect, vi, afterEach } from 'vitest';
import { fixture, paths } from '../../../docs/qa/full-audit/fixtures.mjs';
import { stepMath } from './education.js';
import { tutorialSteps } from './steps.js';
import { stepPresentation } from './presentation.js';
import { equationSpeech } from './math-speech.js';
import { narration, narrationText } from './narration.js';
import { createSpeechPlayer, speechChunks } from './speech-player.js';
import { recordedPointPath } from './recorded-reveal.js';
import { reducedMotion } from '../motion-preference.js';

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });
function device({ pausing = true, voices = [] } = {}) {
  const engine = { cancel: vi.fn(), speak: vi.fn(), getVoices: vi.fn(() => voices), addEventListener: vi.fn(), removeEventListener: vi.fn(), paused: false };
  engine.pause = vi.fn(() => { engine.paused = pausing; });
  engine.resume = vi.fn(() => { engine.paused = false; });
  const changes = [];
  const player = createSpeechPlayer({ engine, Utterance: class { constructor(text) { this.text = text; } }, onState: value => changes.push(value) });
  const utterance = () => engine.speak.mock.calls.at(-1)[0];
  return { engine, player, changes, utterance };
}

describe('current mathematical narration', () => {
  it.each(paths().map(config => [JSON.stringify(config), config]))('covers actual equations, dynamic values and never changes the trace: %s', (_, config) => {
    const {t} = fixture(config), before = structuredClone(t);
    const random = vi.spyOn(Math, 'random').mockImplementation(() => { throw Error('Narration resampled'); });
    const steps = tutorialSteps(t);
    for (const [index, step] of steps.entries()) {
      const math = stepMath(t, step.id), p = stepPresentation(step, t);
      for (const expression of math.equations) expect(equationSpeech(expression)).not.toContain('requires review');
      const model = { index, steps: steps.map(s => ({...s, label: stepPresentation(s, t).label})), title: step.title, explanation: step.text, insight: p.insight, value: p.value, math, mathIntro: math.what };
      const brief = narrationText(narration(model)), detailed = narrationText(narration(model, true));
      expect(brief).toContain(p.label.replace(/ & /g, ' and '));
      expect(detailed.length).toBeGreaterThanOrEqual(brief.length);
      expect(detailed).not.toMatch(/UUID|\/src\/|file:\/\/|\bundefined\b|\[object Object\]/);
      for (const id of [t.runId, t.frameId, t.realizationId, t.source.id]) expect(detailed).not.toContain(id);
    }
    expect(t).toEqual(before); expect(random).not.toHaveBeenCalled();
  });
  it('deduplicates repeated explanations and flags unreviewed expressions', () => {
    const plan = narration({index:0,steps:[{id:'features',title:'Title'}],explanation:'Repeated.',insight:'Repeated.',math:{}});
    expect(plan.explanationSegments).toEqual(['Repeated.']); expect(plan.takeaway).toBe('');
    expect(equationSpeech('unknown equation')).toContain('requires review');
    expect(equationSpeech('channel′ = l + 1.35 × (channel − l)')).toContain('1.35');
  });
  it('keeps decimal numbers together and limits long utterances', () => {
    const chunks = speechChunks('Use 0.2126 times red. ' + 'An explanation with words '.repeat(50));
    expect(chunks[0]).toContain('0.2126'); expect(chunks.every(c => c.length <= 260)).toBe(true);
  });
});

describe('speech lifecycle', () => {
  it('never autoplays, picks an available English voice and disposes listeners', () => {
    const voice = {lang:'en-GB',default:true}, d = device({voices:[{lang:'fr-FR'},voice]});
    expect(d.engine.speak).not.toHaveBeenCalled();
    d.player.play('Actual current content.', 1.15);
    expect(d.utterance()).toMatchObject({text:'Actual current content.',voice,lang:'en-GB',rate:1.15});
    d.utterance().onstart(); expect(d.player.state).toBe('playing');
    d.utterance().onend(); expect(d.player.state).toBe('ended');
    d.player.dispose(); expect(d.engine.removeEventListener).toHaveBeenCalledWith('voiceschanged', expect.any(Function));
  });
  it('honors late voice loading without starting speech', () => {
    const d = device();
    d.engine.getVoices.mockReturnValue([{lang:'en-US'}]);
    d.engine.addEventListener.mock.calls[0][1]();
    expect(d.engine.speak).not.toHaveBeenCalled();
    d.player.play('Hello.'); expect(d.utterance().voice.lang).toBe('en-US'); d.player.dispose();
  });
  it('pauses and resumes native speech then stops', () => {
    const d = device(); d.player.play('Current explanation.'); d.utterance().onstart();
    d.player.pause(); expect(d.player.state).toBe('paused'); expect(d.engine.pause).toHaveBeenCalledOnce();
    d.player.resume(); expect(d.player.state).toBe('playing'); expect(d.engine.resume).toHaveBeenCalledOnce();
    d.player.stop(); expect(d.player.state).toBe('idle'); expect(d.utterance().onend).toBeNull(); d.player.dispose();
  });
  it('falls back to replaying the current sentence when pause is unavailable', () => {
    const d = device({pausing:false}); d.player.play('First sentence. Second sentence.'); d.utterance().onstart();
    d.player.pause(); expect(d.changes.at(-1).message).toContain('repeats the current sentence');
    d.player.resume(); expect(d.utterance().text).toBe('First sentence.'); expect(d.engine.speak).toHaveBeenCalledTimes(2); d.player.dispose();
  });
  it('clears an engine pause left behind when a different step starts', () => {
    const d = device(); d.player.play('Old step.'); d.utterance().onstart(); d.player.pause();
    d.player.play('New step.'); expect(d.engine.paused).toBe(false); expect(d.utterance().text).toBe('New step.'); d.player.dispose();
  });
  it('ignores stale end/error callbacks across play, stop, result replacement and disposal', () => {
    const d = device(); d.player.play('Old. Stale.'); const old = d.utterance(), staleEnd = old.onend, staleError = old.onerror;
    d.player.play('New content.'); staleEnd(); staleError({error:'network'});
    expect(d.engine.speak).toHaveBeenCalledTimes(2); expect(d.utterance().text).toBe('New content.');
    const end = d.utterance().onend; d.player.stop(); end(); expect(d.engine.speak).toHaveBeenCalledTimes(2);
    d.player.dispose(); d.player.play('Disposed.'); expect(d.engine.speak).toHaveBeenCalledTimes(2);
  });
  it('reports unsupported APIs, errors and missing start events honestly', () => {
    const unavailable = createSpeechPlayer({engine:null,Utterance:null}); expect(unavailable.supported).toBe(false); unavailable.play('No audio'); expect(unavailable.state).toBe('unavailable');
    vi.useFakeTimers(); const d = device(); d.player.play('Fails.'); d.utterance().onerror({error:'not-allowed'}); expect(d.player.state).toBe('error');
    d.player.play('Never starts.'); vi.advanceTimersByTime(10001); expect(d.player.state).toBe('error'); d.player.dispose();
  });
});

it('reveals only exact recorded initial points and does not consume randomness', () => {
  const {t} = fixture({motion:'lloyd'}), before = structuredClone(t);
  const random = vi.spyOn(Math, 'random'); const path = recordedPointPath(t);
  expect((path.match(/M/g) || []).length).toBe(t.sampledSites.x.length);
  const sx=t.final.width/t.source.width, sy=t.final.height/t.source.height, r=Math.min(sx,sy)*1.3;
  expect(path.startsWith(`M${t.sampledSites.x[0]*sx-r},${t.sampledSites.y[0]*sy}`)).toBe(true);
  expect(random).not.toHaveBeenCalled(); expect(t).toEqual(before); expect(recordedPointPath({...t,sampledSites:null})).toBe('');
});
it('respects the device by default and allows a persistent reduced setting', () => {
  const doc = choice => ({documentElement:{getAttribute:()=>choice}}), media=()=>({matches:true});
  expect(reducedMotion(doc('system'),media)).toBe(true); expect(reducedMotion(doc('reduced'),()=>({matches:false}))).toBe(true); expect(reducedMotion(doc('full'),media)).toBe(false);
});
