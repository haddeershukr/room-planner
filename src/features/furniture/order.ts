import type { FurnitureItem, Placement } from '@/domain/models/project';

const LAYER: Record<Placement, number> = { rug: 0, floor: 1, surface: 3, wall: 2 };
/** Bottom to top, as seen from above: rugs, chairs (they slide under desks), furniture, wall pieces, things on top. */
export function drawOrder(items: readonly FurnitureItem[]): FurnitureItem[] {
  const rank = (i: FurnitureItem) => LAYER[i.placement] + (i.category === 'chair' ? -0.5 : 0);
  return [...items].sort((a, b) => rank(a) - rank(b));
}
