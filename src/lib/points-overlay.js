// The one point overlay. Lens "Show points" and the Tutorial points step both call
// this, so a visitor sees the same dots, drawn the same way, in both places.
export const POINT_STYLE = Object.freeze({ radius: 1.7, color: 'rgba(20,20,25,0.75)' });

/**
 * Draw the first `n` points of `xs`/`ys` (working-grid coordinates) onto `ctx`,
 * scaled into the canvas frame by `scaleX`/`scaleY`.
 * Options: `radius` and `color` override the Lens style (used only for the
 * Tutorial's faint "Where they started" dots).
 */
export function drawPoints(ctx, xs, ys, n, scaleX = 1, scaleY = 1, options = {}) {
  const radius = options.radius ?? POINT_STYLE.radius;
  ctx.fillStyle = options.color ?? POINT_STYLE.color;
  const count = Math.min(n, xs.length, ys.length);
  for (let k = 0; k < count; k++) {
    ctx.beginPath();
    ctx.arc(xs[k] * scaleX, ys[k] * scaleY, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
