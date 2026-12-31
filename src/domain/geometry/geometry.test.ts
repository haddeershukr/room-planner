import { describe, expect, it } from 'vitest';
import { itemFromCatalog } from '../models/catalog';
import { DEFAULT_ROOM, type Door } from '../models/project';
import { clearanceStrip, footprint, gapDetails, gapsAround, normalizeRotation, overshoot, restingHeight } from './item';
import { boundsOf, clipToBounds, containsPoint, overlaps, penetration, placedRect } from './polygon';
import { resizeFromSide } from './resize';
import { snapPosition } from './snap';
import { doorSwing, openingApron, wallPoint } from './walls';

const bed = (over = {}) => itemFromCatalog('bed-double', { id: 'bed', x: 200, y: 200, ...over });
const square = (cx: number, cy: number, r: number, half = 50) => placedRect(cx, cy, r, { minX: -half, maxX: half, minY: -half, maxY: half });

describe('footprint', () => {
  it('is centred on the item position', () => {
    expect(boundsOf(footprint(bed()))).toEqual({ minX: 120, maxX: 280, minY: 100, maxY: 300 });
  });
  it('swaps width and depth at 90 degrees', () => {
    const b = boundsOf(footprint(bed({ rotation: 90 })));
    expect(b.maxX - b.minX).toBeCloseTo(200);
    expect(b.maxY - b.minY).toBeCloseTo(160);
  });
  it('grows its extents at 45 degrees', () => {
    const b = boundsOf(footprint(bed({ rotation: 45 })));
    expect(b.maxX - b.minX).toBeCloseTo((160 + 200) * Math.SQRT1_2);
  });
  it('turns the front clockwise: south, west, north, east', () => {
    const at = (rotation: number) => boundsOf(clearanceStrip(bed({ rotation }), 'front', 50));
    expect(at(0).minY).toBeCloseTo(300);
    expect(at(90).maxX).toBeCloseTo(100);
    expect(at(180).maxY).toBeCloseTo(100);
    expect(at(270).minX).toBeCloseTo(300);
  });
  it('normalises rotation', () => {
    expect([-90, 360, 725, 0].map(normalizeRotation)).toEqual([270, 0, 5, 0]);
  });
});

describe('collision (SAT)', () => {
  it('does not count touching edges', () => {
    expect(overlaps(square(0, 0, 0), square(100, 0, 0))).toBe(false);
  });
  it('measures how deep an overlap is', () => {
    expect(penetration(square(0, 0, 0), square(93, 0, 0))).toBeCloseTo(7);
  });
  it('separates rotated squares whose bounding boxes overlap', () => {
    const a = square(0, 0, 45), b = square(105, 105, 45);
    const [ba, bb] = [boundsOf(a), boundsOf(b)];
    expect(ba.maxX > bb.minX && ba.maxY > bb.minY).toBe(true); // a box check would call this a collision
    expect(overlaps(a, b)).toBe(false);
  });
  it('finds a rotated corner poking into a straight edge', () => {
    expect(overlaps(square(0, 0, 45), square(118, 0, 0))).toBe(true);
    expect(overlaps(square(0, 0, 45), square(122, 0, 0))).toBe(false);
  });
});

describe('room limits', () => {
  it('is zero when flush with the wall and exact when outside', () => {
    expect(overshoot(footprint(bed({ x: 80 })), DEFAULT_ROOM)).toBeCloseTo(0);
    expect(overshoot(footprint(bed({ x: 62.5 })), DEFAULT_ROOM)).toBeCloseTo(17.5);
  });
  it('sees a corner leave the room only because of rotation', () => {
    expect(overshoot(footprint(bed({ x: 100 })), DEFAULT_ROOM)).toBe(0);
    expect(overshoot(footprint(bed({ x: 100, rotation: 45 })), DEFAULT_ROOM)).toBeGreaterThan(20);
  });
});

describe('gaps', () => {
  it('measures to walls and to the first neighbour', () => {
    const near = itemFromCatalog('cabinet', { id: 'c', x: 340, y: 200, width: 70, depth: 40 });
    expect(gapsAround(bed(), [bed(), near], DEFAULT_ROOM)).toEqual({ left: 120, right: 25, up: 100, down: 100 });
  });
  it('points at the obstacle it measured', () => {
    const low = itemFromCatalog('cabinet', { id: 'c', x: 340, y: 120, width: 70, depth: 40 });
    expect(gapDetails(bed(), [low], DEFAULT_ROOM).right).toEqual({ cm: 25, at: 120.5 });
    expect(gapDetails(bed(), [low], DEFAULT_ROOM).left).toEqual({ cm: 120, at: 200 });
  });
  it('ignores rugs and things not in line', () => {
    const rug = itemFromCatalog('rug', { id: 'r', x: 340, y: 200 });
    const away = itemFromCatalog('cabinet', { id: 'c', x: 340, y: 40 });
    expect(gapsAround(bed(), [rug, away], DEFAULT_ROOM).right).toBeCloseTo(120);
  });
  it('clips polygons', () => {
    const part = clipToBounds(square(0, 0, 45), { minX: 0, maxX: 100, minY: -100, maxY: 100 });
    expect(boundsOf(part).minX).toBeCloseTo(0);
    expect(boundsOf(part).maxX).toBeCloseTo(50 * Math.SQRT2);
  });
});

describe('snapping', () => {
  const opt = { grid: 5, tolerance: 8, enabled: true };
  it('pulls an edge flush to the wall', () => {
    expect(snapPosition(bed(), { x: 86, y: 233 }, [], DEFAULT_ROOM, opt)).toMatchObject({ x: 80, y: 235, guideX: 0, guideY: null });
  });
  it('lines up with a neighbour', () => {
    const w = itemFromCatalog('wardrobe', { id: 'w', x: 330, y: 200, rotation: 90, width: 160, depth: 60 });
    expect(snapPosition(bed(), { x: 215, y: 200 }, [w], DEFAULT_ROOM, opt).x).toBe(220);
  });
  it('uses the grid away from edges and nothing when off', () => {
    expect(snapPosition(bed(), { x: 203.2, y: 201 }, [], DEFAULT_ROOM, opt)).toMatchObject({ x: 205, y: 200 });
    expect(snapPosition(bed(), { x: 203.24, y: 201 }, [], DEFAULT_ROOM, { ...opt, enabled: false })).toMatchObject({ x: 203.2, y: 201 });
  });
});

describe('resize', () => {
  it('keeps the opposite side still', () => {
    const r = resizeFromSide(bed(), 'right', { x: 300, y: 200 });
    expect(r).toEqual({ width: 180, depth: 200, x: 210, y: 200 });
  });
  it('keeps the opposite side still when rotated', () => {
    const item = bed({ rotation: 90 }); // front faces west
    const r = resizeFromSide(item, 'front', { x: 80, y: 200 });
    expect(r).toEqual({ width: 160, depth: 220, x: 190, y: 200 });
    expect(boundsOf(footprint({ ...item, ...r })).maxX).toBeCloseTo(300);
  });
  it('never goes below the minimum', () => {
    expect(resizeFromSide(bed(), 'left', { x: 500, y: 200 }).width).toBe(5);
  });
});

describe('walls and doors', () => {
  const door: Door = { id: 'd', type: 'door', wall: 'south', offset: 100, width: 90, height: 210, hinge: 'start', swing: 'in' };
  it('maps along-wall positions on every wall', () => {
    expect(wallPoint(DEFAULT_ROOM, 'east', 30, 10)).toEqual({ x: 390, y: 30 });
    expect(wallPoint(DEFAULT_ROOM, 'south', 30, 10)).toEqual({ x: 30, y: 390 });
  });
  it('sweeps a quarter circle from the hinge', () => {
    const s = doorSwing(DEFAULT_ROOM, door)!;
    expect(boundsOf(s)).toEqual({ minX: 100, maxX: 190, minY: 310, maxY: 400 });
    expect(containsPoint(s, { x: 120, y: 380 })).toBe(true);
    expect(containsPoint(s, { x: 185, y: 315 })).toBe(false); // inside the square, outside the arc
  });
  it('mirrors for the other hinge and is null when opening outwards', () => {
    expect(containsPoint(doorSwing(DEFAULT_ROOM, { ...door, hinge: 'end' })!, { x: 185, y: 315 })).toBe(true);
    expect(doorSwing(DEFAULT_ROOM, { ...door, swing: 'out' })).toBeNull();
  });
  it('builds the floor area in front of an opening', () => {
    expect(boundsOf(openingApron(DEFAULT_ROOM, { ...door, wall: 'east' }, 60))).toEqual({ minX: 340, maxX: 400, minY: 100, maxY: 190 });
  });
});

describe('resting height', () => {
  const desk = itemFromCatalog('desk', { id: 'desk', x: 100, y: 30 });
  it('lifts a lamp onto the desk under it', () => {
    const lamp = itemFromCatalog('table-lamp', { id: 'l', x: 60, y: 30 });
    expect(restingHeight(lamp, [desk, lamp])).toBe(75);
    expect(restingHeight({ ...lamp, x: 300 }, [desk, lamp])).toBe(0);
  });
});
