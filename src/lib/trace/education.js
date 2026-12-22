import {recordedTriangleCount} from './geometry-inspection.js';
import {siteMovement,relaxationStyle,moveWeighting,shownMove} from './sampling-inspection.js';
export function contentFacts(t){
 const positive=t.density.find(v=>v>0),uniform=t.density.every(v=>v===0||v===positive);
 return {empty:!!t.selection&&!t.selection.mask.some(Boolean),uniform,triangles:recordedTriangleCount(t),style:t.style.effective??{},markers:!!t.overlays?.points||!!t.overlays?.prompts?.length};
}
// Educational statements are derived from applied settings and captured execution.
// Source references and runtime identities belong to the audit/developer inspection.
export function stepMath(t,id,feature='luminance'){
 const f=contentFacts(t),{brightnessWeight:wb,edgeWeight:we,seedCount:N,activeSeedCount:n}=t.parameters,s=f.style,relaxed=siteMovement(t).moved>0,settled=relaxationStyle(t);
 const item=(what,how,equations,why)=>({what,how,equations,why});
 if(id==='original')return item(
  'Lens begins with an image made of red, green and blue pixel values. The picture above is the background used for your result.',
  [t.source.kind==='builtin'?'The built-in image is drawn directly on a pixel grid.':'Lens resizes a copy of the whole image for its light and edge measurements; it does not crop out part of the image.',
   t.computationResolution?'Transparent input pixels are placed over white. This run preserves the original aspect ratio and caps the measuring grid at the available native detail.':t.analysis?.kind==='feature-resolution'?'This experimental run places transparent pixels over white, preserves the source aspect ratio and caps analysis at native detail. It does not apply the normal minimum-short-side stretch.':'Transparent input pixels are placed over white for those measurements. Very narrow inputs are stretched to keep at least 24 pixels on the short measuring side.'],[],
  [t.analysis?.kind==='feature-resolution'?'This experimental background comes from the original decoded source; all resolution variants use the same output frame.':t.mode==='sam'?'The final background comes from the decoded image; the selected mosaic is placed over it.':'The background shown here comes from the image used for the measurements, enlarged for display.',
   'These views unpack the ingredients of one result. Colors and region lookup are prepared together, so the views are not separate animation frames.']);
 if(id==='mask')return item(
  f.empty?'The applied shape contains no selected pixels.':t.selection.kind==='placeholder'?'This is a temporary circular selection, not a prediction from the object model.':'A point prompt asks the object model for a shape. Blue shows the actual shape applied to this picture.',
  ['A mask is a grid of yes-or-no values: 1 includes a pixel and 0 excludes it.',t.analysis?.kind==='feature-resolution'?`This experiment reprojects the saved binary selection from its ${t.analysis.maskGrid[0]} × ${t.analysis.maskGrid[1]} grid using categorical nearest-cell lookup. It does not predict a finer shape or construct a new placeholder circle.`:t.computationResolution?.selectionBasis?`This new run reprojects the recorded binary selection from ${t.computationResolution.selectionBasis.grid.join(' × ')} cells using nearest-cell lookup. It does not predict additional mask detail.`:t.selection.kind==='placeholder'?'The temporary circle has radius 0.30 times the shorter measuring side.':t.selection.kind==='sam'?'Lens chooses the candidate with the highest model score, resizes its binary mask to the measuring grid, and combines available selections by taking their union.':'With no prompt the mask is empty.',
   'Light and edges are measured over the whole image. The mask then restricts density and painted mosaic pixels.'],['Mᵢ ∈ {0, 1}'],
  [f.empty?'Empty masks make density fall back to equal weights across the image, but no mosaic fill is painted.': 'The middle views focus on the same complete selected shape, including separate pieces. This closer view changes neither the chances nor the points.']);
 if(id==='features')return item(
  feature==='edges'?'Edges measure how quickly light changes between nearby pixels.':'Luminance measures the light represented by each pixel, after correcting the encoded color values.',
  ['First divide each red, green and blue channel by 255 to obtain u between 0 and 1. Convert each channel to linear light with the first formula.',
   'Rₗ, Gₗ and Bₗ are those converted channels. L is their weighted sum; it is not divided by the brightest image pixel.',
   'For edges, Sobel compares the eight neighbors of each pixel, with weights 1 and 2, in horizontal and vertical directions, giving Gₓ and Gᵧ. Their magnitudes are scaled by the strongest edge, with a small safety floor; border edges are zero.'],
  ['linear(u) = u / 12.92 if u ≤ 0.04045; otherwise ((u + 0.055) / 1.055)^2.4','L = 0.2126 Rₗ + 0.7152 Gₗ + 0.0722 Bₗ','G = √(Gₓ² + Gᵧ²); E = G / max(10⁻⁸, max G)'],
  [`Your darkness weight is ${wb} and edge weight is ${we}. The next step uses 1 − L for darkness and E for edges.`, 'The grayscale picture displays these measurements; it is not a reconstruction of the image. Both measurements use the whole image, even with a selection.']);
 if(id==='probability')return item(
  'Each measuring pixel receives a weight, then a share of the chance of choosing a point. The map shows that chance at each location.',
  [`L means luminance and E means edge strength. Your applied weights are wᵦ = ${wb} and wₑ = ${we}. They multiply measurements; they are not percentages of the point count.`,
   f.empty?'Here the empty mask triggers density 1 across the entire image.':`The density weight ρᵢ is computed with the formula, then rounded for storage ${t.selection?'inside the selected mask; outside it the weight is zero':'across the image'}. The small floor keeps eligible density positive.`,
   'The ideal normalization divides each density by the total; Σ means add the weights over the image. Lens stores a rounded running total, the cumulative distribution function (CDF), and selects the first total at least as large as a random number between 0 and 1.',
   'The map uses the intervals between those stored totals. Fᵢ is the running total at pixel i; before the first pixel use 0, and for the last search pixel use 1 to include any rounding remainder.'],
  [f.empty?'Empty-mask fallback: ρᵢ = 1 for every image pixel':'ρᵢ = max(10⁻⁶, wᵦ(1 − Lᵢ) + wₑ Eᵢ)','Ideal model: Pᵢ = ρᵢ / Σⱼρⱼ','Map: Pᵢ = min(1, Fᵢ) − min(1, Fᵢ₋₁)'],
  ['Gold indicates a higher chance per location, not a larger total for a whole colored area. Positive chances range from pale blue through blue to gold; gray has a zero interval. One full-image maximum sets the color scale, including in a closer view.',
   `${relaxed?{
     even:'Relax moved the points after this first placement, toward the unweighted middle of each region, so your final points are spread more evenly than this map alone would give. ',
     density:'Relax moved the points after this first placement, toward the density-weighted center of each region, so your final points follow the density more softly than this map alone would give. ',
     mixed:'Relax moved the points after this first placement. Some moves used the unweighted middle of each region and others its density-weighted center, so your final points follow the density more softly than this map alone would give. ',
    }[settled]:''}There is no separate uniform/background share. Computer rounding can erase tiny intervals or leave a remainder at the final pixel. An exact random value of zero can also select a zero-chance first pixel. These are limitations of the existing sampler.`]);
 if(id==='sites')return item(
  `The dots are the ${n} points in your Lens result, at their current positions.${t.sampledSites?` They began as ${t.sampledSites.x.length} points placed using the previous map${relaxed?'; Relax has since moved them, and Where they started shows the first placement':''}.`:' Their first placement is unavailable in this saved picture.'}`,
  ['For each point, one random value chooses a pixel from the running totals. Two further values place it horizontally and vertically within that pixel.',
   'Choices are made with replacement: a pixel may be chosen more than once. There is no duplicate-removal step or later mask-filtering pass.',
   n<N?`${n} of ${N} points are used in this picture. ${t.animation.kind==='grow'?'Grow gradually uses more points, in the order they were chosen.':'This saved picture uses part of the chosen set; it does not identify Grow as the cause.'}`:'The complete chosen set is used in this picture.'],
  ['Expected points in an area = N × P(area)'],
  ['N is the number of initial choices and P(area) is the sum of their location chances, including the within-pixel placement. The formula describes an average over repeated placements, not a promised count.',
   'The equal-space table ranks every positive-density location by chance before counting points. Both groups cover exactly half of that area; a middle pixel, if needed, is split left/right. The groups may be scattered and can both include blue. Rounded coordinates can land on a boundary; the picture keeps them unchanged.']);
 if(id==='lloyd'){
  // The text describes the move whose lines are drawn; older moves may have used the other average.
  const weighted=moveWeighting(shownMove(t))==='density';
  return item(
  `A Lloyd move finds ${weighted?'a weighted average':'an average'} location within each point’s region. The lines show one calculated move; the dots are the positions used for this picture.`,
  [weighted?'On the measuring grid, each included integer position (x, y) is assigned to its nearest point. The destination is the average of these positions weighted by the sampling density, so places with more density pull harder.':'On the measuring grid, each included integer position (x, y) is assigned to its nearest point. The average of these positions is the destination; this average is not weighted by the sampling density.',
   `${weighted?'In the formula, ρ is the density at a position, the same one behind the chances map. Σρ adds the densities a point owns; Σρx and Σρy add each horizontal and vertical position multiplied by its density.':'In the formula, m is the number of positions owned by a point; Σx and Σy add their horizontal and vertical positions.'} An empty region keeps its point. For selected areas, a search of nearby square rings tries to bring an outside destination back inside; it is bounded and can fail.`,
   'The animation interpolates toward each destination. Lines join the before-position to that calculated destination; they are not a recorded motion path.'],
  [weighted?'destination = (Σρx / Σρ, Σρy / Σρ), when Σρ > 0':'destination = (Σx / m, Σy / m), when m > 0'],
  [`${t.relaxation.count} complete move${t.relaxation.count===1?' has':'s have'} been recorded${t.relaxation.pending?'; a destination set also remains for an unfinished move':''}. ${t.relaxation.pending?'This picture may be between its before-position and destination.':'The lines show the most recent retained move.'}`, weighted?(f.uniform?'Every available place has the same density with these settings, so this weighted average equals the plain one. Repeated moves can make spacing more even.':'Repeated moves smooth the spacing while denser places stay more crowded. The points follow the density more softly than the first placement did: with many points, a smooth density and enough moves, crowding approaches roughly the square root of the density.'):'Repeated moves can make spacing more even. Because the averages are unweighted, they need not preserve the initial image-guided point density.']);
 }
 if(id==='ownership')return item(
  'Each included place is assigned to its nearest point. Borders separate these Voronoi regions.',
  ['For a point at (a, b) and a place at (x, y), squared straight-line (Euclidean) distance is given below. The nearest-point search minimizes that value; an exact tie can belong to either point.',
   'Output pixel centers are mapped into the measuring grid before this comparison. A mask excludes unselected output pixels. Color is read at each point while the lookup for these regions is built.'],
  ['d² = (x − a)² + (y − b)²'],
  [f.triangles?'Low-poly fills these base regions first. Triangles cover parts inside the outline of the point set; the base regions remain elsewhere.': 'The boundaries are between the recorded pixel assignments. They show the actual regions, including their pixel-sized steps.', relaxed&&settled!=='even'?'Density guides where initial points are chosen and how Relax moves them; it does not change the distance rule.':'Density guides where initial points are chosen; it does not change the distance rule.']);
 if(id==='colors'){
  const how=['Each point k reads one red, green and blue color from the measuring image at its current position, rounded down and kept within the image. It does not average the whole region.'];
  const eq=['Cₖ = image(floor(xₖ), floor(yₖ))'];
  if(s.ramp||s.saturate)how.push('Here R, G and B are encoded color channel levels from 0 to 255; l is their weighted brightness signal. These are not the linear-light values used for image features.');
  if(s.ramp){how.push(`The ${s.ramp.length}-color palette chooses neighboring palette colors A and B using l/255. It blends them with fraction u between 0 and 1.`);eq.push('l = 0.299 R + 0.587 G + 0.114 B','C = (1 − u) A + u B');}
  if(s.saturate){how.push(`Saturation ${s.saturate} scales each channel’s difference from the original color’s l.`);if(!s.ramp)eq.push('l = 0.299 R + 0.587 G + 0.114 B');eq.push(`channel′ = l + ${s.saturate} × (channel − l)`);}
  if(s.jitter){how.push(`Each point also has a repeatable brightness offset j. The number h(k) lies between 0 and 1 and is calculated from its point index k, so this offset does not change between animation frames. J = ${s.jitter} channel levels.`);eq.push('j = J(2h(k) − 1); channel′ = channel + j');}
  if(s.ramp||s.saturate||s.jitter)how.push('After these adjustments, channel levels are rounded and limited to the range 0 to 255.');
  else how.push('No palette, saturation or brightness offset changes the sampled region colors in these settings.');
  if(s.edges)how.push(`The final style adds borders of color (${s.edges.color.join(', ')}). At this output size it compares horizontal and vertical neighbors up to ${Math.max(1,Math.round((s.edges.width||1)*Math.max(t.final.width,t.final.height)/512))} pixel${Math.max(1,Math.round((s.edges.width||1)*Math.max(t.final.width,t.final.height)/512))===1?'':'s'} away. Mask edges count as borders; the image frame does not.`);
  return item(f.empty?'Colors are calculated at the points, but the empty selection leaves no regions to paint.':`This view shows the colors assigned to the base Voronoi regions${f.triangles?', before triangle fill':s.edges?', before borders are added':''}.`,how,eq,
   [f.empty?'Colors are calculated but the empty mask keeps all mosaic fill out of the picture.':f.triangles?'The triangle step averages these assigned colors at its three corners. This base-color view is not the final Low-poly fill.':s.triangles?'This setting produced no nonzero-area triangle connections, so the base regions remain.':`${t.style.label} uses ${s.ramp?'a palette blend':s.saturate?'a saturation adjustment':s.jitter?'repeatable brightness variations':'the sampled image colors'}${s.edges?' with borders added afterward':''}.`]);
 }
 if(id==='delaunay')return item(
  'Delaunay triangulation connects the current points. The lines are drawn over the colored result so you can see which triangle corners share a color.',
  ['Conceptually, a Delaunay triangle has no other point inside its circumcircle, the circle through its three corners. Numerical handling can slightly move collinear points; the view uses the positions and connections actually used for painting.',
   'Each triangle is filled with one color: the average of its three assigned corner colors. It is not a smooth color gradient. Degenerate zero-area triangles are not painted.',
   'Triangle fill is restricted to the selected mask, if present. Outside the outline of the point set, the earlier Voronoi fill remains.'],
  ['triangle color = (C₁ + C₂ + C₃) / 3'],
  [`${f.triangles} nonzero-area triangle connection${f.triangles===1?' was':'s were'} calculated. Each C is a red, green or blue channel from a corner point.`,f.empty?'The empty selection hides all mosaic fills, even though triangle connections were calculated.':'Follow the lines to compare neighboring flat triangle colors.']);
 if(id==='region')return item(
  'The mosaic is kept inside the selected shape. The checkerboard shows transparent space in this effect layer.',
  ['At each output pixel center, the same mask decides whether the mosaic is painted. Pixels outside it have zero opacity in the effect layer.',
   'The layer is placed over the original image. With binary opacity α, a painted pixel replaces the background and an unpainted pixel leaves it visible.'],
  ['result = α × mosaic + (1 − α) × background, with α = 0 or 1'],
  ['The formula is the binary-mask compositing rule; a transparent original image can remain transparent outside the effect. Optional point dots and selection rings are added afterward and can extend beyond the mask.']);
 if(id==='final')return item(
  'This is the complete Lens picture, with its chosen colors, shapes and any visible guide markers.',
  [f.empty?'The empty shape kept all mosaic fill out of the image.':f.triangles?'Lens filled the base Voronoi regions, painted the triangle averages, and then added any style borders.':'Lens filled the Voronoi regions with their assigned colors, then added any style borders.',
   t.mode==='sam'?'The effect layer was placed over the image background, followed by any point dots and prompt rings.':'Any optional point dots were drawn over the mosaic.'],[],
  ['This view shows the exact picture displayed by Lens. Return to Lens to explore how a different setting changes your picture.']);
 return item('',[],[],[]);
}
export const mathText=m=>[m.what,...m.how,...m.equations,...m.why].join(' ');

export function inspectionCopy(t,id,{analysis,view,feature='luminance',siteMode='lens',colorMode='styled',advanced=false,population,background='source'}={}){
 const f=contentFacts(t),m=analysis.movement,focused=view.focus!==view.full;
 let note='';
 if(id==='sites')note=!m.available?'This saved picture does not include where the points were first placed.':m.moved?`${m.moved} of ${m.compared} points moved after they were first placed. Where they started joins each first position to its current one; the lines are not motion paths.`:m.countDifferent?`The mosaic uses the first ${t.parameters.activeSeedCount} of the ${t.sampledSites.x.length} points placed. None of them has moved.`:'';
 if(id==='colors')note=analysis.visibleChangedColors?`The style changes ${analysis.visibleChangedColors} region color${analysis.visibleChangedColors===1?'':'s'} visible in the mosaic. Compare the image and style colors.`:analysis.changedColors?'No changed base colors are visible through this selection.':'The sampled and styled region colors are the same in this picture.';
 if(id==='features')note=analysis.featuresDifferent?'Light and edges are different measurements. Very small differences can be hard to see at this scale.':'The light and edge measurements are equal for this image; one view represents both.';
 const captions={original:'The image behind your Lens result',mask:f.empty?'No selected mosaic area':'Blue: the applied selection',features:feature==='edges'?'Stronger edges appear lighter':'Greater luminance appears lighter',probability:'Gold: higher · blue: lower · gray: 0',sites:siteMode==='start'&&t.sampledSites?'Faint: where they started · lines: to where they are now':`Your Lens points · ${background==='probability'?'chances map':'your image'}`,lloyd:'Lines: a calculated move · dots: positions used',ownership:f.empty?'No mosaic regions · dots: positions used':f.triangles?'Base Voronoi borders, before triangle fill':'Borders between nearest-point regions',colors:f.empty?'No mosaic color is painted':colorMode==='source'?'Image colors read at point locations':f.triangles?'Base region colors, before triangle fill':f.style.edges?'Assigned region colors, before borders':'Colors assigned to nearest-point regions',delaunay:'Actual triangle connections over your colored result',region:'The mosaic layer · checkerboard: transparent',final:'Your complete Lens picture'};
 let focus='';
 if(focused){
  if(id==='features')focus='Both measurements use the whole image. This closer view shows the selection.';
  else if(id==='probability')focus='The closer view keeps the same chances and color scale.';
  else if(id==='sites'){
   const current=siteMode!=='start'||!t.sampledSites,count=current?population.active:population.sampled,visible=current?population.activeVisible:population.sampledVisible;
   focus=count!==null&&visible<count?`${visible} of ${count} ${current?'Lens points':'starting points'} are inside this closer view.`:'The same selected area stays in view through the middle steps.';
  }else focus='The same selected area stays in view through the middle steps.';
 }
 return {note,caption:captions[id],focus};
}
