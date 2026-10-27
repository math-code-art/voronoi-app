// Style presets shown above the sliders. Each one sets the sampling parameters, a render
// style (see src/lib/voronoi/styles.js), and how the mosaic animates in.
// Adding a preset is one entry here; both demos pick it up.

// Canvas pixels can't read CSS variables, so the palette colours are repeated here as RGB.
// They follow the UCLA tokens in src/styles/global.css.
const LEAD = [24, 26, 34];
const GROUT = [239, 233, 220];
const WAX = [92, 58, 0];
// Dark amber -> UCLA darkest gold -> UCLA gold -> pale honey.
const HONEY = [[59, 35, 0], [184, 122, 0], [255, 184, 28], [255, 209, 0], [255, 236, 150]];

export const PRESETS = [
  {
    id: 'mosaic', label: 'Mosaic', hint: 'Flat cells in the photo’s own colours.',
    params: { wb: 0.6, we: 0.4, N: 500 }, style: null, intro: 'grow',
  },
  {
    id: 'glass', label: 'Stained glass', hint: 'Bold colour held in dark lead lines.',
    params: { wb: 0.5, we: 0.5, N: 350 }, style: { saturate: 1.35, edges: { color: LEAD, width: 1 } }, intro: 'grow',
  },
  {
    id: 'tiles', label: 'Tiles', hint: 'Hand-set tiles with grout between them.',
    params: { wb: 0.6, we: 0.4, N: 600 }, style: { jitter: 14, edges: { color: GROUT, width: 2 } }, intro: 'grow',
  },
  {
    id: 'lowpoly', label: 'Low-poly', hint: 'Connect neighbouring seeds into triangles (the Delaunay triangulation).',
    params: { wb: 0.4, we: 0.6, N: 400 }, style: { triangles: true }, intro: 'grow',
  },
  {
    id: 'honeycomb', label: 'Honeycomb', hint: 'Relax until every cell is even — like a beehive.',
    params: { wb: 0.3, we: 0.2, N: 300 }, style: { ramp: HONEY, edges: { color: WAX, width: 1 } }, intro: 'breathe',
  },
];

export const presetById = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];
