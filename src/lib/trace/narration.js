import { equationSpeech, spokenProse } from './math-speech.js';

export const NARRATION_PAUSES = Object.freeze({ introduction: 450, section: 320, closing: 500 });
const smallNumbers = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
export function spokenCount(value) {
  if (Number.isInteger(value) && value >= 0 && value < 20) return smallNumbers[value];
  if (Number.isInteger(value) && value >= 20 && value < 100) {
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    return `${tens[Math.floor(value / 10)]}${value % 10 ? `-${smallNumbers[value % 10]}` : ''}`;
  }
  return String(value);
}
const sentence = text => {
  const prose = spokenProse(text).replace(/\s*&\s*/g, ' and ').replace(/\s*·\s*/g, '. ').replace(/\s*=\s*/g, ' is ');
  return !prose || /[.!?]$/.test(prose) ? prose : `${prose}.`;
};
const sentences = text => sentence(text).match(/.+?(?:[.!?](?=\s|$)|$)/g)?.map(s => s.trim()) || [];

// These are navigation bridges, selected only after resolving the real next step.
// The mathematical explanation itself always comes from the current content model.
function closingFor(next) {
  if (!next) return "You've reached the end of this tutorial. You can revisit any step, or return to Lens to explore another image or style.";
  const transitions = {
    mask: "When you're ready, select Next to look more closely at the selection used for this result.",
    features: 'Select Next to explore the light and edge measurements of your image.',
    probability: "With those measurements in mind, select Next to read the chances for choosing points.",
    sites: "Now select Next to examine the points in your result, and how they relate to these chances.",
    lloyd: "When you're ready, select Next to look at a recorded settling move.",
    ownership: 'Select Next to see the nearest-point regions in this result.',
    colors: "Next, we'll explore the colors assigned to the regions. Select Next when you're ready.",
    delaunay: 'Select Next to explore the triangle connections recorded for this style.',
    region: "To see the effect layer on its own, select Next to explore the selected effect.",
    final: "You're ready to see the complete picture. Select Next to view your result.",
  };
  return transitions[next.id] || `When you're ready, select Next to explore ${next.label || next.title}.`;
}

/** Pure narration plan: no DOM extraction, trace mutation, or assumed pipeline length. */
export function narration(model, detailed = false) {
  const { steps, index } = model;
  if (!Array.isArray(steps) || !Number.isInteger(index) || !steps[index]) throw new TypeError('Narration requires the current Tutorial step list and index.');
  const current = steps[index], next = steps[index + 1];
  const introduction = `You're on step ${spokenCount(index + 1)} of ${spokenCount(steps.length)}: ${current.label || current.title}.`;
  const seen = new Set();
  function unique(text) {
    return sentences(text).filter(part => {
      const key = part.toLocaleLowerCase('en').replace(/[.!?]$/, '');
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).join(' ');
  }
  const explanationSegments = [];
  const add = text => { const clean = unique(text); if (clean) explanationSegments.push(clean); };
  if (detailed) {
    add("Let's look more closely at the mathematics behind this view.");
    add(model.mathIntro);
    for (const paragraph of model.math?.how || []) add(paragraph);
    if (model.math?.equations?.length) {
      add('Here is how to read the calculation.');
      for (const equation of model.math.equations) add(equationSpeech(equation));
    }
    if (model.math?.why?.length) {
      add('Here is what that means for your image.');
      for (const paragraph of model.math.why) add(paragraph);
    }
  } else {
    add(model.explanation);
    // Values that describe navigation or UI labels are not a second audio script.
    // Numeric presentation values carry relevant recorded counts (Grow, Lloyd, triangles).
    if (/\d/.test(model.value || '')) add(model.value);
  }
  if (model.focus) add(model.focus);
  if (model.overlayDescription) add(model.overlayDescription);
  const takeaway = ['original', 'final'].includes(current.id) ? '' : unique(model.insight);
  const closing = sentence(closingFor(next));
  const segments = [{ kind: 'introduction', text: sentence(introduction), pauseAfterMs: NARRATION_PAUSES.introduction }];
  for (const text of explanationSegments) segments.push({ kind: 'explanation', text, pauseAfterMs: NARRATION_PAUSES.section });
  if (takeaway) segments.push({ kind: 'takeaway', text: `The key idea is this. ${takeaway}`, pauseAfterMs: NARRATION_PAUSES.section });
  segments[segments.length - 1].pauseAfterMs = NARRATION_PAUSES.closing;
  segments.push({ kind: 'closing', text: closing, pauseAfterMs: 0 });
  return { introduction: segments[0].text, explanationSegments, takeaway, closing, segments };
}
export const narrationText = plan => plan.segments.map(segment => segment.text).join('\n\n');
