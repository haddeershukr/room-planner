import { z } from 'zod';

/**
 * COORDINATE SYSTEM (the single convention used everywhere)
 * - Unit: centimetres. Screen pixels never enter this model.
 * - Origin: the inner north-west corner of the floor. x grows east, y grows south.
 * - An item's x/y is the CENTRE of its footprint.
 * - rotation: degrees, clockwise when seen from above. At 0 the item's back faces north (-y)
 *   and its front faces south (+y); width runs along x and depth along y.
 * - 3D uses metres: X = x/100, Z = y/100, Y = up, rotationY = -rotation.
 */
export const SCHEMA_VERSION = 1;

export const WALLS = ['north', 'east', 'south', 'west'] as const;
export const CATEGORIES = [
  'bed', 'wardrobe', 'nightstand', 'desk', 'chair', 'dresser', 'bookcase', 'sofa', 'storage', 'mirror', 'rug', 'decor',
] as const;
/** floor: stands on the floor. rug: lies under things. wall: hangs. surface: sits on top of furniture. */
export const PLACEMENTS = ['floor', 'rug', 'wall', 'surface'] as const;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const size = z.number().finite().min(1).max(1000);
const coordinate = z.number().finite().min(-2000).max(3000);

export const roomSchema = z.object({
  width: z.number().finite().min(150).max(1500),
  length: z.number().finite().min(150).max(1500),
  height: z.number().finite().min(200).max(600),
  wallThickness: z.number().finite().min(5).max(60),
  wallColor: hex,
  floorColor: hex,
});

const openingBase = {
  id: z.string().min(1),
  wall: z.enum(WALLS),
  /** Distance from the wall's start (west end, or north end for side walls) to the opening's near edge. */
  offset: z.number().finite().min(-1500).max(3000),
  width: z.number().finite().min(20).max(1500),
  height: z.number().finite().min(20).max(600),
};

export const doorSchema = z.object({
  ...openingBase,
  type: z.literal('door'),
  hinge: z.enum(['start', 'end']),
  swing: z.enum(['in', 'out']),
});
export const windowSchema = z.object({
  ...openingBase,
  type: z.literal('window'),
  sill: z.number().finite().min(0).max(500),
});
export const openingSchema = z.discriminatedUnion('type', [doorSchema, windowSchema]);

export const clearanceSchema = z.object({
  /** Free depth needed in front, in cm. 0 means none. */
  front: z.number().finite().min(0).max(300),
  /** Free width needed on at least one of the two sides, in cm. */
  side: z.number().finite().min(0).max(300),
});

export const furnitureSchema = z.object({
  id: z.string().min(1),
  kind: z.string().min(1),
  category: z.enum(CATEGORIES),
  placement: z.enum(PLACEMENTS),
  /** Empty means "use the library name in the current language". */
  name: z.string().max(80),
  width: size,
  depth: size,
  height: size,
  x: coordinate,
  y: coordinate,
  rotation: z.number().finite(),
  /** Height of the underside above the floor. Used by wall items; surface items work it out themselves. */
  elevation: z.number().finite().min(0).max(500),
  color: hex,
  clearance: clearanceSchema,
});

export const layoutSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(60),
  items: z.array(furnitureSchema),
});

export const projectSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.string().min(1),
    name: z.string().min(1).max(80),
    createdAt: z.number(),
    updatedAt: z.number(),
    room: roomSchema,
    openings: z.array(openingSchema),
    /** Different arrangements of the same room. The same item id in two layouts is the same physical piece. */
    layouts: z.array(layoutSchema).min(1),
    activeLayoutId: z.string(),
  })
  .refine((p) => p.layouts.some((l) => l.id === p.activeLayoutId), { message: 'activeLayoutId must exist' });

export type Wall = (typeof WALLS)[number];
export type Category = (typeof CATEGORIES)[number];
export type Placement = (typeof PLACEMENTS)[number];
export type Room = z.infer<typeof roomSchema>;
export type Door = z.infer<typeof doorSchema>;
export type WindowOpening = z.infer<typeof windowSchema>;
export type Opening = z.infer<typeof openingSchema>;
export type Clearance = z.infer<typeof clearanceSchema>;
export type FurnitureItem = z.infer<typeof furnitureSchema>;
export type Layout = z.infer<typeof layoutSchema>;
export type Project = z.infer<typeof projectSchema>;

export const DEFAULT_ROOM: Room = {
  width: 400, length: 400, height: 280, wallThickness: 12, wallColor: '#EBDFD1', floorColor: '#A98868',
};

export function activeLayout(project: Project): Layout {
  const found = project.layouts.find((l) => l.id === project.activeLayoutId) ?? project.layouts[0];
  if (!found) throw new Error('A project always has at least one layout');
  return found;
}
