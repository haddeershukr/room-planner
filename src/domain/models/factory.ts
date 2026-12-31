import { createId } from '@/utils/id';
import { itemFromCatalog } from './catalog';
import { DEFAULT_ROOM, type Project, type Room, SCHEMA_VERSION } from './project';

export function createProject(name: string, room: Partial<Room> = {}, now = Date.now()): Project {
  const layoutId = createId('layout');
  return {
    schemaVersion: SCHEMA_VERSION, id: createId('project'), name, createdAt: now, updatedAt: now,
    room: { ...DEFAULT_ROOM, ...room }, openings: [],
    layouts: [{ id: layoutId, name: '1', items: [] }], activeLayoutId: layoutId,
  };
}

/**
 * A furnished example: one real bedroom (360 × 340, estimated from photos) arranged in two ways.
 * The same ids in both layouts mean the same pieces, so switching slides them across the floor.
 */
export function createSampleProject(name: string, now = Date.now()): Project {
  const p = createProject(name, { width: 360, length: 340, height: 280 }, now);
  const [one, two] = [createId('layout'), createId('layout')];
  p.openings = [
    { id: 'door', type: 'door', wall: 'west', offset: 240, width: 90, height: 210, hinge: 'end', swing: 'out' },
    { id: 'window', type: 'window', wall: 'north', offset: 75, width: 110, height: 110, sill: 95 },
  ];
  const shared = [
    itemFromCatalog('desk', { id: 'desk', x: 30, y: 84, rotation: 270 }),
    itemFromCatalog('cabinet', { id: 'cabinet', x: 20, y: 199.5, rotation: 270 }),
    itemFromCatalog('wall-shelf', { id: 'shelf', width: 220, x: 11, y: 118, rotation: 270, elevation: 152 }),
    itemFromCatalog('monitor', { id: 'monitor', x: 16, y: 76, rotation: 270 }),
    itemFromCatalog('laptop', { id: 'laptop', x: 26, y: 32, rotation: 292 }),
    itemFromCatalog('chair', { id: 'chair', x: 78, y: 78, rotation: 90 }),
    itemFromCatalog('bookcase-low', { id: 'books', x: 146, y: 15 }),
    itemFromCatalog('plant-small', { id: 'plant-1', x: 84, y: 15 }),
    itemFromCatalog('plant-small', { id: 'plant-2', x: 18, y: 188, rotation: 40 }),
  ];
  p.layouts = [
    {
      id: one, name: '1', items: [
        ...shared,
        itemFromCatalog('rug-cloud', { id: 'rug', x: 178, y: 170, width: 170, depth: 125, rotation: 90 }),
        itemFromCatalog('bed-single', { id: 'bed', x: 298, y: 102.5 }),
        itemFromCatalog('table-lamp', { id: 'lamp', x: 212, y: 16 }),
        itemFromCatalog('poster', { id: 'poster', x: 358.5, y: 130, rotation: 90, width: 70, height: 50, elevation: 135 }),
        itemFromCatalog('wardrobe-sliding', { id: 'wardrobe', x: 280, y: 310, width: 160, rotation: 180 }),
        itemFromCatalog('vanity', { id: 'vanity', x: 158, y: 317.5, rotation: 180 }),
        itemFromCatalog('stool', { id: 'stool', x: 158, y: 296, rotation: 180 }),
      ],
    },
    {
      id: two, name: '2', items: [
        ...shared,
        itemFromCatalog('rug-cloud', { id: 'rug', x: 190, y: 160, width: 170, depth: 125, rotation: 0 }),
        itemFromCatalog('bed-single', { id: 'bed', x: 257.5, y: 279, rotation: 90 }),
        itemFromCatalog('table-lamp', { id: 'lamp', x: 212, y: 16 }),
        itemFromCatalog('poster', { id: 'poster', x: 250, y: 338.5, rotation: 180, width: 70, height: 50, elevation: 135 }),
        itemFromCatalog('wardrobe-sliding', { id: 'wardrobe', x: 330, y: 108, width: 160, rotation: 90 }),
        itemFromCatalog('mirror-standing', { id: 'mirror', x: 270, y: 6 }),
      ],
    },
  ];
  p.activeLayoutId = one;
  return p;
}
