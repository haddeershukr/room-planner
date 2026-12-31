import { createId } from '@/utils/id';
import { footprint } from './geometry/item';
import { ROTATION_FOR_WALL, wallLength, wallPoint } from './geometry/walls';
import { boundsOf } from './geometry/polygon';
import { type CatalogKind, itemFromCatalog } from './models/catalog';
import { type FurnitureItem, type Opening, type Project, type Room, WALLS, activeLayout } from './models/project';
import { validateItems, validateOpenings } from './validation/validate';

/** Pure edits: project in, new project out. The store adds history and saving around them. */

export function mapItems(p: Project, fn: (items: FurnitureItem[]) => FurnitureItem[]): Project {
  const current = activeLayout(p);
  return { ...p, layouts: p.layouts.map((l) => (l.id === current.id ? { ...l, items: fn(l.items) } : l)) };
}

export function patchItem(p: Project, id: string, patch: Partial<FurnitureItem>): Project {
  return mapItems(p, (items) => items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
}

export function removeItem(p: Project, id: string): Project {
  return mapItems(p, (items) => items.filter((i) => i.id !== id));
}

/** Put a new piece where it causes no error, back to a wall when it belongs there. Falls back to the centre. */
export function placeNew(item: FurnitureItem, p: Project): FurnitureItem {
  const { room, openings } = p;
  const { items } = activeLayout(p);
  const centre = { x: Math.round(room.width / 2), y: Math.round(room.length / 2) };
  if (item.placement === 'rug') return { ...item, ...centre };
  if (item.placement === 'surface') {
    const host = items.find((i) => ['desk', 'nightstand', 'dresser', 'storage', 'bookcase'].includes(i.category) && i.height <= 125);
    if (host) return { ...item, x: host.x, y: host.y, rotation: host.rotation };
    return { ...item, ...centre };
  }
  let best: { item: FurnitureItem; score: number } | null = null;
  const consider = (candidate: FurnitureItem): boolean => {
    const mine = validateItems(room, openings, [...items, candidate]).filter((i) => i.itemIds.includes(candidate.id));
    const score = mine.reduce((s, i) => s + (i.severity === 'error' ? 100 : 1), 0);
    if (!best || score < best.score) best = { item: candidate, score };
    return score === 0;
  };
  for (const wall of WALLS) {
    const length = wallLength(room, wall);
    for (let at = item.width / 2; at <= length - item.width / 2 + 0.01; at += 20) {
      const pt = wallPoint(room, wall, at, item.depth / 2);
      if (consider({ ...item, ...pt, rotation: ROTATION_FOR_WALL[wall] })) return best!.item;
    }
  }
  consider({ ...item, ...centre });
  return best!.item;
}

export function addItem(p: Project, kind: CatalogKind, over: Partial<FurnitureItem> = {}): { project: Project; id: string } {
  const item = placeNew(itemFromCatalog(kind, { ...over, id: createId('item') }), p);
  return { project: mapItems(p, (items) => [...items, item]), id: item.id };
}

export function duplicateItem(p: Project, id: string): { project: Project; id: string } | null {
  const source = activeLayout(p).items.find((i) => i.id === id);
  if (!source) return null;
  const copy: FurnitureItem = { ...source, id: createId('item') };
  const b = boundsOf(footprint(source));
  const step = b.maxX - b.minX;
  // Beside the original when it fits, otherwise wherever there is room.
  const beside = [source.x + step, source.x - step].map((x) => ({ ...copy, x })).find((c) =>
    validateItems(p.room, p.openings, [...activeLayout(p).items, c]).every((i) => i.severity !== 'error' || !i.itemIds.includes(c.id)));
  const placed = beside ?? placeNew(copy, p);
  return { project: mapItems(p, (items) => [...items, placed]), id: placed.id };
}

export function patchRoom(p: Project, patch: Partial<Room>): Project {
  return { ...p, room: { ...p.room, ...patch } };
}

export function patchOpening(p: Project, id: string, patch: Partial<Opening>): Project {
  return { ...p, openings: p.openings.map((o) => (o.id === id ? ({ ...o, ...patch } as Opening) : o)) };
}

export function removeOpening(p: Project, id: string): Project {
  return { ...p, openings: p.openings.filter((o) => o.id !== id) };
}

/** First free stretch of wall, so a new door or window never starts out invalid when there is room for it. */
export function addOpening(p: Project, type: Opening['type']): { project: Project; id: string } {
  const id = createId(type);
  const base: Opening = type === 'door'
    ? { id, type, wall: 'south', offset: 0, width: 90, height: Math.min(210, p.room.height), hinge: 'start', swing: 'in' }
    : { id, type, wall: 'north', offset: 0, width: 120, height: 110, sill: 95 };
  const walls = type === 'door' ? (['south', 'west', 'east', 'north'] as const) : (['north', 'east', 'west', 'south'] as const);
  for (const wall of walls) {
    const length = wallLength(p.room, wall);
    const starts = type === 'window' ? [Math.round((length - base.width) / 2)] : [];
    for (let at = 20; at + base.width <= length; at += 10) starts.push(at);
    for (const offset of starts) {
      const candidate = { ...base, wall, offset };
      const bad = validateOpenings(p.room, [...p.openings, candidate]).some((i) => i.openingIds.includes(id));
      if (!bad) return { project: { ...p, openings: [...p.openings, candidate] }, id };
    }
  }
  return { project: { ...p, openings: [...p.openings, base] }, id };
}

/** A new arrangement starts as a copy: same pieces, same ids, so the 3D view can slide them between layouts. */
export function addLayout(p: Project): Project {
  const from = activeLayout(p);
  const id = createId('layout');
  const used = new Set(p.layouts.map((l) => l.name));
  let n = p.layouts.length + 1;
  while (used.has(String(n))) n += 1;
  return { ...p, layouts: [...p.layouts, { id, name: String(n), items: from.items.map((i) => ({ ...i })) }], activeLayoutId: id };
}

export function removeLayout(p: Project, id: string): Project {
  if (p.layouts.length < 2) return p;
  const at = p.layouts.findIndex((l) => l.id === id);
  if (at < 0) return p;
  const layouts = p.layouts.filter((l) => l.id !== id);
  const next = layouts[Math.max(0, at - 1)]!;
  return { ...p, layouts, activeLayoutId: p.activeLayoutId === id ? next.id : p.activeLayoutId };
}
