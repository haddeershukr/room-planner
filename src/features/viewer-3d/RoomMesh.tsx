import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { type Door, type Opening, type Room, WALLS, type Wall, type WindowOpening } from '@/domain/models/project';
import { material, shade } from './materials';
import { BRASS, Ball, Box, Cylinder, useGeometry } from './models/parts';
import { hiddenWalls, wallFrame } from './space';
import { FLOOR_TILE, floorTexture } from './textures';

export const RoomMesh = memo(function RoomMesh({ room, openings }: { room: Room; openings: readonly Opening[] }) {
  return (
    <group>
      <Floor room={room} />
      {WALLS.map((w) => <WallMesh key={w} room={room} wall={w} openings={openings.filter((o) => o.wall === w)} />)}
    </group>
  );
});

function Floor({ room }: { room: Room }) {
  const W = room.width / 100, L = room.length / 100, T = room.wallThickness / 100;
  const g = useMemo(() => {
    const plane = new THREE.PlaneGeometry(W + T * 2, L + T * 2).rotateX(-Math.PI / 2);
    const p = plane.getAttribute('position'), uv = plane.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / FLOOR_TILE, p.getZ(i) / FLOOR_TILE);
    return plane;
  }, [W, L, T]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: floorTexture(), color: room.floorColor, roughness: 0.55 }), [room.floorColor]);
  return <mesh geometry={g} material={m} receiveShadow name="floor" />;
}

const eye = new THREE.Vector3();

function WallMesh({ room, wall, openings }: { room: Room; wall: Wall; openings: Opening[] }) {
  const ref = useRef<THREE.Group>(null);
  const { position, yaw, length, reversed } = wallFrame(room, wall);
  const H = room.height / 100, T = room.wallThickness / 100;
  const ends = wall === 'north' || wall === 'south' ? T : 0; // these two close the corners
  /** Opening rectangle in wall metres, kept inside the wall so a bad value cannot break the mesh. */
  const holes = openings.map((o) => {
    const w = o.width / 100, start = o.offset / 100, y0 = o.type === 'window' ? o.sill / 100 : 0;
    const x0 = Math.max(0, reversed ? length - start - w : start), x1 = Math.min(length, reversed ? length - start : start + w);
    return { o, x0, x1, y0, y1: Math.min(H - 0.01, y0 + o.height / 100) };
  }).filter((h) => h.x1 - h.x0 > 0.05 && h.y1 - h.y0 > 0.05);
  const key = JSON.stringify([length, H, T, holes.map((h) => [h.x0, h.x1, h.y0, h.y1])]);

  const geometry = useGeometry(() => {
    const s = new THREE.Shape();
    // Doors cut the outline itself, because a hole may not touch the edge of a shape.
    const doors = holes.filter((h) => h.y0 <= 0.001).sort((a, b) => a.x0 - b.x0);
    s.moveTo(-ends, 0);
    let reach = -ends;
    for (const d of doors) {
      if (d.x0 < reach) continue;
      s.lineTo(d.x0, 0); s.lineTo(d.x0, d.y1); s.lineTo(d.x1, d.y1); s.lineTo(d.x1, 0);
      reach = d.x1;
    }
    s.lineTo(length + ends, 0); s.lineTo(length + ends, H); s.lineTo(-ends, H); s.closePath();
    for (const h of holes.filter((x) => x.y0 > 0.001)) {
      const p = new THREE.Path();
      p.moveTo(h.x0, h.y0); p.lineTo(h.x0, h.y1); p.lineTo(h.x1, h.y1); p.lineTo(h.x1, h.y0); p.closePath();
      s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
    g.translate(0, 0, -T);
    return g;
  }, [key]);

  useFrame(({ camera }) => {
    if (!ref.current) return;
    ref.current.parent!.worldToLocal(eye.copy(camera.position)).sub(ref.current.position).applyAxisAngle(ref.current.up, -yaw);
    const hidden = eye.z < -0.02;
    hiddenWalls[wall] = hidden;
    ref.current.visible = !hidden;
  });

  const skirting = shade(room.wallColor, 0.55);
  const solid: Array<[number, number]> = [];
  let from = 0;
  for (const d of holes.filter((h) => h.y0 <= 0.001).sort((a, b) => a.x0 - b.x0)) { if (d.x0 - 0.05 > from) solid.push([from, d.x0 - 0.05]); from = d.x1 + 0.05; }
  if (from < length) solid.push([from, length]);

  return (
    <group ref={ref} position={position} rotation={[0, yaw, 0]}>
      {geometry ? <mesh geometry={geometry} material={material('plain', room.wallColor)} castShadow receiveShadow /> : null}
      <mesh position={[length / 2, H + 0.001, -T / 2]} rotation={[-Math.PI / 2, 0, 0]} material={material('plain', shade(room.wallColor, -0.3))}><planeGeometry args={[length + ends * 2, T]} /></mesh>
      {solid.map(([a, b]) => <Box key={a} size={[b - a, 0.075, 0.014]} at={[(a + b) / 2, 0.0375, 0.007]} r={0.004} color={skirting} finish="paint" />)}
      {holes.map((h) => (
        <group key={h.o.id} position={[h.x0, h.y0, 0]}>
          {h.o.type === 'door'
            ? <DoorMesh door={h.o} w={h.x1 - h.x0} h={h.y1 - h.y0} t={T} handleRight={(h.o.hinge === 'start') !== reversed} color={skirting} />
            : <WindowMesh window={h.o} w={h.x1 - h.x0} h={h.y1 - h.y0} t={T} top={H - h.y0} />}
        </group>
      ))}
    </group>
  );
}

function DoorMesh({ w, h, t, handleRight, color }: { door: Door; w: number; h: number; t: number; handleRight: boolean; color: string }) {
  const leaf = '#ece4d8', x = handleRight ? w - 0.08 : 0.08;
  return (
    <group>
      {[-0.025, w + 0.025].map((px) => <Box key={px} size={[0.05, h + 0.05, t + 0.03]} at={[px, (h + 0.05) / 2, -t / 2]} color={color} finish="paint" />)}
      <Box size={[w + 0.1, 0.05, t + 0.03]} at={[w / 2, h + 0.025, -t / 2]} color={color} finish="paint" />
      <Box size={[w - 0.006, h - 0.006, 0.04]} at={[w / 2, h / 2, -0.035]} color={leaf} finish="paint" />
      {([[0.56, 0.36], [0.17, 0.24]] as const).map(([c, s]) => <Box key={c} size={[w * 0.66, h * s * 0.96, 0.012]} at={[w / 2, h * (c + s / 4), -0.012]} r={0.005} color={shade(leaf, -0.06)} finish="paint" />)}
      <Box size={[0.036, 0.15, 0.006]} at={[x, 1.02, -0.012]} color={BRASS} finish="metal" />
      <Box size={[0.115, 0.016, 0.016]} at={[x + (handleRight ? -0.045 : 0.045), 1.05, 0.02]} r={0.006} color={BRASS} finish="metal" />
    </group>
  );
}

function curtain(w: number, h: number, folds: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, folds * 10, 6), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5; p.setZ(i, Math.sin(u * folds * 6.283 + v) * 0.02 * (1.15 - v * 0.4)); }
  g.computeVertexNormals();
  return g;
}
const sheer = new THREE.MeshStandardMaterial({ color: '#fbf4e8', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.86 });
const daylight = new THREE.MeshBasicMaterial({ color: '#fdf6e6' });

function WindowMesh({ w, h, t, top }: { window: WindowOpening; w: number; h: number; t: number; top: number }) {
  const frame = '#fbf7ef', side = Math.min(0.34, w * 0.27), drop = h + 0.1, rise = Math.min(0.16, Math.max(0.02, top - h - 0.04));
  const cloth = useGeometry(() => curtain(side, drop + rise, 5), [side, drop, rise]);
  const rodY = h + rise + 0.012;
  return (
    <group>
      <mesh position={[w / 2, h / 2, -t * 0.7]} material={daylight}><planeGeometry args={[w, h]} /></mesh>
      {[0.02, w / 2, w - 0.02].map((x) => <Box key={x} size={[0.045, h, 0.05]} at={[x, h / 2, -t * 0.55]} color={frame} finish="paint" />)}
      {[0.02, h - 0.02].map((y) => <Box key={y} size={[w, 0.045, 0.052]} at={[w / 2, y, -t * 0.55]} color={frame} finish="paint" />)}
      <Box size={[w + 0.08, 0.022, t * 0.6 + 0.05]} at={[w / 2, -0.012, -t * 0.12]} color={frame} finish="paint" />
      {[0, 1].map((i) => <mesh key={i} geometry={cloth!} material={sheer} position={[i ? w - side / 2 + 0.1 : side / 2 - 0.1, (rise - 0.1) / 2 + h / 2, 0.06]} receiveShadow />)}
      <Cylinder radius={0.009} height={w + 0.36} at={[w / 2, rodY, 0.06]} rotation={[0, 0, Math.PI / 2]} finish="metal" color={BRASS} />
      {[-0.18, w + 0.18].map((x) => <Ball key={x} radius={0.018} at={[x, rodY, 0.06]} color={BRASS} />)}
    </group>
  );
}
