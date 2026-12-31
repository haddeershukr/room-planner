import { useEffect, useMemo } from 'react';
import type * as THREE from 'three';
import { type Axis, plank } from '../geometry';
import { type Finish, material } from '../materials';

export type Vec3 = [number, number, number];

/** Geometry built in code belongs to its component and is freed with it. */
export function useGeometry(make: () => THREE.BufferGeometry | null, deps: readonly unknown[]): THREE.BufferGeometry | null {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, deps);
  useEffect(() => () => g?.dispose(), [g]);
  return g;
}

export function Shape({ geometry, finish, color, position = [0, 0, 0], rotation = [0, 0, 0], cast = true }: { geometry: THREE.BufferGeometry | null; finish: Finish; color: string; position?: Vec3; rotation?: Vec3; cast?: boolean }) {
  return geometry ? <mesh geometry={geometry} material={material(finish, color)} position={position} rotation={rotation} castShadow={cast} receiveShadow /> : null;
}

/** Woven textures repeat many times where wood grain runs once. */
const DENSITY: Partial<Record<Finish, number>> = { cloth: 5, weave: 7, knit: 7, gingham: 5 };

/** A box from its size and centre, in metres. */
export function Box({ size, at, r = 0.004, grain = 'x', finish = 'wood', color, rotation }: { size: Vec3; at: Vec3; r?: number; grain?: Axis; finish?: Finish; color: string; rotation?: Vec3 }) {
  const [w, h, d] = size;
  const g = useGeometry(() => plank(Math.max(0.002, w), Math.max(0.002, h), Math.max(0.002, d), r, grain, (at[0] * 3.1 + at[1] * 1.7) % 1, DENSITY[finish] ?? 1), [w, h, d, r, grain, finish, at[0], at[1]]);
  return <Shape geometry={g} finish={finish} color={color} position={at} {...(rotation ? { rotation } : {})} />;
}

export function Cylinder({ radius, top, height, at, finish = 'wood', color, rotation }: { radius: number; top?: number; height: number; at: Vec3; finish?: Finish; color: string; rotation?: Vec3 }) {
  return (
    <mesh position={at} rotation={rotation ?? [0, 0, 0]} material={material(finish, color)} castShadow receiveShadow>
      <cylinderGeometry args={[top ?? radius, radius, height, 28]} />
    </mesh>
  );
}

export function Ball({ radius, at, finish = 'metal', color, squash = 1 }: { radius: number; at: Vec3; finish?: Finish; color: string; squash?: number }) {
  return <mesh position={at} scale={[1, squash, 1]} material={material(finish, color)} castShadow><sphereGeometry args={[radius, 24, 16]} /></mesh>;
}

export const BRASS = '#b48a52';
export const Knob = ({ at }: { at: Vec3 }) => <Ball radius={0.011} at={at} color={BRASS} />;

/** Drawer or door fronts laid out in a grid over a face at z. */
export function Fronts({ x0, x1, y0, y1, z, cols, rows, color, finish = 'wood', gap = 0.005, handle = 'knob', grain = 'x' }: {
  x0: number; x1: number; y0: number; y1: number; z: number; cols: number; rows: number; color: string; finish?: Finish; gap?: number; handle?: 'knob' | 'bar' | 'none'; grain?: Axis;
}) {
  const w = (x1 - x0) / cols, h = (y1 - y0) / rows;
  return Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), x = x0 + (c + 0.5) * w, y = y0 + (r + 0.5) * h;
    return (
      <group key={i}>
        <Box size={[w - gap, h - gap, 0.016]} at={[x, y, z + 0.007]} r={0.003} color={color} finish={finish} grain={grain} />
        {handle === 'knob' ? <Knob at={[x, y, z + 0.024]} /> : handle === 'bar' ? <Box size={[Math.min(0.14, w * 0.4), 0.008, 0.012]} at={[x, y + h * 0.28, z + 0.02]} color={BRASS} finish="metal" /> : null}
      </group>
    );
  });
}
