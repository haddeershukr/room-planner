import { expect, it } from 'vitest';
import { fitViewport, screenToWorld, worldToScreen, zoomAt } from './viewport';

it('round-trips at any zoom', () => {
  for (const scale of [0.2, 1, 3.7, 8]) {
    const v = { scale, offsetX: 13, offsetY: -40 };
    const p = screenToWorld(v, worldToScreen(v, { x: 123.4, y: 56.7 }));
    expect(p.x).toBeCloseTo(123.4, 8);
    expect(p.y).toBeCloseTo(56.7, 8);
  }
});
it('keeps the point under the cursor while zooming, and stops at the limits', () => {
  const v = { scale: 1, offsetX: 50, offsetY: 50 };
  const at = { x: 200, y: 120 };
  const before = screenToWorld(v, at);
  const next = zoomAt(v, at, 2.5);
  expect(screenToWorld(next, at).x).toBeCloseTo(before.x);
  expect(zoomAt(v, at, 1000).scale).toBe(8);
});
it('fits and centres the room', () => {
  const v = fitViewport({ width: 400, length: 400 }, { width: 1000, height: 600 }, { x: 50, top: 50, bottom: 50 });
  expect(v.scale).toBeCloseTo(1.25);
  expect(worldToScreen(v, { x: 200, y: 200 })).toEqual({ x: 500, y: 300 });
});
