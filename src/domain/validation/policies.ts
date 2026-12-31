import { type Side, restingHeight, sideLength } from '../geometry/item';
import type { FurnitureItem } from '../models/project';

/**
 * Category rules: which overlaps are normal life and which are mistakes.
 * Keep every exception here, with its reason, so validate.ts stays generic.
 */
const KNEE_SPACE_KINDS = new Set(['desk', 'vanity']);

function verticalOverlap(a: FurnitureItem, b: FurnitureItem, all: readonly FurnitureItem[]): boolean {
  const a0 = restingHeight(a, all), b0 = restingHeight(b, all);
  return Math.min(a0 + a.height, b0 + b.height) - Math.max(a0, b0) > 0.05;
}

function tucksUnder(a: FurnitureItem, b: FurnitureItem): boolean {
  return a.category === 'chair' && (b.category === 'desk' || KNEE_SPACE_KINDS.has(b.kind));
}

/** True when two pieces may share floor area. */
export function mayOverlap(a: FurnitureItem, b: FurnitureItem, all: readonly FurnitureItem[]): boolean {
  if (a.placement === 'rug' || b.placement === 'rug') return true; // furniture stands on rugs
  if (a.placement === 'surface' || b.placement === 'surface') return true; // lamps stand on furniture
  if (tucksUnder(a, b) || tucksUnder(b, a)) return true; // chairs slide under desks
  return !verticalOverlap(a, b, all); // a shelf above a desk shares its floor area, not its space
}

/** True when `other` standing in the free area of `item` is expected, not an obstruction. */
export function ignoredInClearance(item: FurnitureItem, other: FurnitureItem, all: readonly FurnitureItem[]): boolean {
  if (other.placement === 'rug' || other.placement === 'surface') return true;
  if (other.category === 'chair') return true; // chairs are moved out of the way by hand
  if (item.category === 'bed' && other.category === 'nightstand') return true; // belongs beside the bed
  if (other.placement === 'wall') return restingHeight(other, all) >= 200 || other.depth <= 8;
  return false;
}

/**
 * How much of a side must actually be free. A wardrobe needs all of it because every door opens,
 * but one seat's width is enough at a desk, and half a bed's length is enough to get in and out.
 */
export function accessLength(item: FurnitureItem, side: Side): number {
  const full = sideLength(item, side);
  if (item.category === 'desk') return Math.min(full, 90);
  if (item.category === 'bed') return Math.min(full, 110);
  if (item.category === 'bookcase') return full * 0.75;
  return full;
}
