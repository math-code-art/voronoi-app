/** Reviewed against education.js and the Lens equations. Original notation stays visible. */
const equations = new Map([
  ['Mᵢ ∈ {0, 1}', 'The mask at pixel i is either zero, excluded, or one, included.'],
  ['linear(u) = u / 12.92 if u ≤ 0.04045; otherwise ((u + 0.055) / 1.055)^2.4', 'Convert an s RGB channel u to linear light. If u is at most 0.04045, divide it by 12.92. Otherwise add 0.055, divide by 1.055, and raise the result to the power 2.4.'],
  ['L = 0.2126 Rₗ + 0.7152 Gₗ + 0.0722 Bₗ', 'Luminance L is 0.2126 times linear red, plus 0.7152 times linear green, plus 0.0722 times linear blue.'],
  ['G = √(Gₓ² + Gᵧ²); E = G / max(10⁻⁸, max G)', 'The gradient magnitude G is the square root of the sum of the squared horizontal and vertical gradients. The edge value E divides G by the larger of ten to the minus eight and the largest gradient magnitude in the image.'],
  ['Empty-mask fallback: ρᵢ = 1 for every image pixel', 'For the empty mask fallback, the weight rho at every image pixel is one.'],
  ['ρᵢ = max(10⁻⁶, wᵦ(1 − Lᵢ) + wₑ Eᵢ)', 'The weight rho at pixel i is the larger of one millionth and this weighted sum: brightness weight times one minus luminance, plus edge weight times the edge value.'],
  ['Ideal model: Pᵢ = ρᵢ / Σⱼρⱼ', 'In the ideal model, the probability at pixel i is its weight divided by the sum of all pixel weights.'],
  ['Map: Pᵢ = min(1, Fᵢ) − min(1, Fᵢ₋₁)', 'The map uses the difference between consecutive recorded cumulative totals, each capped at one. This is the current total F at pixel i, capped at one, minus the previous total, capped at one.'],
  ['Expected points in an area = N × P(area)', 'The expected number of points in an area is the number of initial choices N multiplied by the total probability of that area.'],
  ['destination = (Σx / m, Σy / m), when m > 0', 'For a cell owning m grid pixels, with m greater than zero, the destination is the mean x coordinate and the mean y coordinate of those pixels.'],
  ['destination = (Σρx / Σρ, Σρy / Σρ), when Σρ > 0', 'For a cell whose densities rho add up to more than zero, the destination is a weighted average. For the x coordinate, multiply the x coordinate of each pixel by its density, add the results, and divide by the sum of the densities. Do the same for the y coordinate.'],
  ['d² = (x − a)² + (y − b)²', 'Squared distance is x minus a, squared, plus y minus b, squared. Compare a pixel at x, y with a site at a, b.'],
  ['Cₖ = image(floor(xₖ), floor(yₖ))', 'The base color of site k is the image color at its x and y coordinates, each rounded down to an integer pixel coordinate.'],
  ['l = 0.299 R + 0.587 G + 0.114 B', 'The color brightness reference, lowercase l, is 0.299 times red plus 0.587 times green plus 0.114 times blue.'],
  ['C = (1 − u) A + u B', 'The color C blends endpoint colors A and B: one minus u times A, plus u times B.'],
  ['j = J(2h(k) − 1); channel′ = channel + j', 'The color offset j is jitter strength J times the quantity two times the deterministic hash of site k, minus one. Add that same offset to the color channel.'],
  ['triangle color = (C₁ + C₂ + C₃) / 3', 'The triangle color is the average of its three site colors, computed for each color channel.'],
  ['result = α × mosaic + (1 − α) × background, with α = 0 or 1', 'The result is alpha times the mosaic plus one minus alpha times the background. Alpha is zero or one, choosing the background or the mosaic.'],
]);
export function equationSpeech(expression) {
  if (equations.has(expression)) return equations.get(expression);
  const saturation = /^channel′ = l \+ ([\d.e+-]+) × \(channel − l\)$/.exec(expression);
  if (saturation && Number.isFinite(Number(saturation[1]))) return `The adjusted channel is the color brightness reference, lowercase l, plus ${saturation[1]} times the difference between the original channel and that reference.`;
  return 'The spoken interpretation of this expression requires review. The original expression is available on screen.';
}

/** Prose normalization only. Equations always use the explicit interpretations above. */
export function spokenProse(value) {
  return String(value || '').replace(/Rₗ/g, 'linear red').replace(/Gₗ/g, 'linear green').replace(/Bₗ/g, 'linear blue')
    .replace(/Gₓ/g, 'horizontal gradient').replace(/Gᵧ/g, 'vertical gradient')
    .replace(/Σρx/g, 'sum of density times x').replace(/Σρy/g, 'sum of density times y').replace(/Σρ/g, 'sum of densities')
    .replace(/Σx/g, 'sum of x coordinates').replace(/Σy/g, 'sum of y coordinates')
    .replace(/P\(area\)/g, 'probability of the area').replace(/1 − L/g, 'one minus luminance')
    .replace(/wᵦ|w_b/g, 'brightness weight').replace(/wₑ|w_e/g, 'edge weight')
    .replace(/ρᵢ/g, 'weight at pixel i').replace(/ρ/g, 'rho').replace(/Pᵢ/g, 'probability at pixel i')
    .replace(/Fᵢ₋₁/g, 'previous cumulative total').replace(/Fᵢ/g, 'current cumulative total')
    .replace(/α/g, 'alpha').replace(/Σ/g, 'sum of ').replace(/×/g, ' times ').replace(/≈/g, 'approximately ')
    .replace(/≤/g, ' at most ').replace(/≥/g, ' at least ').replace(/→/g, ' to ').replace(/−/g, ' minus ')
    .replace(/\bN\b/g, 'number of points').replace(/\bCDF\b/g, 'cumulative distribution')
    .replace(/\bRGB\b/g, 'red, green, and blue').replace(/\bSAM\b/g, 'Segment Anything')
    .replace(/\s+/g, ' ').trim();
}
