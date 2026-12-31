import type { Door, Opening, Room, Wall } from '../models/project';
import { type Point, type Polygon, placedRect } from './polygon';

export function wallLength(room: Room, wall: Wall): number {
  return wall === 'north' || wall === 'south' ? room.width : room.length;
}

/** Point on the inner face of a wall, `along` cm from its start and `inward` cm into the room. */
export function wallPoint(room: Room, wall: Wall, along: number, inward = 0): Point {
  switch (wall) {
    case 'north': return { x: along, y: inward };
    case 'south': return { x: along, y: room.length - inward };
    case 'west': return { x: inward, y: along };
    case 'east': return { x: room.width - inward, y: along };
  }
}

/** Floor area directly inside an opening. */
export function openingApron(room: Room, o: Opening, depth: number): Polygon {
  const a = wallPoint(room, o.wall, o.offset), b = wallPoint(room, o.wall, o.offset + o.width, depth);
  return placedRect(0, 0, 0, { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y) });
}

/** The quarter circle a door sweeps inside the room. Null when it opens outwards. */
export function doorSwing(room: Room, door: Door, steps = 14): Polygon | null {
  if (door.swing === 'out') return null;
  const hingeAt = door.hinge === 'start' ? door.offset : door.offset + door.width;
  const dir = door.hinge === 'start' ? 1 : -1;
  const arc: Point[] = [wallPoint(room, door.wall, hingeAt)];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2);
    arc.push(wallPoint(room, door.wall, hingeAt + dir * Math.cos(t) * door.width, Math.sin(t) * door.width));
  }
  return arc;
}

/** Turn an item so its back is against a wall. */
export const ROTATION_FOR_WALL: Record<Wall, number> = { north: 0, east: 90, south: 180, west: 270 };
