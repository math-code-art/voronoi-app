// Card copy for the Lens guided tour (docs/PLAN.md §3).
// Each step points at elements tagged data-tour="<target>" inside the active demo panel.
// Several elements may share a target; the spotlight then covers all of them.
// A step whose target isn't on screen is skipped.

export const ADAPTIVE_STEPS = [
  {
    target: 'upload',
    title: 'Upload a photo',
    body: 'Start with your own photo, or try the sample. Photos with one clear subject and good lighting work best; very dark or very busy photos give muddier mosaics.',
  },
  {
    target: 'style',
    title: 'Pick a style',
    body: 'Each style turns the same points into a different look.',
  },
  {
    target: 'mosaic',
    title: 'Your mosaic',
    body: 'Every cell takes the colour of its point. Detailed areas get more, smaller cells.',
  },
  {
    target: 'motion',
    title: 'Bring it to life',
    body: 'Grow builds it point by point. Relax evens the cells out. Breathe keeps relaxing.',
  },
  {
    target: 'advanced',
    title: 'Fine-tune (optional)',
    body: 'Change how much darkness and edges matter, and how many points to use.',
  },
  {
    target: 'download',
    title: 'Save it, then see how it works',
    body: 'Download your mosaic, or open the Tutorial to see each step of how it was made.',
  },
];

export const SAM_STEPS = [
  {
    target: 'upload',
    title: 'Upload a photo',
    body: 'Use your own photo or pick a sample. A photo with one clear object and good lighting is easiest to select.',
  },
  {
    target: 'mosaic',
    title: 'Click an object',
    body: 'Click anything in the picture to select it. Only that object turns into a mosaic; the rest stays a photo.',
  },
  {
    target: 'multi',
    title: 'Select multiple',
    body: 'Turn this on to add more objects, one click each.',
  },
  {
    target: 'clear',
    title: 'Clear selection',
    body: 'Start over with nothing selected.',
  },
  {
    target: 'download',
    title: 'Save your mosaic',
    body: 'Download the picture with your selected objects as a mosaic.',
  },
];

export const TOURS = { adaptive: ADAPTIVE_STEPS, sam: SAM_STEPS };
