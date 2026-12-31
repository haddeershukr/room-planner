/** Pure 2D geometry. No rendering library, no pixels. Polygons are convex, in order. */
export interface Point { x: number; y: number }
export type Polygon = readonly Point[];
export interface Bounds { minX: number; minY: number; maxX: number; maxY: number }

/** Touching edges are not a collision; rounding noise below this many cm is ignored. */
export const EPSILON = 0.05;

export function rotatePoint(p: Point, degrees: number): Point {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

export function boundsOf(poly: Polygon): Bounds {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of poly) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

/** A rectangle given in an item's local axes, placed in the room with the item's position and rotation. */
export function placedRect(cx: number, cy: number, rotation: number, b: Bounds): Polygon {
  return [
    { x: b.minX, y: b.minY }, { x: b.maxX, y: b.minY }, { x: b.maxX, y: b.maxY }, { x: b.minX, y: b.maxY },
  ].map((p) => {
    const r = rotatePoint(p, rotation);
    return { x: r.x + cx, y: r.y + cy };
  });
}

function project(poly: Polygon, nx: number, ny: number): [number, number] {
  let min = Infinity, max = -Infinity;
  for (const p of poly) {
    const d = p.x * nx + p.y * ny;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return [min, max];
}

/**
 * Separating Axis Theorem: how deep two convex polygons overlap, in cm. 0 when apart or only touching.
 * Works at any rotation, unlike a bounding-box check.
 */
export function penetration(a: Polygon, b: Polygon): number {
  let least = Infinity;
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]!;
      const q = poly[(i + 1) % poly.length]!;
      const ex = q.x - p.x, ey = q.y - p.y;
      const len = Math.hypot(ex, ey);
      if (len < 1e-9) continue;
      const [a0, a1] = project(a, -ey / len, ex / len);
      const [b0, b1] = project(b, -ey / len, ex / len);
      const overlap = Math.min(a1, b1) - Math.max(a0, b0);
      if (overlap <= EPSILON) return 0;
      least = Math.min(least, overlap);
    }
  }
  return Number.isFinite(least) ? least : 0;
}

export function overlaps(a: Polygon, b: Polygon): boolean {
  return penetration(a, b) > 0;
}

export function containsPoint(poly: Polygon, pt: Point): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const cross = (q.x - p.x) * (pt.y - p.y) - (q.y - p.y) * (pt.x - p.x);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cross);
    else if (Math.sign(cross) !== sign) return false;
  }
  return true;
}

/** Part of a convex polygon inside an axis-aligned box (Sutherland–Hodgman). */
export function clipToBounds(poly: Polygon, b: Bounds): Point[] {
  const planes: Array<(p: Point) => number> = [
    (p) => p.x - b.minX, (p) => b.maxX - p.x, (p) => p.y - b.minY, (p) => b.maxY - p.y,
  ];
  let out: Point[] = [...poly];
  for (const inside of planes) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i]!;
      const prev = input[(i + input.length - 1) % input.length]!;
      const dc = inside(cur), dp = inside(prev);
      if ((dc >= 0) !== (dp >= 0)) {
        const t = dp / (dp - dc);
        out.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
      }
      if (dc >= 0) out.push(cur);
    }
  }
  return out;
}
