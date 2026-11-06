// Display only: one maximum for the full recorded distribution, even in a crop.
export function chanceMaximum(probabilities) {
  let maximum = 0;
  for (const value of probabilities) maximum = Math.max(maximum, value);
  return maximum || 1;
}
export function chanceColor(probability, maximum) {
  if (probability === 0) return [221, 225, 228];
  const v = Math.max(0, Math.min(1, probability / maximum));
  return v < .5
    ? [218 - 358 * v, 235 - 238 * v, 254 - 160 * v]
    : [39 + 432 * (v - .5), 116 + 186 * (v - .5), 174 - 348 * (v - .5)];
}
