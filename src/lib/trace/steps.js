import { inspectionOptions, relaxationStyle, moveWeighting, shownMove } from './sampling-inspection.js';
import { contentFacts, stepMath, mathText } from './education.js';
import { recordedTriangleCount } from './geometry-inspection.js';
export { recordedTriangleCount } from './geometry-inspection.js';
// Views unpack a captured computation; inclusion follows recorded operations.
export function tutorialSteps(t) {
  if (!t) return [];
  const options=inspectionOptions(t),f=contentFacts(t),n=t.parameters.activeSeedCount,relaxed=options.movement.moved>0,settled=relaxationStyle(t);
  const make=(id,title,text)=>({id,title,text,detail:mathText(stepMath(t,id))});
  const steps=[make('original','Start with your image','This is the image behind your result. Explore its light, points, shapes and colors. Some views show different parts of the same calculation.')];
  if(t.selection)steps.push(make('mask','Look closer at your selection',f.empty?'No mosaic fill is added because the selected shape is empty.':t.selection.kind==='placeholder'?'Blue shows a temporary circular selection. It is not an object-model prediction.':'Blue shows the model-selected shape used for your effect. It may differ from the object you intended.'));
  const guide=f.uniform?'The available locations have equal weight with these settings.':t.parameters.brightnessWeight&&t.parameters.edgeWeight?'Darker parts and edges in your image guide point placement.':t.parameters.brightnessWeight?'Darker parts of your image guide point placement.':'Changes in light across your image guide point placement.';
  steps.push(
    make('features','Find light and edges',options.features.length>1?'Light and changes in light give the computer two clues about your image. Compare the two measurements to see what each reveals.':'The light and edge measurements happen to be identical for this image. One view shows both.'),
    make('probability',f.uniform?'Read the chances for your points':'Let the image guide the points',f.empty?'Without a selected area, locations get equal weight across the image. No mosaic fill is added.':`${guide}${f.uniform?' Gray marks locations with no share of the chance.':' Gold means more chance at one location; blue still has a chance. Gray marks places assigned no chance by the map.'}${t.selection?' The selected shape limits the image-guided weights.':''}${!relaxed?'':settled==='even'?' Relax then moved your points, so they end up spread more evenly than this map suggests.':' Relax then moved your points, so they follow this map more softly than when they were first placed.'}`),
    make('sites','See where the points were placed',`These are the ${n} points that made your mosaic, the same dots Lens shows with Show points.${relaxed?' Where they started shows where they were first placed before Relax moved them.':''}`),
  );
  if(t.relaxation.pending||t.relaxation.iterations?.length)steps.push(make('lloyd','Look at a settling move',`A point can move toward the average location of its region.${moveWeighting(shownMove(t))==='density'&&!f.uniform?' Places with more chance count for more in that average.':''} The lines show one calculated move; the dots show positions used in this picture.`));
  steps.push(make('ownership','Find the nearest-point regions',f.empty?'The empty selection leaves no mosaic regions to paint.':`Each included place belongs to its nearest point. These base regions use the ${n} points in your Lens result${f.triangles?', before the triangle fill':''}.`));
  const style=f.style;
  const colorAction=style.ramp?'A palette blends new colors from the color read at each point.':style.saturate?'The style applies your saturation setting to each point’s image color.':style.jitter?'Each point’s image color gets a repeatable brightness variation.':'Each point borrows the image color at its location.';
  steps.push(make('colors','Choose the region colors',f.empty?'Colors are calculated, but the empty selection keeps all mosaic fill out of the picture.':`${colorAction} This view shows the base region colors${f.triangles?', before the triangle colors are averaged':style.edges?', before borders are added':''}.`));
  if(f.triangles)steps.push(make('delaunay','See the triangle connections',f.empty?'Triangle connections were calculated, but the empty selection hides their fills.':'Lines connect the points over your colored result. Each flat triangle color averages the assigned colors at its three corners.'));
  if(t.selection)steps.push(make('region','Keep the effect in your selection','The checkerboard shows transparent space in the mosaic layer. Your image will remain visible there when the layer is placed over it.'));
  steps.push(make('final','See your transformed image','Here is your complete Lens picture, including any point dots or selection rings that were visible.'));
  const artifacts={original:['original'],mask:['selection.mask'],features:['features.luminance','features.edges'],probability:['density','cdf'],sites:t.sampledSites?['sampledSites','sites']:['sites'],lloyd:['relaxation','sites'],ownership:['geometry.labels','sites'],colors:['colors.source','colors.styled','geometry.labels'],delaunay:['geometry.triangles','geometry.trianglePoints','final'],region:['region'],final:['final']};
  return steps.map(step=>({...step,artifacts:artifacts[step.id],resolution:['mask','features','probability'].includes(step.id)?'working-grid → output-frame':['sites','lloyd'].includes(step.id)?'working-coordinate sites → output-frame':'output-frame',inspections:step.id==='features'?options.features:step.id==='sites'?options.sites:step.id==='colors'?options.colors:[]}));
}

// Shared presentation mapping: coordinates remain in the actual computation frame.
export const siteToOutput = (x, y, t) => [x * t.final.width / t.source.width, y * t.final.height / t.source.height];
export const outputToWorkingIndex = (x, y, t) => Math.min(t.source.height - 1, Math.floor((y + .5) * t.source.height / t.final.height)) * t.source.width + Math.min(t.source.width - 1, Math.floor((x + .5) * t.source.width / t.final.width));
export function samplingProbabilities(cdf) {
  return Float32Array.from(cdf, (v, i) => v - (i ? cdf[i - 1] : 0));
}
