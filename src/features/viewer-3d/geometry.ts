import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cloudOutline } from '@/utils/cloud';
import { rng } from './textures';

export type Axis = 'x' | 'y' | 'z';

/** Rounded box whose texture runs in real metres along `grain`, so a plank looks like a plank at any size. */
export function plank(w: number, h: number, d: number, radius: number, grain: Axis, offset = 0, density = 1): THREE.BufferGeometry {
  const r = Math.max(0.0005, Math.min(radius, w / 2.1, h / 2.1, d / 2.1));
  const g = new RoundedBoxGeometry(w, h, d, 2, r);
  metreUv(g, grain, offset, density);
  return g;
}

export function metreUv(g: THREE.BufferGeometry, grain: Axis, offset = 0, density = 1): void {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const v = { x: p.getX(i), y: p.getY(i), z: p.getZ(i) };
    const a = { x: Math.abs(n.getX(i)), y: Math.abs(n.getY(i)), z: Math.abs(n.getZ(i)) };
    const face: Axis = a.x >= a.y && a.x >= a.z ? 'x' : a.y >= a.z ? 'y' : 'z';
    const across = (['x', 'y', 'z'] as const).filter((k) => k !== face && k !== grain);
    const along: Axis = face === grain ? across[0]! : grain;
    const other = (['x', 'y', 'z'] as const).find((k) => k !== face && k !== along)!;
    uv[i * 2] = v[along] * 0.75 * density + offset; uv[i * 2 + 1] = v[other] * 1.5 * density + offset * 1.7;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Soft cushion: full in the middle, pinched at the edges. */
export function cushion(w: number, h: number, d: number, seed = 1, power = 3): THREE.BufferGeometry {
  const n = 22, r = rng(seed), phase = [r() * 6, r() * 6];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1;
      const f = Math.max(0, (1 - Math.abs(u) ** power) * (1 - Math.abs(v) ** power)) ** 0.5;
      const wob = 1 + 0.07 * Math.sin(u * 3 + phase[0]!) * Math.cos(v * 2.6 + phase[1]!);
      pos.push(u * (w / 2) * (1 - 0.05 * (1 - v * v) * Math.abs(u) ** 6), side * f * (h / 2) * wob, v * (d / 2) * (1 - 0.05 * (1 - u * u) * Math.abs(v) ** 6));
      uv.push(u * w * 2.2, v * d * 2.2);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = base + i * (n + 1) + j, b = a + n + 1;
      if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface DrapeSpec {
  /** Half width and length of the mattress under the cloth. */
  halfWidth: number; length: number;
  /** The covered stretch along the bed, from the head (0) towards the foot. May pass `length` to hang over the foot. */
  from: number; to: number;
  hang: number; lift: number; seed: number; wrinkle: number;
}

/** Cloth laid on a mattress: flat on top, a rounded fold at the edges, then hanging with soft waves. y = 0 is the mattress top. */
export function drape(s: DrapeSpec): THREE.BufferGeometry {
  const r = 0.045 + s.lift, reach = s.halfWidth + s.hang;
  const nx = 64, nz = Math.max(10, Math.round((s.to - s.from) * 34));
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const rand = rng(s.seed), p = Array.from({ length: 6 }, () => rand() * 6.28);
  const hw = s.halfWidth - 0.03, foot = s.length - 0.03;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const a = ((i / nx) * 2 - 1) * reach, b = s.from + ((s.to - s.from) * j) / nz;
    const ox = Math.max(0, Math.abs(a) - hw), oz = Math.max(0, b - foot);
    const f = Math.hypot(ox, oz);
    let x = a, z = b, y = s.lift;
    const soft = Math.sin(a * 7 + b * 3 + p[0]!) * Math.sin(b * 5.2 - a * 2 + p[1]!) + 0.6 * Math.sin(b * 11 + a * 6 + p[2]!) * Math.cos(a * 9 + p[3]!);
    if (f > 0) {
      const ux = (Math.sign(a) * ox) / f, uz = oz / f, arc = r * Math.PI * 0.5;
      const out = f < arc ? r * Math.sin(f / r) : r;
      const drop = f < arc ? r * (1 - Math.cos(f / r)) : r + (f - arc);
      const wave = Math.min(1, drop / 0.14) * 0.014 * Math.sin((Math.abs(uz) > Math.abs(ux) ? a : b) * 17 + p[4]!);
      x = Math.sign(a) * Math.min(Math.abs(a), hw) + ux * (out + wave);
      z = Math.min(b, foot) + uz * (out + wave);
      y = s.lift - drop;
    } else y += soft * s.wrinkle;
    pos.push(x, y, z); uv.push(a * 2.4, b * 2.4);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const q = j * (nx + 1) + i, w = q + nx + 1;
    idx.push(q, w, q + 1, q + 1, w, w + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Vertical ribs, for fluted fronts. Faces +z. */
export function flutes(w: number, h: number, pitch = 0.034, depth = 0.009): THREE.BufferGeometry {
  const ribs = Math.max(1, Math.round(w / pitch)), seg = ribs * 8;
  const g = new THREE.PlaneGeometry(w, h, seg, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(Math.sin(((p.getX(i) + w / 2) / w) * Math.PI * ribs)) * depth);
  g.computeVertexNormals();
  return g;
}

const BOOK_TONES = ['#efe4d0', '#7a3a52', '#8c9a76', '#c98f55', '#46525f', '#d8c7ab', '#a8623f', '#dcb977', '#f3ece0', '#5b6a52', '#c9a9a0'].map((h) => new THREE.Color(h));

/** A row of books standing along x from x0 to x1, spines at z, as one mesh with a colour per book. */
export function bookRow(x0: number, x1: number, y: number, zFront: number, maxH: number, maxD: number, seed: number): THREE.BufferGeometry | null {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  let x = x0;
  while (x < x1 - 0.012) {
    const t = 0.014 + r() * 0.024, h = Math.min(maxH, 0.17 + r() * 0.09), d = Math.min(maxD, 0.12 + r() * 0.06);
    if (x + t > x1) break;
    const g = new THREE.BoxGeometry(t - 0.0012, h, d);
    g.translate(x + t / 2, y + h / 2, zFront - d / 2);
    const col = BOOK_TONES[Math.floor(r() * BOOK_TONES.length)]!;
    const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
    x += t;
  }
  return parts.length ? mergeGeometries(parts) : null;
}

/** Arching leaves around a stem, as one mesh. */
export function leaves(count: number, height: number, spread: number, leaf: number, width: number, seed: number): THREE.BufferGeometry {
  const r = rng(seed), pos: number[] = [], idx: number[] = [];
  const K = 7;
  for (let n = 0; n < count; n++) {
    const a = n * 2.399 + r() * 0.5, up = height * (0.25 + 0.75 * (n / count)) * (0.85 + r() * 0.25), out = spread * (0.35 + r() * 0.65);
    const L = leaf * (0.75 + r() * 0.4), W = width * (0.8 + r() * 0.35), c = Math.cos(a), s = Math.sin(a), base = pos.length / 3;
    for (let k = 0; k <= K; k++) {
      const t = k / K, ww = W * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.06)) ** 0.8;
      const dx = out + t * L * 0.86, dy = up + 0.3 * L * Math.sin(t * 2.2) - 0.4 * L * t * t;
      for (const e of [-1, 0, 1]) pos.push(dx * c - e * ww * s, dy + Math.abs(e) * ww * 0.24, dx * s + e * ww * c);
    }
    for (let k = 0; k < K; k++) for (let e = 0; e < 2; e++) { const q = base + k * 3 + e; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function flatShape(shape: THREE.Shape, thickness: number, bevel = 0.004): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, thickness - bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 40 });
  g.rotateX(-Math.PI / 2);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 9);
  return g;
}

export function cloudShape(w: number, d: number, inset = 0): THREE.Shape {
  return new THREE.Shape(cloudOutline(w, d, inset).map(([x, y]) => new THREE.Vector2(x, y)));
}
