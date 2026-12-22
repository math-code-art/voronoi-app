import { recordedTriangleCount } from './steps.js';
import { placementEvidence, placementCopy } from './placement-evidence.js';
import { sitePopulation } from './exhibition-view.js';
import { relaxationStyle, moveWeighting, shownMove } from './sampling-inspection.js';
// What Relax did to the points in this result, depending on whether its averages followed the density.
export const relaxedInsight=t=>({
  even:'Relax moved each point toward the middle of its cell, so the spacing is more even than the first placement.',
  density:'Relax moved each point toward the middle of its cell, leaning toward places with more chance. The points follow the map more softly than the first placement.',
  mixed:'Relax moved each point toward the middle of its cell. Some of those moves leaned toward places with more chance, and some did not.',
}[relaxationStyle(t)]);
// Primary visitor copy. Formulas and provenance live in the optional math section.
export function stepPresentation(step,t,feature='luminance',inspection={}){
  const p=inspection.population??sitePopulation(t),empty=t.selection&&!t.selection.mask.some(Boolean);
  const evidence=inspection.evidence??(['probability','sites'].includes(step.id)?placementEvidence(t):null),copy=evidence?placementCopy(evidence):null;
  const content={
    original:['Image','Your image is the starting point.','Next, we look for clues in its light and edges.'],
    mask:['Selection','This is where your effect will appear.',empty?'No selection is applied.':'The closer view keeps the whole selected shape in sight.'],
    features:['Light & edges',feature==='edges'?'Edges mark places where light changes quickly.':'Lighter shades show brighter parts of the image.','Both measurements were made across the whole image.'],
    probability:['Chances',empty?'Every location has the same chance.':copy?.blue??'','Next, see the points chosen using these chances.'],
    sites:['Points',p.moved?relaxedInsight(t):'The chances guide each placement; they do not fix the spacing.',p.inactive>0?`${p.active} of the ${p.sampled} points are being used ${p.cause==='grow'?'while the picture grows':'in this saved picture'}.`:''],
    lloyd:['Settling',moveWeighting(shownMove(t))==='density'?'Averaging the region’s locations, with more weight where the chance is higher, suggests a new position.':'Averaging the region’s locations suggests a new position.',`${t.relaxation.count} completed settling step${t.relaxation.count===1?'':'s'}${t.relaxation.pending?' · an unfinished move is also recorded':''}`],
    ownership:['Regions','Nearer points win the places around them.','The borders separate the regions used for the base mosaic.'],
    colors:['Color','A point’s location chooses its starting image color.','This is the color assigned to each base region.'],
    delaunay:['Triangles','Each triangle has one average corner color.',`${recordedTriangleCount(t)} triangle connections calculated.`],
    region:['Selected effect','Transparent space lets the rest of your image show through.','The complete image returns in the final step.'],
    final:['Result','Your own image, transformed by these choices.','Return to Lens to try another image or style.'],
  };
  const [label,insight,value]=content[step.id]??[step.title,'',''];return {label,insight,value};
}
