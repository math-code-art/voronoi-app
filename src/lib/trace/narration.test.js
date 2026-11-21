import { describe, it, expect, vi, afterEach } from 'vitest';
import { fixture, paths } from '../../../docs/qa/full-audit/fixtures.mjs';
import { tutorialSteps } from './steps.js';
import { stepMath } from './education.js';
import { stepPresentation } from './presentation.js';
import { narration, narrationText, spokenCount } from './narration.js';
import { createSpeechPlayer, speechQueue } from './speech-player.js';

const modelFor = (t, index) => {
  const steps = tutorialSteps(t).map(s => ({...s, label: stepPresentation(s,t).label}));
  const step = steps[index], p = stepPresentation(step,t), math = stepMath(t,step.id);
  return {steps,index,explanation:step.text,insight:p.insight,value:p.value,math,mathIntro:math.what};
};
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
describe('guided narration from actual metadata', () => {
  it.each(paths().map(config => [JSON.stringify(config),config]))('uses real step count, order and recorded content: %s', (_, config) => {
    const {t} = fixture(config), before = structuredClone(t), steps = tutorialSteps(t);
    const random = vi.spyOn(Math,'random').mockImplementation(() => {throw Error('Narration resampled');});
    for (const [index,step] of steps.entries()) {
      const model = modelFor(t,index), plan = narration(model), detailed = narration(model,true);
      expect(plan.introduction).toBe(`You're on step ${spokenCount(index+1)} of ${spokenCount(steps.length)}: ${stepPresentation(step,t).label.replace(' & ',' and ')}.`);
      expect(plan.explanationSegments[0]).toBe(step.text);
      expect(plan.segments[0].pauseAfterMs).toBe(450);
      expect(plan.segments.at(-2).pauseAfterMs).toBe(500);
      expect(detailed.explanationSegments).toContain("Let's look more closely at the mathematics behind this view.");
      expect(narrationText(detailed)).not.toMatch(/[ᵢₗₓᵧρΣα]|UUID|undefined|\[object Object\]/);
      if (index===steps.length-1) {
        expect(plan.closing).not.toMatch(/Next/); expect(plan.closing).toContain('revisit any step');
      } else {
        expect(plan.closing).toMatch(/select Next/i);
        expect(plan.closing).not.toMatch(/Click|Tap/);
      }
      if (steps[index+1]?.id==='mask') expect(plan.closing).toContain('selection');
      if (steps[index+1]?.id==='lloyd') expect(plan.closing).toContain('settling');
      if (steps[index+1]?.id==='delaunay') expect(plan.closing).toContain('triangle');
      if (steps[index+1]?.id==='region') expect(plan.closing).toContain('selected effect');
    }
    expect(random).not.toHaveBeenCalled(); expect(t).toEqual(before);
  });
  it('uses current inspection text and recorded numeric values, not UI captions or navigation copy', () => {
    const {t} = fixture({motion:'grow'}), index=tutorialSteps(t).findIndex(s=>s.id==='sites'), model=modelFor(t,index);
    const plan=narration({...model,explanation:'The current inspection shows starting positions.',insight:'The current inspection shows starting positions.',caption:'Faint: started · lines: now',focus:'Three of six points are in this closer view.',overlayDescription:'Outlined dots show the recorded initial choices.'});
    const text=narrationText(plan);expect(text).toContain('6 of the 32 points');expect(text).toContain('Three of six points');expect(text).toContain('Outlined dots');expect(text).not.toContain('Faint:');expect(plan.takeaway).toBe('');
    expect(narrationText(narration({...model,value:'Next, see the points chosen using these chances.'}))).not.toContain('Next, see');
  });
  it('does not read a second short script before detailed math, and covers actual settings', () => {
    const {t}=fixture({weights:[.35,.65]}), model=modelFor(t,2), plan=narration({...model,explanation:'Short-only explanation.'},true), text=narrationText(plan);
    expect(text).not.toContain('Short-only');expect(text).toContain('0.35');expect(text).toContain('0.65');expect(text).not.toContain('wᵦ');
  });
  it('deduplicates shared sentences and handles metadata without a hardcoded total', () => {
    const {t}=fixture(),model=modelFor(t,2);
    const plan=narration({...model,explanation:'A real statement. Another statement.',insight:'A real statement.',focus:'Another statement.'});
    expect(plan.takeaway).toBe('');expect(plan.explanationSegments).toEqual(['A real statement. Another statement.']);
    expect(spokenCount(21)).toBe('twenty-one');expect(()=>narration({})).toThrow('step list');
    const custom=narration({...model,index:0,steps:[{id:'features',label:'Light & edges'},{id:'new',label:'A future recorded view'}]});
    expect(custom.introduction).toContain('one of two: Light and edges');expect(custom.closing).toContain('A future recorded view');
  });
});
function device({canPause=true}={}) {
  vi.useFakeTimers();
  const engine={paused:false,cancel:vi.fn(),speak:vi.fn(),getVoices:()=>[],addEventListener:vi.fn(),removeEventListener:vi.fn()};
  engine.pause=()=>{engine.paused=canPause;};engine.resume=()=>{engine.paused=false;};
  const player=createSpeechPlayer({engine,Utterance:class {constructor(text){this.text=text;}},now:()=>Date.now()});
  const current=()=>engine.speak.mock.calls.at(-1)[0];
  const finish=()=>{current().onstart();current().onend();};
  return {engine,player,current,finish};
}
const plan={segments:[{text:'Introduction.',pauseAfterMs:450},{text:'Explanation. Second sentence.',pauseAfterMs:320},{text:'Closing.',pauseAfterMs:0}]};
describe('section scheduler and cancellation',()=>{
  it('retains paragraph boundaries, sentence pauses and decimal values in the queue',()=>{
    const q=speechQueue({segments:[{text:'Use 0.2126 times red. Explain why.',pauseAfterMs:450},{text:'Closing.',pauseAfterMs:0}]});
    expect(q).toEqual([{text:'Use 0.2126 times red.',pauseAfterMs:140},{text:'Explain why.',pauseAfterMs:450},{text:'Closing.',pauseAfterMs:0}]);
    expect(speechQueue({segments:[{text:'Words '.repeat(90),pauseAfterMs:500}]}).slice(0,-1).every(c=>c.pauseAfterMs===60)).toBe(true);
  });
  it('waits after introduction, sentences and sections using real end events',()=>{
    const d=device();d.player.play(plan);expect(d.engine.speak).toHaveBeenCalledOnce();d.finish();vi.advanceTimersByTime(449);expect(d.engine.speak).toHaveBeenCalledOnce();vi.advanceTimersByTime(1);expect(d.current().text).toBe('Explanation.');d.finish();vi.advanceTimersByTime(140);expect(d.current().text).toBe('Second sentence.');d.finish();vi.advanceTimersByTime(319);expect(d.current().text).toBe('Second sentence.');vi.advanceTimersByTime(1);expect(d.current().text).toBe('Closing.');d.finish();expect(d.player.state).toBe('ended');expect(vi.getTimerCount()).toBe(0);d.player.dispose();
  });
  it('pauses a gap, retains only its remaining duration and resumes without repeating speech',()=>{
    const d=device();d.player.play(plan);d.finish();vi.advanceTimersByTime(200);d.player.pause();expect(d.player.state).toBe('paused');vi.advanceTimersByTime(30000);expect(d.engine.speak).toHaveBeenCalledOnce();d.player.resume();vi.advanceTimersByTime(249);expect(d.engine.speak).toHaveBeenCalledOnce();vi.advanceTimersByTime(1);expect(d.current().text).toBe('Explanation.');d.player.dispose();
  });
  it.each(['stop','replacement','dispose'])('clears every pending segment after %s during a gap',action=>{
    const d=device();d.player.play(plan);d.finish();
    if(action==='stop')d.player.stop();if(action==='replacement')d.player.play('New step.');if(action==='dispose')d.player.dispose();
    const count=d.engine.speak.mock.calls.length;vi.advanceTimersByTime(30000);expect(d.engine.speak).toHaveBeenCalledTimes(count);expect(d.engine.speak.mock.calls.map(c=>c[0].text)).not.toContain('Explanation.');d.player.dispose();
  });
  it('replays from the introduction after Stop and rapid changes never resurrect an older queue',()=>{
    const d=device();d.player.play(plan);const stale=d.current().onend;d.finish();d.player.play('Another step.');d.player.pause();d.player.stop();d.player.play(plan);stale();expect(d.current().text).toBe('Introduction.');vi.advanceTimersByTime(500);expect(d.engine.speak).toHaveBeenCalledTimes(3);d.player.dispose();
  });
  it('handles an end event while natively paused as a completed sentence',()=>{
    const d=device();d.player.play(plan);d.current().onstart();d.player.pause();d.current().onend();vi.advanceTimersByTime(1000);expect(d.player.state).toBe('paused');d.player.resume();vi.advanceTimersByTime(450);expect(d.current().text).toBe('Explanation.');d.player.dispose();
  });
  it('fallback resume repeats only the active sentence and retains subsequent section gaps',()=>{
    const d=device({canPause:false});d.player.play(plan);d.current().onstart();d.player.pause();vi.advanceTimersByTime(500);d.player.resume();expect(d.current().text).toBe('Introduction.');d.finish();vi.advanceTimersByTime(450);expect(d.current().text).toBe('Explanation.');d.player.dispose();
  });
  it('checks startup on every utterance, including after a successful first segment',()=>{
    const d=device();d.player.play(plan);d.finish();vi.advanceTimersByTime(450);vi.advanceTimersByTime(10001);expect(d.player.state).toBe('error');expect(vi.getTimerCount()).toBe(0);d.player.dispose();
  });
});
