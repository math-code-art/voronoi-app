// Card copy for the Lens guided tour.
// Each step points at elements tagged data-tour="<target>" inside the active demo panel.
// Several elements may share a target; the spotlight then covers all of them.
// A step whose target isn't on screen is skipped.

// Said wherever a visitor hands over a photo or takes one away. Saved results stay on the
// device too (footer: Saved data), so the copy says "never leaves", not "never stored".
export const PRIVACY = 'Your photo never leaves this device; nothing is uploaded.';
const SAVED_LOCALLY = 'It saves to your device and isn’t sent anywhere.';

export const ADAPTIVE_STEPS = [
  {
    target: 'upload',
    title: 'Use your own photo',
    body: `Start with this picture, or upload your own. ${PRIVACY} Clear, well-lit photos with one subject work best.`,
  },
  {
    target: 'style',
    title: 'Pick a style',
    body: 'Each style turns the same points into a different look.',
  },
  {
    target: 'mosaic',
    title: 'Your mosaic',
    body: 'Every cell takes the color of its point. Detailed areas get more, smaller cells. Switch to Original or Density to compare.',
  },
  {
    target: 'advanced',
    title: 'More controls (optional)',
    body: 'Open this to grow, relax or breathe the mosaic, or to change how many points it uses and what they follow.',
  },
  {
    target: 'download',
    title: 'Save it, then see how it works',
    body: `Download your mosaic. ${SAVED_LOCALLY} Then open the Tutorial to see each step of how it was made.`,
  },
];

export const SAM_STEPS = [
  {
    target: 'upload',
    title: 'Upload a photo',
    body: `Use your own photo or pick a sample. ${PRIVACY} Clear, well-lit photos with one object are easiest to select.`,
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
    body: `Download the picture with your selected objects as a mosaic. ${SAVED_LOCALLY}`,
  },
];

export const TOURS = { adaptive: ADAPTIVE_STEPS, sam: SAM_STEPS };
