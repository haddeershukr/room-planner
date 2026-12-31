import type { Point } from '@/domain/geometry/polygon';

/** The only place where centimetres become pixels. `scale` is pixels per centimetre. */
export interface Viewport { scale: number; offsetX: number; offsetY: number }

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 8;

export function worldToScreen(v: Viewport, p: Point): Point {
  return { x: p.x * v.scale + v.offsetX, y: p.y * v.scale + v.offsetY };
}
export function screenToWorld(v: Viewport, p: Point): Point {
  return { x: (p.x - v.offsetX) / v.scale, y: (p.y - v.offsetY) / v.scale };
}
/** Zoom while the room point under the cursor stays under the cursor. */
export function zoomAt(v: Viewport, screen: Point, factor: number): Viewport {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
  const w = screenToWorld(v, screen);
  return { scale, offsetX: screen.x - w.x * scale, offsetY: screen.y - w.y * scale };
}
export function fitViewport(room: { width: number; length: number }, view: { width: number; height: number }, padding: { x: number; top: number; bottom: number }): Viewport {
  const w = Math.max(40, view.width - padding.x * 2), h = Math.max(40, view.height - padding.top - padding.bottom);
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min(w / room.width, h / room.length)));
  return { scale, offsetX: (view.width - room.width * scale) / 2, offsetY: padding.top + (h - room.length * scale) / 2 };
}
