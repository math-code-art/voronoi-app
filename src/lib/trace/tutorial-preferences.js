// Reading preference belongs to this tab, independently of a result or step.
const key = 'vorolens-tutorial-preferences';
let remembered;
export function readMathPreference(legacy) {
  if (remembered !== undefined) return remembered;
  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    if (typeof value?.mathExpanded === 'boolean') return remembered = value.mathExpanded;
  } catch { /* Restricted storage still permits in-memory navigation. */ }
  if (typeof legacy === 'boolean') { saveMathPreference(legacy); return remembered; }
  return false;
}
export function saveMathPreference(mathExpanded) {
  remembered = !!mathExpanded;
  try { sessionStorage.setItem(key, JSON.stringify({ mathExpanded: remembered })); } catch { /* Memory fallback. */ }
}
export function hasMathContent(math) {
  return !!(math?.what || [math?.how, math?.equations, math?.why].some(values => values?.some(Boolean)));
}
