import { drawTrace } from './visuals.js';
import { resultView, frameForStep } from './exhibition-view.js';
// Render the genuine full-frame artifact first, then copy one integer rectangle.
// Crop bounds never enter sampling, normalization, geometry or compositing.
export function drawPresentation(canvas,scratch,t,step,feature='luminance',inspection={},view=resultView(t)){
  const frame=frameForStep(view,step);
  canvas.getContext('2d',{willReadFrequently:true});
  if(frame===view.full){drawTrace(canvas,t,step,feature,inspection);return frame;}
  scratch.getContext('2d',{willReadFrequently:true});
  const theme=getComputedStyle(canvas),palette={gold:theme.getPropertyValue('--gold').trim(),ink:theme.getPropertyValue('--ucla-darkest-blue').trim()};
  drawTrace(scratch,t,step,feature,{...inspection,palette});
  canvas.width=frame.width;canvas.height=frame.height;
  canvas.getContext('2d').putImageData(scratch.getContext('2d').getImageData(frame.x,frame.y,frame.width,frame.height),0,0);
  return frame;
}
