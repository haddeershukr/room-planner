import type { FurnitureItem, Room } from '../models/project';
import { footprint } from './item';
import { type Point, boundsOf } from './polygon';

export interface SnapOptions { grid: number; tolerance: number; enabled: boolean }
export interface SnapResult extends Point { guideX: number | null; guideY: number | null }

/**
 * Where an item should land when dropped near `target`.
 * Edges (walls first, then neighbours) win over the grid, because furniture lines up with walls, not with a grid.
 */
export function snapPosition(item: FurnitureItem, target: Point, others: readonly FurnitureItem[], room: Room, opt: SnapOptions): SnapResult {
  if (!opt.enabled) return { x: round1(target.x), y: round1(target.y), guideX: null, guideY: null };
  const b = boundsOf(footprint({ ...item, x: target.x, y: target.y }));
  const xs = [0, room.width], ys = [0, room.length];
  if (item.placement !== 'surface' && item.placement !== 'rug') {
    for (const o of others) {
      if (o.id === item.id || o.placement !== 'floor') continue;
      const ob = boundsOf(footprint(o));
      xs.push(ob.minX, ob.maxX); ys.push(ob.minY, ob.maxY);
    }
  }
  const sx = nearestEdge(b.minX, b.maxX, xs, opt.tolerance);
  const sy = nearestEdge(b.minY, b.maxY, ys, opt.tolerance);
  return {
    x: round1(sx ? target.x + sx.delta : toGrid(target.x, opt.grid)),
    y: round1(sy ? target.y + sy.delta : toGrid(target.y, opt.grid)),
    guideX: sx?.line ?? null,
    guideY: sy?.line ?? null,
  };
}

function nearestEdge(min: number, max: number, lines: number[], tolerance: number): { delta: number; line: number } | null {
  let best: { delta: number; line: number } | null = null;
  for (const line of lines) {
    for (const edge of [min, max]) {
      const delta = line - edge;
      if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta) - 1e-6)) best = { delta, line };
    }
  }
  return best;
}

export function toGrid(v: number, grid: number): number {
  return grid > 0 ? Math.round(v / grid) * grid : v;
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
