import { type Wall, WALLS, type Room } from '@/domain/models/project';
import type { Vec3 } from './models/parts';

/** Room centimetres to 3D metres. The scene is centred on the floor; see the coordinate note in project.ts. */
export function toScene(room: Room, x: number, y: number, up = 0): Vec3 {
  return [(x - room.width / 2) / 100, up / 100, (y - room.length / 2) / 100];
}
export function fromScene(room: Room, x: number, z: number): { x: number; y: number } {
  return { x: x * 100 + room.width / 2, y: z * 100 + room.length / 2 };
}
export const toYaw = (degrees: number): number => (-degrees * Math.PI) / 180;

/** Local frame of each wall: +x along it, +y up, +z into the room. South and west run against the model's direction. */
export function wallFrame(room: Room, wall: Wall): { position: Vec3; yaw: number; length: number; reversed: boolean } {
  const W = room.width / 100, L = room.length / 100;
  switch (wall) {
    case 'north': return { position: [-W / 2, 0, -L / 2], yaw: 0, length: W, reversed: false };
    case 'south': return { position: [W / 2, 0, L / 2], yaw: Math.PI, length: W, reversed: true };
    case 'west': return { position: [-W / 2, 0, L / 2], yaw: Math.PI / 2, length: L, reversed: true };
    case 'east': return { position: [W / 2, 0, -L / 2], yaw: -Math.PI / 2, length: L, reversed: false };
  }
}

export function nearestWall(room: Room, x: number, y: number): Wall {
  const d: Record<Wall, number> = { north: y, south: room.length - y, west: x, east: room.width - x };
  return WALLS.reduce((a, b) => (d[b] < d[a] ? b : a));
}

/** Walls the camera is looking at from behind. Written by the walls, read by things that hang on them. */
export const hiddenWalls: Record<Wall, boolean> = { north: false, east: false, south: false, west: false };
