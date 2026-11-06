import { beforeEach, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({current:null,published:[]}));
vi.mock('./session.js',()=>({
  getCurrentTrace:()=>state.current,
  publishTrace:trace=>{state.current=trace;state.published.push(trace);},
  setLiveLens:()=>{},flushCheckpoint:async()=>{},loadSavedTrace:async()=>state.current,
}));
vi.mock('./diagnostics.js',()=>({diagnose:()=>{},installRecoveryDiagnostics:()=>{}}));
beforeEach(()=>{vi.resetModules();state.current={mode:'sam',runId:'saved-sam',frameId:'saved-sam:5'};state.published=[];});
it('opening Lens from a refreshed SAM Tutorial preserves the saved mode before adapters mount',async()=>{
  const bridge=await import('./lens-bridge.js');
  const saved=state.current;
  bridge.activateLensMode('adaptive',true);
  // The old default-tab microtask cleared the restored SAM store at this point.
  await Promise.resolve();
  expect(bridge.captureActiveComputation()).toBe(saved);
  expect(state.current).toBe(saved);
  expect(state.published).toEqual([]);
});
it('an explicit user mode switch still invalidates the incompatible in-memory selection',async()=>{
  const bridge=await import('./lens-bridge.js');
  bridge.activateLensMode('adaptive',true);
  bridge.activateLensMode('adaptive');
  await Promise.resolve();
  expect(state.current).toBeNull();
  expect(state.published).toEqual([null]);
});
it('visibility suspension captures the applied frame and foreground resumes the existing workspace',async()=>{
  const documentTarget=new EventTarget(),windowTarget=new EventTarget();
  Object.assign(documentTarget,{documentElement:{dataset:{vorolensPage:'lens'}},visibilityState:'visible',createElement:()=>({})});
  vi.stubGlobal('document',documentTarget);vi.stubGlobal('window',windowTarget);
  try{
    const bridge=await import('./lens-bridge.js');
    const trace={mode:'adaptive',runId:'actual-run',frameId:'actual-run:5',parameters:{brightnessWeight:.6,edgeWeight:.4,seedCount:12},animation:{kind:'idle'}};
    state.current=trace;bridge.activateLensMode('adaptive',true);
    const motion={suspend:vi.fn(),resume:vi.fn()},adapter=bridge.registerLensTrace('adaptive',{
      motion,mosaic:{s:{wb:.6,we:.4},trace:{lastRender:{},renderRevision:5,animation:trace.animation}},
      read:()=>({requestedCount:12}),
    });
    adapter.restored(trace);bridge.installTraceNavigation();
    documentTarget.visibilityState='hidden';documentTarget.dispatchEvent(new Event('visibilitychange'));
    expect(motion.suspend).toHaveBeenCalledOnce();
    expect(state.current.runId).toBe('actual-run');
    documentTarget.visibilityState='visible';documentTarget.dispatchEvent(new Event('visibilitychange'));
    expect(motion.resume).toHaveBeenCalledOnce();
    expect(state.current.frameId).toBe('actual-run:5');
  }finally{vi.unstubAllGlobals();}
});
