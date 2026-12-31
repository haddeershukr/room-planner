import type { Category, Clearance, FurnitureItem, Placement } from './project';

/**
 * The furniture library. Dimensions live here and nowhere else.
 * `kind` selects the 2D symbol and the 3D model, so a realistic asset can replace a model later
 * without touching saved projects.
 */
export interface CatalogEntry {
  kind: string;
  category: Category;
  placement: Placement;
  width: number;
  depth: number;
  height: number;
  elevation?: number;
  color: string;
  clearance?: Partial<Clearance>;
}

const OAK = '#C29C70';
const WHITE = '#EFE9DF';

export const CATALOG = [
  { kind: 'bed-single', category: 'bed', placement: 'floor', width: 120, depth: 205, height: 95, color: OAK, clearance: { side: 60 } },
  { kind: 'bed-double', category: 'bed', placement: 'floor', width: 160, depth: 200, height: 95, color: OAK, clearance: { side: 60 } },
  { kind: 'wardrobe', category: 'wardrobe', placement: 'floor', width: 160, depth: 60, height: 220, color: WHITE, clearance: { front: 60 } },
  { kind: 'wardrobe-sliding', category: 'wardrobe', placement: 'floor', width: 200, depth: 60, height: 230, color: '#9AA583', clearance: { front: 50 } },
  { kind: 'nightstand', category: 'nightstand', placement: 'floor', width: 45, depth: 40, height: 50, color: OAK, clearance: { front: 30 } },
  { kind: 'desk', category: 'desk', placement: 'floor', width: 160, depth: 60, height: 75, color: OAK, clearance: { front: 70 } },
  { kind: 'chair', category: 'chair', placement: 'floor', width: 56, depth: 56, height: 88, color: '#B9C2A4' },
  { kind: 'stool', category: 'chair', placement: 'floor', width: 36, depth: 36, height: 46, color: '#7A3A52' },
  { kind: 'vanity', category: 'dresser', placement: 'floor', width: 80, depth: 45, height: 140, color: OAK, clearance: { front: 60 } },
  { kind: 'dresser', category: 'dresser', placement: 'floor', width: 100, depth: 45, height: 80, color: OAK, clearance: { front: 60 } },
  { kind: 'bookcase', category: 'bookcase', placement: 'floor', width: 80, depth: 30, height: 190, color: OAK, clearance: { front: 40 } },
  { kind: 'bookcase-low', category: 'bookcase', placement: 'floor', width: 160, depth: 30, height: 75, color: OAK, clearance: { front: 40 } },
  { kind: 'sofa', category: 'sofa', placement: 'floor', width: 170, depth: 85, height: 72, color: '#EDE4D6', clearance: { front: 45 } },
  { kind: 'armchair', category: 'sofa', placement: 'floor', width: 80, depth: 80, height: 75, color: '#D9B8A6', clearance: { front: 40 } },
  { kind: 'cabinet', category: 'storage', placement: 'floor', width: 70, depth: 40, height: 75, color: '#9AA583', clearance: { front: 45 } },
  { kind: 'basket', category: 'storage', placement: 'floor', width: 38, depth: 38, height: 40, color: '#C8A878' },
  { kind: 'mirror-standing', category: 'mirror', placement: 'floor', width: 55, depth: 12, height: 170, color: OAK, clearance: { front: 60 } },
  { kind: 'mirror-round', category: 'mirror', placement: 'wall', width: 60, depth: 4, height: 60, elevation: 110, color: '#CF5B2B' },
  { kind: 'rug', category: 'rug', placement: 'rug', width: 170, depth: 120, height: 1.5, color: '#E9DCC8' },
  { kind: 'rug-cloud', category: 'rug', placement: 'rug', width: 150, depth: 110, height: 1.5, color: '#E6D5BC' },
  { kind: 'plant', category: 'decor', placement: 'floor', width: 42, depth: 42, height: 95, color: '#6E8450' },
  { kind: 'floor-lamp', category: 'decor', placement: 'floor', width: 34, depth: 34, height: 150, color: '#F3DDB8' },
  { kind: 'table-lamp', category: 'decor', placement: 'surface', width: 20, depth: 20, height: 34, color: '#F6E3C2' },
  { kind: 'plant-small', category: 'decor', placement: 'surface', width: 24, depth: 24, height: 30, color: '#6E8450' },
  { kind: 'monitor', category: 'decor', placement: 'surface', width: 60, depth: 20, height: 46, color: '#2F2D2B' },
  { kind: 'laptop', category: 'decor', placement: 'surface', width: 32, depth: 24, height: 21, color: '#C9C7C2' },
  { kind: 'books', category: 'decor', placement: 'surface', width: 22, depth: 16, height: 9, color: '#7A3A52' },
  { kind: 'wall-shelf', category: 'decor', placement: 'wall', width: 160, depth: 22, height: 28, elevation: 150, color: OAK },
  { kind: 'poster', category: 'decor', placement: 'wall', width: 60, depth: 3, height: 80, elevation: 120, color: OAK },
] as const satisfies readonly CatalogEntry[];

export type CatalogKind = (typeof CATALOG)[number]['kind'];

const BY_KIND = new Map<string, CatalogEntry>(CATALOG.map((e) => [e.kind, e]));

export function catalogEntry(kind: string): CatalogEntry | undefined {
  return BY_KIND.get(kind);
}

type Overrides = Partial<Omit<FurnitureItem, 'id' | 'kind'>> & { id: string };

export function itemFromCatalog(kind: CatalogKind, over: Overrides): FurnitureItem {
  const e = BY_KIND.get(kind);
  if (!e) throw new Error(`Unknown furniture kind: ${kind}`);
  return {
    kind: e.kind, category: e.category, placement: e.placement, name: '',
    width: e.width, depth: e.depth, height: e.height, x: 0, y: 0, rotation: 0,
    elevation: e.elevation ?? 0, color: e.color,
    clearance: { front: e.clearance?.front ?? 0, side: e.clearance?.side ?? 0 },
    ...over,
  };
}
