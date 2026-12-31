import { useMemo } from 'react';
import * as THREE from 'three';
import { bookRow, cloudShape, cushion, flatShape, flutes, leaves, plank } from '../geometry';
import { material, shade } from '../materials';
import { artTexture, seedOf } from '../textures';
import { Legs } from './bedroom';
import { BRASS, Box, Cylinder, Fronts, Shape, useGeometry } from './parts';
import type { ModelProps } from './types';

export function Desk({ w, d, h, color }: ModelProps) {
  const drawers = w >= 1.2, dw = Math.min(0.42, w * 0.32);
  return (
    <group>
      <Box size={[w, 0.028, d]} at={[0, h - 0.014, 0]} r={0.008} color={color} />
      {drawers ? (
        <group>
          <Box size={[dw - 0.02, h - 0.06, d - 0.06]} at={[-w / 2 + dw / 2, (h - 0.03) / 2 + 0.015, -0.01]} r={0.006} color="#f5efe5" finish="paint" />
          <Fronts x0={-w / 2 + 0.015} x1={-w / 2 + dw - 0.015} y0={0.05} y1={h - 0.035} z={d / 2 - 0.042} cols={1} rows={3} color="#faf5ec" finish="paint" handle="bar" />
          {[-1, 1].map((s) => <Cylinder key={s} radius={0.013} top={0.018} height={h - 0.028} at={[w / 2 - 0.05, (h - 0.028) / 2, s * (d / 2 - 0.05)]} color={color} />)}
        </group>
      ) : <Legs w={w} d={d} h={h - 0.028} color={color} radius={0.018} inset={0.05} />}
      <group position={[drawers ? dw / 2 : 0, h, d * 0.16]}>
        <Box size={[0.36, 0.014, 0.12]} at={[0, 0.007, 0]} r={0.006} color="#f7f2e9" finish="paint" />
        <Box size={[0.33, 0.005, 0.095]} at={[0, 0.0155, 0]} r={0.002} color="#e3dccf" finish="paint" />
        <Box size={[0.058, 0.026, 0.095]} at={[0.27, 0.013, 0.005]} r={0.012} color="#fbf7f0" finish="paint" />
      </group>
    </group>
  );
}

export function Chair({ w, d, h, color }: ModelProps) {
  const seatY = Math.min(0.47, h * 0.54), r = Math.min(w, d) / 2;
  const seat = useGeometry(() => cushion(w * 0.92, 0.12, d * 0.86, 3, 5), [w, d]);
  const back = useGeometry(() => {
    const g = cushion(w * 0.84, 0.09, h - seatY - 0.02, 5, 4);
    g.rotateX(Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + ((p.getX(i) / (w * 0.42)) ** 2) * 0.06);
    g.computeVertexNormals();
    return g;
  }, [w, h, seatY]);
  return (
    <group>
      <Shape geometry={seat} finish="cloth" color={color} position={[0, seatY, 0.03]} />
      <Shape geometry={back} finish="cloth" color={color} position={[0, seatY + (h - seatY) / 2 + 0.03, -d / 2 + 0.05]} rotation={[-0.12, 0, 0]} />
      <Box size={[0.05, 0.24, 0.02]} at={[0, seatY + 0.03, -d / 2 + 0.03]} color="#e8e1d6" finish="paint" />
      <Cylinder radius={0.024} height={seatY - 0.12} at={[0, (seatY - 0.12) / 2 + 0.07, 0.02]} finish="metal" color="#cfc6b8" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <Box size={[r * 0.86, 0.022, 0.035]} at={[r * 0.44, 0.075, 0]} r={0.01} color="#e8e1d6" finish="paint" />
            <mesh position={[r * 0.84, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={material('plain', '#3a3531')} castShadow><cylinderGeometry args={[0.03, 0.03, 0.035, 16]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Stool({ w, d, h, color }: ModelProps) {
  const r = Math.min(w, d) / 2;
  const seat = useMemo(() => new THREE.LatheGeometry([[0, 0], [r * 0.9, 0], [r, 0.025], [r, 0.06], [r * 0.93, 0.082], [r * 0.6, 0.092], [0, 0.094]].map(([x, y]) => new THREE.Vector2(x, y)), 40), [r]);
  return (
    <group>
      <Shape geometry={seat} finish="cloth" color={color} position={[0, h - 0.094, 0]} />
      {[0, 1, 2].map((i) => {
        const a = i * 2.094 + 0.5, x = Math.cos(a) * r * 0.62, z = Math.sin(a) * r * 0.62;
        return <Cylinder key={i} radius={0.009} top={0.013} height={h - 0.08} at={[x, (h - 0.08) / 2, z]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} color="#c29c70" />;
      })}
    </group>
  );
}

export function Bookcase({ w, d, h, color, id }: ModelProps) {
  const t = 0.018, cols = Math.max(1, Math.round(w / 0.4)), rows = Math.max(1, Math.round((h - 0.06) / 0.345));
  const cw = (w - t) / cols, rh = (h - 0.05 - t) / rows, seed = seedOf(id);
  const books = useMemo(() => Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), k = (seed + i * 7) % 5;
    const x0 = -w / 2 + t + c * cw + 0.006, x1 = x0 + cw - t - 0.012;
    return bookRow(x0, k === 1 ? x0 + (x1 - x0) * 0.55 : x1, 0.05 + t + r * rh, d / 2 - 0.035, rh - t - 0.03, d - 0.06, seed + i * 101);
  }), [w, d, cols, rows, cw, rh, seed]);
  const spine = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), []);
  return (
    <group>
      <Box size={[w, t, d]} at={[0, h - t / 2, 0]} color={color} />
      <Box size={[w - 0.02, h - 0.06, 0.008]} at={[0, h / 2 + 0.02, -d / 2 + 0.006]} color={shade(color, -0.08)} grain="y" />
      <Box size={[w - 0.04, 0.05, d - 0.04]} at={[0, 0.025, -0.01]} color={shade(color, -0.4)} finish="paint" />
      {Array.from({ length: cols + 1 }, (_, i) => <Box key={i} size={[t, h - 0.05 - t, d - 0.002]} at={[-w / 2 + t / 2 + i * cw, 0.05 + (h - 0.05 - t) / 2, 0]} r={0.002} color={color} grain="y" />)}
      {Array.from({ length: rows }, (_, i) => <Box key={i} size={[w - t, t, d - 0.006]} at={[0, 0.05 + t / 2 + i * rh, 0]} r={0.002} color={color} />)}
      {books.map((g, i) => (g ? <mesh key={i} geometry={g} material={spine} castShadow receiveShadow /> : null))}
    </group>
  );
}

export function Sofa({ w, d, h, color }: ModelProps) {
  const arm = Math.min(0.2, w * 0.17), seatH = Math.min(0.42, h * 0.58), backD = d * 0.27;
  const seats = Math.max(1, Math.round((w - arm * 2) / 0.7)), sw = (w - arm * 2) / seats;
  const seat = useGeometry(() => plank(sw - 0.006, 0.17, d - backD + 0.02, 0.06, 'x'), [sw, d, backD]);
  const back = useGeometry(() => { const g = cushion(sw * 0.98, 0.2, h - seatH + 0.08, 9, 5); g.rotateX(Math.PI / 2); return g; }, [sw, h, seatH]);
  const loose = useGeometry(() => cushion(0.42, 0.15, 0.42, 4), []);
  return (
    <group>
      <Box size={[w - 0.02, seatH - 0.12, d - 0.02]} at={[0, 0.03 + (seatH - 0.12) / 2, 0]} r={0.05} color={color} finish="cloth" />
      <Box size={[w, h - 0.05, backD * 0.72]} at={[0, 0.03 + (h - 0.05) / 2, -d / 2 + backD * 0.36]} r={0.08} color={color} finish="cloth" />
      {[-1, 1].map((s) => <Box key={s} size={[arm, seatH + 0.15, d]} at={[s * (w / 2 - arm / 2), 0.03 + (seatH + 0.15) / 2, 0]} r={0.08} color={color} finish="cloth" />)}
      {Array.from({ length: seats }, (_, i) => {
        const x = -w / 2 + arm + (i + 0.5) * sw;
        return (
          <group key={i}>
            <Shape geometry={seat} finish="cloth" color={shade(color, 0.2)} position={[x, seatH - 0.045, backD / 2]} />
            <Shape geometry={back} finish="cloth" color={shade(color, 0.12)} position={[x, seatH + (h - seatH) / 2 + 0.03, -d / 2 + backD]} rotation={[-0.16, 0, 0]} />
          </group>
        );
      })}
      <Shape geometry={loose} finish="gingham" color="#ffffff" position={[w / 2 - arm - 0.2, seatH + 0.2, -d / 2 + backD + 0.2]} rotation={[1.0, 0, 0.3]} />
    </group>
  );
}

export function Cabinet({ w, d, h, color }: ModelProps) {
  const n = Math.max(1, Math.round(w / 0.4)), dw = w / n;
  const ribs = useGeometry(() => flutes(dw - 0.03, h - 0.12), [dw, h]);
  return (
    <group>
      <Box size={[w, h - 0.07, d - 0.02]} at={[0, 0.05 + (h - 0.07) / 2, -0.01]} color={shade(color, -0.08)} finish="paint" />
      <Box size={[w, 0.024, d]} at={[0, h - 0.012, 0]} r={0.006} color="#c29c70" />
      <Box size={[w - 0.04, 0.05, d - 0.06]} at={[0, 0.025, -0.01]} color={shade(color, -0.4)} finish="paint" />
      {Array.from({ length: n }, (_, i) => <Shape key={i} geometry={ribs} finish="paint" color={color} position={[-w / 2 + (i + 0.5) * dw, 0.05 + (h - 0.08) / 2, d / 2 - 0.018]} />)}
      {n > 1 ? [-1, 1].map((s) => <Box key={s} size={[0.007, 0.15, 0.012]} at={[s * 0.012, h * 0.58, d / 2 - 0.004]} color={BRASS} finish="metal" />) : null}
    </group>
  );
}

export function Basket({ w, d, h, color }: ModelProps) {
  const r = Math.min(w, d) / 2;
  const body = useMemo(() => new THREE.LatheGeometry([[0, 0], [r * 0.8, 0], [r * 0.95, h * 0.3], [r, h * 0.7], [r * 0.94, h], [r * 0.88, h], [r * 0.93, h * 0.7], [r * 0.86, h * 0.35], [0, h * 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 40), [r, h]);
  const cloth = useGeometry(() => cushion(r * 1.5, 0.14, r * 1.4, 6), [r]);
  return <group><Shape geometry={body} finish="weave" color={color} /><Shape geometry={cloth} finish="cloth" color="#f5ede0" position={[0, h * 0.86, 0]} /></group>;
}

export function Rug({ w, d, color, cloud }: ModelProps & { cloud?: boolean }) {
  const rounded = (a: number, b: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-a / 2 + r, -b / 2); s.lineTo(a / 2 - r, -b / 2); s.quadraticCurveTo(a / 2, -b / 2, a / 2, -b / 2 + r); s.lineTo(a / 2, b / 2 - r); s.quadraticCurveTo(a / 2, b / 2, a / 2 - r, b / 2); s.lineTo(-a / 2 + r, b / 2); s.quadraticCurveTo(-a / 2, b / 2, -a / 2, b / 2 - r); s.lineTo(-a / 2, -b / 2 + r); s.quadraticCurveTo(-a / 2, -b / 2, -a / 2 + r, -b / 2); return s; };
  const layer = (inset: number) => (cloud ? cloudShape(w, d, inset) : rounded(w - inset * 2, d - inset * 2, Math.max(0.01, 0.06 - inset * 0.4)));
  const m = Math.min(w, d);
  const outer = useGeometry(() => flatShape(layer(0), 0.012), [w, d, cloud]);
  const line = useGeometry(() => flatShape(layer(m * 0.085), 0.002, 0.0005), [w, d, cloud]);
  const inner = useGeometry(() => flatShape(layer(m * 0.085 + 0.009), 0.003, 0.0005), [w, d, cloud]);
  return (
    <group>
      <Shape geometry={outer} finish="knit" color={color} position={[0, 0.001, 0]} cast={false} />
      <Shape geometry={line} finish="plain" color="#4a3d32" position={[0, 0.0135, 0]} cast={false} />
      <Shape geometry={inner} finish="knit" color={shade(color, 0.28)} position={[0, 0.0142, 0]} cast={false} />
    </group>
  );
}

export function Plant({ w, d, h, color, id, small }: ModelProps & { small?: boolean }) {
  const r = Math.min(w, d) / 2, pot = small ? h * 0.42 : Math.min(0.3, h * 0.32), pr = small ? r * 0.52 : r * 0.6;
  const seed = seedOf(id);
  const foliage = useGeometry(() => leaves(small ? 16 : 20, h - pot, r * 0.42, r * (small ? 1.05 : 0.95), r * (small ? 0.24 : 0.23), seed), [h, pot, r, seed, small]);
  const vase = useMemo(() => new THREE.LatheGeometry([[0, 0], [pr * 0.78, 0], [pr, pot * 0.9], [pr * 0.98, pot], [pr * 0.86, pot], [pr * 0.84, pot * 0.88], [0, pot * 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 36), [pr, pot]);
  return (
    <group>
      <Shape geometry={vase} finish="plain" color="#efe5d6" />
      <Cylinder radius={pr * 0.84} height={0.004} at={[0, pot * 0.89, 0]} finish="plain" color="#4a382a" />
      <Shape geometry={foliage} finish="leaf" color={color} position={[0, pot * 0.85, 0]} />
    </group>
  );
}

export function Monitor({ w, d, h, color }: ModelProps) {
  const sh = Math.min(h - 0.1, w * 0.62), y = h - sh / 2;
  return (
    <group>
      <Box size={[w, sh, 0.022]} at={[0, y, 0]} r={0.008} color={color} finish="paint" />
      <mesh position={[0, y, 0.0125]} material={material('screen', '#ffffff')}><planeGeometry args={[w - 0.022, sh - 0.022]} /></mesh>
      <Box size={[0.045, h - sh * 0.5, 0.012]} at={[0, (h - sh * 0.5) / 2, -0.02]} color="#d8d2c8" finish="metal" />
      <Box size={[w * 0.36, 0.01, d]} at={[0, 0.005, -0.01]} r={0.004} color="#d8d2c8" finish="metal" />
    </group>
  );
}

export function Laptop({ w, d, h, color }: ModelProps) {
  return (
    <group>
      <Box size={[w, 0.014, d]} at={[0, 0.007, 0]} r={0.005} color={color} finish="metal" />
      <Box size={[w * 0.84, 0.002, d * 0.5]} at={[0, 0.0148, -d * 0.12]} r={0.0005} color="#3a3633" finish="plain" />
      <group position={[0, 0.012, -d / 2 + 0.004]} rotation={[-0.28, 0, 0]}>
        <Box size={[w, h, 0.008]} at={[0, h / 2, 0]} r={0.003} color={color} finish="metal" />
        <mesh position={[0, h / 2, 0.0046]} material={material('screen', '#ffffff')}><planeGeometry args={[w - 0.018, h - 0.018]} /></mesh>
      </group>
    </group>
  );
}

export function Books({ w, d, h, color }: ModelProps) {
  const tones = [color, '#efe4d0', '#c9973f'];
  return tones.map((c, i) => <Box key={i} size={[w - i * 0.012, h / 3 - 0.002, d - i * 0.008]} at={[i * 0.004, (h / 3) * (i + 0.5), 0]} r={0.002} color={c} finish="plain" rotation={[0, (i - 1) * 0.06, 0]} />);
}

export function WallShelf({ w, d, h, color, id }: ModelProps) {
  const seed = seedOf(id), t = 0.025;
  const rows = useMemo(() => [[-0.47, -0.3], [0.08, 0.24]].map(([a, b], i) => bookRow(a! * w, b! * w, t, d / 2 - 0.03, h - t, d - 0.05, seed + i * 13)), [w, d, h, seed]);
  const spine = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), []);
  return (
    <group>
      <Box size={[w, t, d]} at={[0, t / 2, 0]} r={0.003} color={color} />
      <Box size={[w - 0.06, 0.006, 0.012]} at={[0, -0.004, -d / 2 + 0.03]} color="#ffe2b4" finish="glow" />
      {rows.map((g, i) => (g ? <mesh key={i} geometry={g} material={spine} castShadow receiveShadow /> : null))}
      <Box size={[0.2, 0.14, d * 0.7]} at={[-0.18 * w, t + 0.07, 0]} r={0.012} color="#cdb48a" finish="weave" />
      <group position={[-0.02 * w, t, 0]}><Plant id={`${id}p`} w={0.2} d={0.2} h={Math.min(0.24, h)} color="#6e8450" small /></group>
      <Cylinder radius={0.045} top={0.025} height={0.15} at={[0.36 * w, t + 0.075, 0]} finish="ceramic" color="#a8623f" />
    </group>
  );
}

export function Poster({ w, d, h, color, id }: ModelProps) {
  const art = useMemo(() => new THREE.MeshStandardMaterial({ map: artTexture(seedOf(id)), roughness: 0.9 }), [id]);
  return (
    <group position={[0, h / 2, -d / 2 + 0.012]}>
      <Box size={[w, h, 0.02]} at={[0, 0, 0]} r={0.003} color={color} />
      <mesh position={[0, 0, 0.0108]} material={art}><planeGeometry args={[w - 0.04, h - 0.04]} /></mesh>
    </group>
  );
}
