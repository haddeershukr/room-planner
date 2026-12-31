import * as THREE from 'three';
import { clothBump, ginghamTexture, knitBump, screenTexture, weaveBump, woodTexture } from './textures';

export type Finish = 'wood' | 'paint' | 'cloth' | 'knit' | 'gingham' | 'metal' | 'mirror' | 'glow' | 'leaf' | 'ceramic' | 'weave' | 'screen' | 'plain';
const cache = new Map<string, THREE.Material>();

/** Shared materials: the same finish and colour is one object, however many pieces use it. */
export function material(finish: Finish, color: string): THREE.Material {
  const key = `${finish}|${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color, ...p });
  const make: Record<Finish, () => THREE.Material> = {
    wood: () => std({ map: woodTexture(), roughness: 0.56 }),
    paint: () => std({ roughness: 0.5 }),
    cloth: () => std({ roughness: 0.96, bumpMap: clothBump(), bumpScale: 0.35 }),
    knit: () => std({ roughness: 1, bumpMap: knitBump(), bumpScale: 2.2 }),
    gingham: () => std({ roughness: 0.96, map: ginghamTexture() }),
    metal: () => std({ roughness: 0.32, metalness: 0.9 }),
    mirror: () => std({ roughness: 0.04, metalness: 1, envMapIntensity: 1.5 }),
    glow: () => std({ emissive: new THREE.Color('#ffcf87'), emissiveIntensity: 1.35, roughness: 0.6 }),
    leaf: () => std({ roughness: 0.62, side: THREE.DoubleSide }),
    ceramic: () => std({ roughness: 0.3 }),
    weave: () => std({ roughness: 0.95, bumpMap: weaveBump(), bumpScale: 3 }),
    screen: () => new THREE.MeshBasicMaterial({ map: screenTexture() }),
    plain: () => std({ roughness: 0.85 }),
  };
  const m = make[finish]();
  cache.set(key, m);
  return m;
}

const c = new THREE.Color();
export function shade(hex: string, amount: number): string {
  c.set(hex);
  c.lerp(new THREE.Color(amount > 0 ? '#ffffff' : '#2a1a0c'), Math.abs(amount));
  return `#${c.getHexString()}`;
}
