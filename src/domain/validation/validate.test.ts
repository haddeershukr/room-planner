import { describe, expect, it } from 'vitest';
import { itemFromCatalog } from '../models/catalog';
import { createSampleProject } from '../models/factory';
import { DEFAULT_ROOM, type FurnitureItem, type Opening } from '../models/project';
import { type IssueCode, validateItems, validateOpenings, validateProject } from './validate';

const codes = (items: FurnitureItem[], openings: Opening[] = []): IssueCode[] => validateItems(DEFAULT_ROOM, openings, items).map((i) => i.code);
const bed = (over = {}) => itemFromCatalog('bed-double', { id: 'bed', x: 200, y: 200, ...over });
const door = (over = {}): Opening => ({ id: 'd', type: 'door', wall: 'south', offset: 100, width: 90, height: 210, hinge: 'start', swing: 'in', ...over }) as Opening;

describe('items', () => {
  it('accepts a bed with room around it', () => expect(codes([bed()])).toEqual([]));
  it('reports how far a bed leaves the room', () => {
    const [issue] = validateItems(DEFAULT_ROOM, [], [bed({ x: 60 })]);
    expect(issue).toMatchObject({ code: 'OUT_OF_ROOM', severity: 'error', itemIds: ['bed'] });
    expect(issue?.cm).toBeCloseTo(20);
  });
  it('reports collisions between rotated pieces', () => {
    const w = itemFromCatalog('cabinet', { id: 'c', x: 305, y: 200, rotation: 45 });
    expect(codes([bed(), w])).toContain('COLLISION');
  });
  it('lets a rug lie under a bed and a lamp stand on a nightstand', () => {
    const rug = itemFromCatalog('rug', { id: 'r', x: 200, y: 280 });
    const stand = itemFromCatalog('nightstand', { id: 'n', x: 305, y: 120 });
    const lamp = itemFromCatalog('table-lamp', { id: 'l', x: 305, y: 120 });
    expect(codes([bed(), rug, stand, lamp])).toEqual([]);
  });
  it('lets a chair slide under a desk but not into a wardrobe', () => {
    const desk = itemFromCatalog('desk', { id: 'desk', x: 100, y: 30 });
    const wardrobe = itemFromCatalog('wardrobe', { id: 'w', x: 300, y: 30 });
    expect(codes([desk, itemFromCatalog('chair', { id: 'c', x: 100, y: 65 })])).toEqual([]);
    expect(codes([wardrobe, itemFromCatalog('chair', { id: 'c', x: 300, y: 65 })])).toContain('COLLISION');
  });
  it('lets a shelf hang above a desk but not inside a tall wardrobe', () => {
    const shelf = itemFromCatalog('wall-shelf', { id: 's', x: 100, y: 11 });
    expect(codes([shelf, itemFromCatalog('desk', { id: 'desk', x: 100, y: 30 })])).toEqual([]);
    expect(codes([shelf, itemFromCatalog('wardrobe', { id: 'w', x: 100, y: 30 })])).toContain('COLLISION');
  });
  it('flags a piece taller than the ceiling', () => expect(codes([itemFromCatalog('wardrobe', { id: 'w', x: 200, y: 30, height: 300 })])).toEqual(['TOO_TALL']));
});

describe('clearance', () => {
  it('measures the space left in front of a wardrobe', () => {
    const w = itemFromCatalog('wardrobe', { id: 'w', x: 200, y: 30 });
    const issues = validateItems(DEFAULT_ROOM, [], [w, bed({ y: 60 + 35 + 100 })]);
    expect(issues.find((i) => i.code === 'CLEARANCE_FRONT')).toMatchObject({ cm: 35, needed: 60, severity: 'warning' });
  });
  it('needs access on one side of a bed, not both', () => {
    expect(codes([bed({ x: 80 })])).toEqual([]);
    const wall = itemFromCatalog('cabinet', { id: 'c', x: 220, y: 200, width: 40, depth: 200 });
    expect(codes([bed({ x: 80 }), wall])).toContain('CLEARANCE_SIDE');
  });
  it('does not count nightstands or rugs as blocking a bed', () => {
    const stand = itemFromCatalog('nightstand', { id: 'n', x: 185, y: 120 });
    expect(codes([bed({ x: 80 }), stand])).toEqual([]);
  });
  it('accepts a desk with one free seat, and warns when no seat fits', () => {
    const desk = itemFromCatalog('desk', { id: 'desk', x: 100, y: 30 });
    const corner = (width: number) => itemFromCatalog('cabinet', { id: 'c', x: 20 + width / 2, y: 90, width, depth: 60 });
    expect(codes([desk, corner(60)])).toEqual([]);
    expect(codes([desk, corner(90)])).toEqual(['CLEARANCE_FRONT']);
  });
  it('respects a rule the user switched off', () => {
    const w = itemFromCatalog('wardrobe', { id: 'w', x: 200, y: 30, clearance: { front: 0, side: 0 } });
    expect(codes([w, bed({ y: 170 })])).toEqual([]);
  });
});

describe('doors and windows', () => {
  it('finds furniture in the swing, and nothing in the corner the arc misses', () => {
    expect(codes([itemFromCatalog('basket', { id: 'b', x: 125, y: 370 })], [door()])).toEqual(['DOOR_SWING']);
    expect(codes([itemFromCatalog('basket', { id: 'b', x: 200, y: 312, width: 30, depth: 30 })], [door()])).toEqual([]);
  });
  it('keeps the way clear even when a door opens outwards', () => {
    expect(codes([itemFromCatalog('basket', { id: 'b', x: 145, y: 370 })], [door({ swing: 'out' })])).toEqual(['DOOR_BLOCKED']);
  });
  it('warns when something tall hides a window, not when a low bookcase sits under it', () => {
    const win: Opening = { id: 'w', type: 'window', wall: 'north', offset: 100, width: 120, height: 110, sill: 95 };
    expect(codes([itemFromCatalog('bookcase', { id: 'b', x: 160, y: 15 })], [win])).toEqual(['WINDOW_BLOCKED']);
    expect(codes([itemFromCatalog('bookcase-low', { id: 'b', x: 160, y: 15 })], [win])).toEqual([]);
  });
  it('rejects openings outside the wall, too tall, or overlapping', () => {
    const list = [door({ offset: 330 }), door({ id: 'e', offset: 10, height: 290 }), door({ id: 'f', offset: 60 })];
    expect(validateOpenings(DEFAULT_ROOM, list).map((i) => i.code).sort()).toEqual(['OPENING_OUT_OF_WALL', 'OPENING_OVERLAP', 'OPENING_TOO_TALL']);
  });
  it('allows two windows above each other', () => {
    const w = { id: 'a', type: 'window', wall: 'north', offset: 100, width: 100, height: 50, sill: 90 } as const;
    expect(validateOpenings(DEFAULT_ROOM, [w, { ...w, id: 'b', sill: 150 }])).toEqual([]);
  });
});

describe('sample room', () => {
  it('has no errors or warnings in either layout', () => {
    const p = createSampleProject('x');
    for (const l of p.layouts) expect({ layout: l.name, issues: validateProject({ ...p, activeLayoutId: l.id }) }).toEqual({ layout: l.name, issues: [] });
  });
});
