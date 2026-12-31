import { type Side, clearanceStrip, footprint, overshoot, restingHeight, sideLength } from '../geometry/item';
import { type Polygon, EPSILON, overlaps, penetration } from '../geometry/polygon';
import { doorSwing, openingApron, wallLength } from '../geometry/walls';
import { type FurnitureItem, type Opening, type Project, type Room, activeLayout } from '../models/project';
import { accessLength, ignoredInClearance, mayOverlap } from './policies';

export type IssueCode =
  | 'OUT_OF_ROOM' | 'TOO_TALL' | 'COLLISION' | 'CLEARANCE_FRONT' | 'CLEARANCE_SIDE'
  | 'DOOR_SWING' | 'DOOR_BLOCKED' | 'WINDOW_BLOCKED'
  | 'OPENING_OUT_OF_WALL' | 'OPENING_TOO_TALL' | 'OPENING_OVERLAP';

export interface Issue {
  code: IssueCode;
  /** error: it cannot physically work. warning: it fits, but will be awkward to use. */
  severity: 'error' | 'warning';
  itemIds: string[];
  openingIds: string[];
  /** Centimetres that explain the problem, for the message. */
  cm?: number;
  needed?: number;
}

/** Free floor kept in front of a door that opens outwards, and how close to a window counts as "in front". */
export const DOOR_APRON = 60;
const WINDOW_APRON = 30;

export function validateProject(project: Project): Issue[] {
  const { items } = activeLayout(project);
  return [...validateOpenings(project.room, project.openings), ...validateItems(project.room, project.openings, items)];
}

export function validateOpenings(room: Room, openings: readonly Opening[]): Issue[] {
  const issues: Issue[] = [];
  openings.forEach((o, i) => {
    const out = Math.max(0, -o.offset, o.offset + o.width - wallLength(room, o.wall));
    if (out > EPSILON) issues.push({ code: 'OPENING_OUT_OF_WALL', severity: 'error', itemIds: [], openingIds: [o.id], cm: out });
    const top = bottomOf(o) + o.height;
    if (top > room.height + EPSILON) issues.push({ code: 'OPENING_TOO_TALL', severity: 'error', itemIds: [], openingIds: [o.id], cm: top - room.height });
    for (const p of openings.slice(i + 1)) {
      if (p.wall !== o.wall) continue;
      const along = Math.min(o.offset + o.width, p.offset + p.width) - Math.max(o.offset, p.offset);
      const up = Math.min(top, bottomOf(p) + p.height) - Math.max(bottomOf(o), bottomOf(p));
      if (along > EPSILON && up > EPSILON) issues.push({ code: 'OPENING_OVERLAP', severity: 'error', itemIds: [], openingIds: [o.id, p.id], cm: along });
    }
  });
  return issues;
}

function bottomOf(o: Opening): number {
  return o.type === 'window' ? o.sill : 0;
}

export function validateItems(room: Room, openings: readonly Opening[], items: readonly FurnitureItem[]): Issue[] {
  const issues: Issue[] = [];
  const shapes = new Map(items.map((i) => [i.id, footprint(i)]));
  const shape = (i: FurnitureItem): Polygon => shapes.get(i.id)!;

  items.forEach((a, i) => {
    const out = overshoot(shape(a), room);
    if (out > EPSILON) issues.push({ code: 'OUT_OF_ROOM', severity: 'error', itemIds: [a.id], openingIds: [], cm: out });
    const top = restingHeight(a, items) + a.height;
    if (top > room.height + EPSILON) issues.push({ code: 'TOO_TALL', severity: 'error', itemIds: [a.id], openingIds: [], cm: top - room.height });
    for (const b of items.slice(i + 1)) {
      const deep = penetration(shape(a), shape(b));
      if (deep > 0 && !mayOverlap(a, b, items)) issues.push({ code: 'COLLISION', severity: 'error', itemIds: [a.id, b.id], openingIds: [], cm: deep });
    }
  });

  for (const o of openings) {
    if (o.type === 'door') {
      const swing = doorSwing(room, o);
      const apron = openingApron(room, o, DOOR_APRON);
      for (const item of items) {
        if (item.placement === 'rug' || item.placement === 'surface' || restingHeight(item, items) >= o.height) continue;
        if (swing && overlaps(shape(item), swing)) issues.push({ code: 'DOOR_SWING', severity: 'error', itemIds: [item.id], openingIds: [o.id] });
        else if (overlaps(shape(item), apron)) issues.push({ code: 'DOOR_BLOCKED', severity: swing ? 'warning' : 'error', itemIds: [item.id], openingIds: [o.id] });
      }
    } else {
      const apron = openingApron(room, o, WINDOW_APRON);
      for (const item of items) {
        if (item.placement === 'rug' || item.placement === 'surface') continue;
        const from = restingHeight(item, items), cover = Math.min(from + item.height, o.sill + o.height) - Math.max(from, o.sill);
        if (cover > 10 && penetration(shape(item), apron) > 5) issues.push({ code: 'WINDOW_BLOCKED', severity: 'warning', itemIds: [item.id], openingIds: [o.id], cm: cover });
      }
    }
  }

  for (const item of items) {
    const { front, side } = item.clearance;
    if (front > 0) {
      const free = freeDepth(item, 'front', front, items, shapes, room);
      if (free < front - 0.5) issues.push({ code: 'CLEARANCE_FRONT', severity: 'warning', itemIds: [item.id], openingIds: [], cm: free, needed: front });
    }
    if (side > 0) {
      const free = Math.max(freeDepth(item, 'left', side, items, shapes, room), freeDepth(item, 'right', side, items, shapes, room));
      if (free < side - 0.5) issues.push({ code: 'CLEARANCE_SIDE', severity: 'warning', itemIds: [item.id], openingIds: [], cm: free, needed: side });
    }
  }
  return issues;
}

/**
 * Free distance beside an item, up to `needed`, along the best stretch of that side.
 * Bisection keeps it exact for rotated neighbours.
 */
export function freeDepth(item: FurnitureItem, side: Side, needed: number, items: readonly FurnitureItem[], shapes: ReadonlyMap<string, Polygon>, room: Room): number {
  const blockers = items.filter((o) => o.id !== item.id && !ignoredInClearance(item, o, items)).map((o) => shapes.get(o.id) ?? footprint(o));
  const length = accessLength(item, side), full = sideLength(item, side);
  const slack = full - length, tries = Math.ceil(slack / 5);
  let best = 0;
  for (let i = 0; i <= tries; i++) {
    const from = tries === 0 ? 0 : (slack * i) / tries;
    const clear = (d: number): boolean => {
      const strip = clearanceStrip(item, side, d, { from, to: from + length });
      return overshoot(strip, room) <= EPSILON && blockers.every((b) => !overlaps(strip, b));
    };
    if (clear(needed)) return needed;
    if (!clear(best + 0.25)) continue;
    let lo = best, hi = needed;
    while (hi - lo > 0.25) {
      const mid = (lo + hi) / 2;
      if (clear(mid)) lo = mid; else hi = mid;
    }
    best = lo;
  }
  return Math.round(best);
}
