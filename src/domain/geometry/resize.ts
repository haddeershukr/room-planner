import type { FurnitureItem } from '../models/project';
import type { Side } from './item';
import { type Point, rotatePoint } from './polygon';
import { round1 } from './snap';

/**
 * Resize by pulling one side to a point in the room. The opposite side stays where it is,
 * at any rotation, so the centre moves by half the change.
 */
export function resizeFromSide(item: FurnitureItem, side: Side, to: Point, step = 1, min = 5): Pick<FurnitureItem, 'width' | 'depth' | 'x' | 'y'> {
  const local = rotatePoint({ x: to.x - item.x, y: to.y - item.y }, -item.rotation);
  const horizontal = side === 'left' || side === 'right';
  const sign = side === 'right' || side === 'front' ? 1 : -1;
  const old = horizontal ? item.width : item.depth;
  const raw = (horizontal ? local.x : local.y) * sign + old / 2;
  const next = Math.min(1000, Math.max(min, Math.round(raw / step) * step));
  const shift = ((next - old) / 2) * sign;
  const move = rotatePoint(horizontal ? { x: shift, y: 0 } : { x: 0, y: shift }, item.rotation);
  return {
    width: horizontal ? next : item.width,
    depth: horizontal ? item.depth : next,
    x: round1(item.x + move.x),
    y: round1(item.y + move.y),
  };
}
