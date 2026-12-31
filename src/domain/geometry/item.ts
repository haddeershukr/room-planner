import type { FurnitureItem, Room } from '../models/project';
import { type Bounds, type Polygon, boundsOf, clipToBounds, containsPoint, placedRect } from './polygon';

export type Side = 'front' | 'back' | 'left' | 'right';
type Placed = Pick<FurnitureItem, 'x' | 'y' | 'width' | 'depth' | 'rotation'>;

export function normalizeRotation(deg: number): number {
  const r = ((deg % 360) + 360) % 360;
  return Math.abs(r - 360) < 1e-9 ? 0 : Math.round(r * 100) / 100;
}

/** The item's real footprint on the floor, rotation included. */
export function footprint(item: Placed): Polygon {
  const w = item.width / 2, d = item.depth / 2;
  return placedRect(item.x, item.y, item.rotation, { minX: -w, maxX: w, minY: -d, maxY: d });
}

/** Length of the side the strip runs along. */
export function sideLength(item: Pick<FurnitureItem, 'width' | 'depth'>, side: Side): number {
  return side === 'front' || side === 'back' ? item.width : item.depth;
}

/**
 * The free strip an item needs next to one side. Never part of the physical footprint.
 * `span` limits it to part of the side, in cm from the side's start.
 */
export function clearanceStrip(item: Placed, side: Side, amount: number, span?: { from: number; to: number }): Polygon {
  const w = item.width / 2, d = item.depth / 2;
  const half = sideLength(item, side) / 2;
  const a = (span?.from ?? 0) - half, b = (span?.to ?? half * 2) - half;
  const local: Record<Side, Bounds> = {
    front: { minX: a, maxX: b, minY: d, maxY: d + amount },
    back: { minX: a, maxX: b, minY: -d - amount, maxY: -d },
    left: { minX: -w - amount, maxX: -w, minY: a, maxY: b },
    right: { minX: w, maxX: w + amount, minY: a, maxY: b },
  };
  return placedRect(item.x, item.y, item.rotation, local[side]);
}

export function roomBounds(room: Room): Bounds {
  return { minX: 0, minY: 0, maxX: room.width, maxY: room.length };
}

/** How far a polygon sticks out of the room, in cm, on its worst side. */
export function overshoot(poly: Polygon, room: Room): number {
  const b = boundsOf(poly);
  return Math.max(0, -b.minX, -b.minY, b.maxX - room.width, b.maxY - room.length);
}

/** Tallest surface a lamp or monitor may be put on. */
const MAX_SURFACE_HEIGHT = 125;

/** Height of the underside of an item: things placed on a desk rise to the desk's top by themselves. */
export function restingHeight(item: FurnitureItem, items: readonly FurnitureItem[]): number {
  if (item.placement === 'wall') return item.elevation;
  if (item.placement !== 'surface') return 0;
  let top = 0;
  for (const other of items) {
    if (other.id === item.id || other.placement !== 'floor' || other.category === 'chair' || other.category === 'mirror') continue;
    const surface = surfaceHeight(other);
    if (surface <= MAX_SURFACE_HEIGHT && surface > top && containsPoint(footprint(other), item)) top = surface;
  }
  return top;
}

/** Height where things rest on a piece. A dressing table's own height includes its mirror; a bed's its headboard. */
export function surfaceHeight(item: Pick<FurnitureItem, 'kind' | 'height'>): number {
  if (item.kind === 'vanity') return Math.min(75, item.height);
  if (item.kind.startsWith('bed')) return Math.min(55, item.height);
  return item.height;
}

export type Direction = 'left' | 'right' | 'up' | 'down';
export type Gaps = Record<Direction, number>;
/** `at` is where along that side the nearest obstacle is, so a drawn measurement ends on the thing it measures. */
export type GapDetails = Record<Direction, { cm: number; at: number }>;

/** Straight-line free space from an item's extents to the first obstacle, in the four room directions. */
export function gapDetails(item: FurnitureItem, items: readonly FurnitureItem[], room: Room): GapDetails {
  const b = boundsOf(footprint(item));
  const mx = (b.minX + b.maxX) / 2, my = (b.minY + b.maxY) / 2;
  const gaps: GapDetails = {
    left: { cm: b.minX, at: my }, right: { cm: room.width - b.maxX, at: my },
    up: { cm: b.minY, at: mx }, down: { cm: room.length - b.maxY, at: mx },
  };
  // Shave the strip a little so something merely touching along an edge does not count.
  const inset = Math.min(1, (b.maxX - b.minX) / 4, (b.maxY - b.minY) / 4);
  const strips: Record<Direction, Bounds> = {
    left: { minX: 0, maxX: b.minX, minY: b.minY + inset, maxY: b.maxY - inset },
    right: { minX: b.maxX, maxX: room.width, minY: b.minY + inset, maxY: b.maxY - inset },
    up: { minX: b.minX + inset, maxX: b.maxX - inset, minY: 0, maxY: b.minY },
    down: { minX: b.minX + inset, maxX: b.maxX - inset, minY: b.maxY, maxY: room.length },
  };
  for (const other of items) {
    if (other.id === item.id || other.placement !== 'floor') continue;
    const poly = footprint(other);
    for (const dir of ['left', 'right', 'up', 'down'] as const) {
      const strip = strips[dir];
      if (strip.maxX <= strip.minX || strip.maxY <= strip.minY) continue;
      const part = clipToBounds(poly, strip);
      if (part.length < 3) continue;
      const o = boundsOf(part);
      const cm = Math.max(0, dir === 'left' ? b.minX - o.maxX : dir === 'right' ? o.minX - b.maxX : dir === 'up' ? b.minY - o.maxY : o.minY - b.maxY);
      if (cm < gaps[dir].cm) gaps[dir] = { cm, at: dir === 'left' || dir === 'right' ? (o.minY + o.maxY) / 2 : (o.minX + o.maxX) / 2 };
    }
  }
  return gaps;
}

export function gapsAround(item: FurnitureItem, items: readonly FurnitureItem[], room: Room): Gaps {
  const g = gapDetails(item, items, room);
  return { left: g.left.cm, right: g.right.cm, up: g.up.cm, down: g.down.cm };
}
