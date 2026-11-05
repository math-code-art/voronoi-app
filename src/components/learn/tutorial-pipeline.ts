/** Teaching-only implementation. The demo's private functions are intentionally untouched.
 * Same feature/density/site-color conventions as VoronoiMosaicDemo.astro.
 * Exact clipped polygons replace its raster nearest-site search for crisp diagrams.
 */
export type Point = { x: number; y: number };
export type Cell = { site: Point; polygon: Point[] };

export function partition(sites: Point[], width: number, height: number): Cell[] {
  return sites.map((site, index) => {
    let polygon = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
    for (let j = 0; j < sites.length && polygon.length; j++) {
      if (j === index) continue;
      const other = sites[j];
      // Keep the half-plane closer to this site: a*x + b*y <= c.
      const a = other.x - site.x, b = other.y - site.y;
      const c = (other.x ** 2 + other.y ** 2 - site.x ** 2 - site.y ** 2) / 2;
      const clipped: Point[] = [];
      for (let k = 0; k < polygon.length; k++) {
        const start = polygon[k], end = polygon[(k + 1) % polygon.length];
        const ds = a * start.x + b * start.y - c, de = a * end.x + b * end.y - c;
        if (ds <= 0) clipped.push(start);
        if ((ds <= 0) !== (de <= 0)) {
          const t = ds / (ds - de);
          clipped.push({ x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y) });
        }
      }
      polygon = clipped;
    }
    return { site, polygon };
  });
}

export function centroid(cell: Cell): Point {
  let area = 0, x = 0, y = 0;
  const p = cell.polygon;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], cross = a.x * b.y - b.x * a.y;
    area += cross; x += (a.x + b.x) * cross; y += (a.y + b.y) * cross;
  }
  return Math.abs(area) < 1e-9 ? cell.site : { x: x / (3 * area), y: y / (3 * area) };
}

export function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width; element.height = height;
  return element;
}

export function trace(ctx: CanvasRenderingContext2D, polygon: Point[]) {
  ctx.beginPath();
  polygon.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
}

export function createProcess(image: HTMLImageElement, colors: { blue: number[]; low: number[]; gold: number[]; ink: string; paper: string; border: string }) {
  const width = 220, height = Math.round(width * image.naturalHeight / image.naturalWidth);
  const source = canvas(width, height), ctx = source.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, width, height);
  const rgb = ctx.getImageData(0, 0, width, height).data, size = width * height;
  const luminance = new Float32Array(size), edges = new Float32Array(size), density = new Float32Array(size);
  const linear = (v: number) => { const u = v / 255; return u <= .04045 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4; };
  for (let i = 0; i < size; i++) luminance[i] = .2126 * linear(rgb[i * 4]) + .7152 * linear(rgb[i * 4 + 1]) + .0722 * linear(rgb[i * 4 + 2]);
  let maxEdge = 1e-8;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x;
    const gx = -luminance[i-width-1] - 2*luminance[i-1] - luminance[i+width-1] + luminance[i-width+1] + 2*luminance[i+1] + luminance[i+width+1];
    const gy = -luminance[i-width-1] - 2*luminance[i-width] - luminance[i-width+1] + luminance[i+width-1] + 2*luminance[i+width] + luminance[i+width+1];
    edges[i] = Math.hypot(gx, gy); maxEdge = Math.max(maxEdge, edges[i]);
  }
  let total = 0, maximum = 0;
  const cumulative = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    edges[i] /= maxEdge;
    density[i] = Math.max(1e-6, .6 * (1 - luminance[i]) + .4 * edges[i]);
    total += density[i]; cumulative[i] = total; maximum = Math.max(maximum, density[i]);
  }
  // Repeatable weighted draws, not decorative random markers. Reused in every stage.
  let state = 1731;
  const random = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  const sites = Array.from({ length: 320 }, () => {
    const draw = random() * total;
    let lo = 0, hi = size - 1;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (cumulative[mid] < draw) lo = mid + 1; else hi = mid; }
    return { x: lo % width + random(), y: Math.floor(lo / width) + random() };
  });
  const cells = partition(sites, width, height);
  const frames = Array.from({ length: 5 }, () => canvas(width * 3, height * 3));
  const contexts = frames.map(frame => { const c = frame.getContext('2d')!; c.scale(3, 3); return c; });
  contexts[0].drawImage(image, 0, 0, width, height);
  const densityImage = ctx.createImageData(width, height);
  for (let i = 0; i < size; i++) {
    const v = density[i] / maximum, t = v < .5 ? v * 2 : (v - .5) * 2;
    const from = v < .5 ? colors.low : colors.blue, to = v < .5 ? colors.blue : colors.gold;
    for (let k = 0; k < 3; k++) densityImage.data[i * 4 + k] = Math.round(from[k] + t * (to[k] - from[k]));
    densityImage.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(densityImage, 0, 0);
  contexts[1].drawImage(source, 0, 0);
  contexts[2].drawImage(image, 0, 0, width, height);
  contexts[2].fillStyle = colors.paper; contexts[2].globalAlpha = .38;
  contexts[2].fillRect(0, 0, width, height); contexts[2].globalAlpha = 1;
  contexts[3].fillStyle = colors.paper; contexts[3].fillRect(0, 0, width, height);
  for (const cell of cells) {
    trace(contexts[3], cell.polygon); contexts[3].strokeStyle = colors.border; contexts[3].lineWidth = .3; contexts[3].stroke();
    const i = (Math.floor(cell.site.y) * width + Math.floor(cell.site.x)) * 4;
    contexts[4].fillStyle = `rgb(${rgb[i]},${rgb[i+1]},${rgb[i+2]})`;
    trace(contexts[4], cell.polygon); contexts[4].fill();
    // Same-color hairline prevents transparent seams from polygon antialiasing.
    contexts[4].strokeStyle = contexts[4].fillStyle; contexts[4].lineWidth = .15; contexts[4].stroke();
  }
  for (const stage of [2, 3]) for (const p of sites) {
    const c = contexts[stage]; c.beginPath(); c.arc(p.x, p.y, .9, 0, Math.PI * 2);
    c.fillStyle = colors.ink; c.fill(); c.strokeStyle = colors.paper; c.lineWidth = .35; c.stroke();
  }
  return frames;
}
