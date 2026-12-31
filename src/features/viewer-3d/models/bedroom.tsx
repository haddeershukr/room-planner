import { cushion, drape, flutes } from '../geometry';
import { shade } from '../materials';
import { seedOf } from '../textures';
import { Ball, BRASS, Box, Cylinder, Fronts, Knob, Shape, type Vec3, useGeometry } from './parts';
import type { ModelProps } from './types';

const LINEN = '#f7f0e4';
const THROW = '#a9ae95';

export function Bed({ w, d, h, color, id }: ModelProps) {
  const seed = seedOf(id), head = 0.05, top = Math.min(0.5, h * 0.6), base = 0.3;
  const len = d - head - 0.02, half = w / 2 - 0.02;
  const z0 = -d / 2 + head;
  const common = { halfWidth: half, length: len, seed };
  const duvet = useGeometry(() => drape({ ...common, from: 0.52, to: len + 0.16, hang: 0.2, lift: 0.035, wrinkle: 0.015 }), [half, len, seed]);
  const fold = useGeometry(() => drape({ ...common, from: 0.44, to: 0.74, hang: 0.17, lift: 0.056, wrinkle: 0.013 }), [half, len, seed]);
  const blanket = useGeometry(() => drape({ ...common, from: len - 0.72, to: len - 0.2, hang: 0.24, lift: 0.062, wrinkle: 0.014 }), [half, len, seed]);
  const two = w >= 1.4;
  const pw = two ? half - 0.05 : Math.min(0.68, w * 0.66);
  const pillow = useGeometry(() => cushion(pw, 0.17, 0.42, seed), [pw, seed]);
  const small = useGeometry(() => cushion(0.42, 0.14, 0.42, seed + 1), [seed]);
  const xs = two ? [-half / 2 - 0.01, half / 2 + 0.01] : [-(w - pw) * 0.16];
  return (
    <group>
      <Box size={[w, h, head]} at={[0, h / 2, -d / 2 + head / 2]} r={0.02} color={color} />
      <Box size={[w, base - 0.06, d - head]} at={[0, 0.06 + (base - 0.06) / 2, head / 2]} r={0.012} color={color} grain="z" />
      <Fronts x0={-w / 2 + 0.06} x1={w / 2 - 0.06} y0={0.09} y1={base - 0.03} z={d / 2 - 0.002} cols={2} rows={1} color={shade(color, 0.12)} handle="none" />
      <Box size={[w - 0.04, top - base, d - head - 0.03]} at={[0, (top + base) / 2, head / 2]} r={0.045} color={LINEN} finish="cloth" />
      <Shape geometry={duvet} finish="cloth" color="#fbf6ec" position={[0, top, z0]} />
      <Shape geometry={fold} finish="cloth" color="#fffdf7" position={[0, top, z0]} />
      <Shape geometry={blanket} finish="knit" color={THROW} position={[0, top, z0]} />
      {xs.map((x) => <Shape key={x} geometry={pillow} finish="cloth" color="#fffaf1" position={[x, top + 0.13, z0 + 0.2]} rotation={[0.5, 0, 0]} />)}
      <Shape geometry={small} finish="gingham" color="#ffffff" position={[two ? -0.2 : w * 0.1, top + 0.17, z0 + 0.37]} rotation={[0.62, 0.12, 0]} />
    </group>
  );
}

export function Wardrobe({ w, d, h, color, sliding }: ModelProps & { sliding?: boolean }) {
  const n = Math.max(2, Math.round(w / (sliding ? 0.8 : 0.45)));
  const dw = w / n, y0 = 0.07, dh = h - y0 - 0.02;
  const ribs = useGeometry(() => (sliding ? flutes(dw - 0.03, dh - 0.03) : null), [dw, dh, sliding]);
  return (
    <group>
      <Box size={[w, h - 0.04, d - 0.03]} at={[0, 0.04 + (h - 0.04) / 2, -0.015]} r={0.006} color={color} finish="paint" />
      <Box size={[w - 0.04, 0.06, d - 0.08]} at={[0, 0.03, -0.02]} color={shade(color, -0.35)} finish="paint" />
      {Array.from({ length: n }, (_, i) => {
        const x = -w / 2 + (i + 0.5) * dw, z = d / 2 - 0.03 + (sliding && i % 2 ? 0 : 0.01);
        if (sliding) return (
          <group key={i}>
            <Box size={[dw - 0.006, dh, 0.018]} at={[x, y0 + dh / 2, z + 0.004]} color={shade(color, -0.05)} finish="paint" />
            <Shape geometry={ribs} finish="paint" color={color} position={[x, y0 + dh / 2, z + 0.0135]} />
          </group>
        );
        const knobX = x + (i % 2 ? -1 : 1) * (dw / 2 - 0.045);
        return (
          <group key={i}>
            <Box size={[dw - 0.006, dh, 0.018]} at={[x, y0 + dh / 2, z]} color={color} finish="paint" />
            {([[0, dh - 0.045, dw - 0.03, 0.05], [0, 0.045, dw - 0.03, 0.05]] as const).map(([, y, bw, bh]) => <Box key={y} size={[bw, bh, 0.01]} at={[x, y0 + y, z + 0.012]} color={shade(color, 0.12)} finish="paint" />)}
            {[-1, 1].map((s) => <Box key={s} size={[0.05, dh - 0.04, 0.01]} at={[x + s * (dw / 2 - 0.04), y0 + dh / 2, z + 0.012]} color={shade(color, 0.12)} finish="paint" />)}
            <Knob at={[knobX, h * 0.46, z + 0.026]} />
          </group>
        );
      })}
    </group>
  );
}

export function Nightstand({ w, d, h, color }: ModelProps) {
  const leg = Math.min(0.12, h * 0.25);
  return (
    <group>
      <Box size={[w, h - leg, d - 0.012]} at={[0, leg + (h - leg) / 2, -0.006]} r={0.012} color={color} />
      <Fronts x0={-w / 2 + 0.012} x1={w / 2 - 0.012} y0={leg + 0.014} y1={h - 0.024} z={d / 2 - 0.014} cols={1} rows={2} color={shade(color, 0.1)} />
      <Legs w={w} d={d} h={leg} color={color} />
    </group>
  );
}

export function Legs({ w, d, h, color, inset = 0.035, radius = 0.014 }: { w: number; d: number; h: number; color: string; inset?: number; radius?: number }) {
  return [-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cylinder key={`${sx}${sz}`} radius={radius * 0.7} top={radius} height={h} at={[sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset)]} color={color} />));
}

export function Dresser({ w, d, h, color }: ModelProps) {
  const leg = 0.1, cols = w > 0.75 ? 2 : 1, rows = Math.max(2, Math.round((h - leg) / 0.23));
  return (
    <group>
      <Box size={[w, h - leg, d - 0.012]} at={[0, leg + (h - leg) / 2, -0.006]} r={0.01} color={color} />
      <Fronts x0={-w / 2 + 0.015} x1={w / 2 - 0.015} y0={leg + 0.014} y1={h - 0.028} z={d / 2 - 0.014} cols={cols} rows={rows} color={shade(color, 0.1)} />
      <Legs w={w} d={d} h={leg} color={color} />
    </group>
  );
}

export function Vanity({ w, d, h, color, id }: ModelProps) {
  const top = Math.min(0.75, h * 0.62), r = Math.min(0.25, w * 0.34, (h - top) / 2);
  const tones = ['#f3e4d8', '#c98f6b', '#7a3a52', '#efe9df', '#d8b07a', '#caa0a4', '#8c9a76'];
  const seed = seedOf(id);
  const items = Array.from({ length: 7 }, (_, i): { at: Vec3; r: number; h: number; c: string } => ({
    at: [-w / 2 + 0.07 + i * 0.034, 0, -d / 2 + 0.1 + ((i * 37 + seed) % 5) * 0.014], r: 0.012 + ((i * 13) % 4) * 0.002, h: 0.05 + ((i * 29) % 6) * 0.013, c: tones[i % tones.length]!,
  }));
  return (
    <group>
      <Box size={[w, 0.025, d]} at={[0, top - 0.0125, 0]} r={0.008} color={color} />
      <Box size={[w - 0.05, 0.12, d - 0.05]} at={[0, top - 0.085, 0]} color="#f6f0e6" finish="paint" />
      <Fronts x0={-w / 2 + 0.03} x1={w / 2 - 0.03} y0={top - 0.143} y1={top - 0.027} z={d / 2 - 0.028} cols={2} rows={1} color="#faf5ec" finish="paint" />
      <Legs w={w} d={d} h={top - 0.03} color={color} radius={0.017} inset={0.05} />
      <group position={[0, top + r + 0.02, -d / 2 + 0.05]} rotation={[-0.06, 0, 0]}>
        <mesh castShadow><torusGeometry args={[r, 0.013, 12, 56]} /><meshStandardMaterial color="#cf5b2b" roughness={0.45} /></mesh>
        <Cylinder radius={r} height={0.008} at={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} finish="mirror" color="#e9efee" />
      </group>
      <group position={[0, top, 0]}>{items.map((p, i) => <Cylinder key={i} radius={p.r} height={p.h} at={[p.at[0], p.h / 2, p.at[2]]} finish="ceramic" color={p.c} />)}
        <Cylinder radius={0.03} height={0.09} at={[w / 2 - 0.09, 0.045, -d / 2 + 0.1]} finish="ceramic" color="#efe6d8" />
        {[0, 1, 2, 3].map((i) => <Cylinder key={i} radius={0.004} height={0.15} at={[w / 2 - 0.09 + Math.cos(i * 1.6) * 0.014, 0.12, -d / 2 + 0.1 + Math.sin(i * 1.6) * 0.014]} finish="paint" color={i % 2 ? '#7a3a52' : BRASS} />)}
      </group>
    </group>
  );
}

export function StandingMirror({ w, d, h, color }: ModelProps) {
  const t = 0.03;
  return (
    <group rotation={[-0.05, 0, 0]} position={[0, 0, d * 0.1]}>
      <Box size={[w, h, t]} at={[0, h / 2, 0]} r={0.02} color={color} grain="y" />
      <Box size={[w - 0.05, h - 0.05, 0.004]} at={[0, h / 2, t / 2 + 0.001]} r={0.001} color="#e9efee" finish="mirror" />
    </group>
  );
}

export function RoundMirror({ w, h, d, color }: ModelProps) {
  const r = Math.min(w, h) / 2 - 0.012;
  return (
    <group position={[0, h / 2, -d / 2 + 0.018]}>
      <mesh castShadow><torusGeometry args={[r, 0.014, 12, 64]} /><meshStandardMaterial color={color} roughness={0.45} /></mesh>
      <Cylinder radius={r} height={0.008} at={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} finish="mirror" color="#e9efee" />
    </group>
  );
}

export function TableLamp({ w, d, h }: ModelProps) {
  const r = Math.min(w, d) / 2;
  return (
    <group>
      <Cylinder radius={r * 0.62} top={r * 0.55} height={0.02} at={[0, 0.01, 0]} finish="ceramic" color="#f1e7d8" />
      <Cylinder radius={r * 0.2} top={r * 0.16} height={h * 0.5} at={[0, h * 0.27, 0]} finish="ceramic" color="#f1e7d8" />
      <Ball radius={r} at={[0, h - r * 0.72, 0]} finish="glow" color="#ffe9c4" squash={0.72} />
      <pointLight position={[0, h + 0.12, 0.04]} color="#ffbf74" intensity={0.5} distance={2.2} decay={1.8} />
    </group>
  );
}

export function FloorLamp({ w, d, h }: ModelProps) {
  const r = Math.min(w, d) / 2;
  return (
    <group>
      <Cylinder radius={r * 0.8} height={0.025} at={[0, 0.0125, 0]} finish="ceramic" color="#e9dfd0" />
      <Cylinder radius={0.011} height={h - r} at={[0, (h - r) / 2, 0]} finish="metal" color={BRASS} />
      <Ball radius={r} at={[0, h - r * 0.9, 0]} finish="glow" color="#ffe9c4" squash={0.9} />
      <pointLight position={[0, h + 0.2, 0.05]} color="#ffbf74" intensity={0.8} distance={3} decay={1.8} />
    </group>
  );
}
