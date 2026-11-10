import { inspectTrace } from '../lib/trace/sampling-inspection.js';
import { placementEvidence } from '../lib/trace/placement-evidence.js';
import { computeResolutionRun } from './compute-run.js';
self.onmessage = ({data}) => {
  try {
    const result=computeResolutionRun(data),buffers=new Set(),start=performance.now();
    const inspection=inspectTrace(result.trace),evidence=placementEvidence(result.trace,inspection.sampling);
    result.trace.tutorialInspection={version:1,runId:result.trace.runId,frameId:result.trace.frameId,grid:[result.trace.source.width,result.trace.source.height],inspection,evidence};
    result.time.inspectionMs=performance.now()-start;
    function collect(value) { if(ArrayBuffer.isView(value))buffers.add(value.buffer);else if(value&&typeof value==='object'&&!(value instanceof Blob))for(const v of Object.values(value))collect(v); }
    collect(result.trace);self.postMessage({id:data.id,...result},[...buffers]);
  } catch(error) { self.postMessage({id:data.id,error:error.message}); }
};
