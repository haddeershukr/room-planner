import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { type ComponentRef, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Room } from '@/domain/models/project';
import type { CameraView } from '@/store/editor';

interface Shot { eye: THREE.Vector3; target: THREE.Vector3; fov: number }

/** `cover` is the part of the canvas hidden behind floating controls, as a share of its height. */
function shotFor(view: CameraView, room: Room, aspect: number, cover: { top: number; bottom: number }): Shot {
  const W = room.width / 100, L = room.length / 100, H = room.height / 100, T = room.wallThickness / 100;
  if (view === 'inside') {
    const eye = new THREE.Vector3(-W / 2 + Math.min(0.45, W * 0.14), 1.55, L / 2 - Math.min(0.35, L * 0.1));
    const look = new THREE.Vector3(W * 0.22, 0.75, -L * 0.3).sub(eye).normalize().multiplyScalar(0.25);
    return { eye, target: eye.clone().add(look), fov: aspect < 1 ? 78 : 62 };
  }
  if (view === 'corner') {
    const fov = 32, reach = Math.hypot(W, L, H) / 2 + 0.15;
    const half = Math.min(Math.tan((fov / 2) * (Math.PI / 180)), Math.tan((fov / 2) * (Math.PI / 180)) * aspect);
    const eye = new THREE.Vector3(-0.72, 1.05, 0.95).normalize().multiplyScalar(reach / half);
    return { eye, target: new THREE.Vector3(0, H * 0.18, 0), fov };
  }
  // From above, close enough that the walls open outwards like a box without its lid.
  const fov = 46, t = Math.tan((fov / 2) * (Math.PI / 180)), free = 1 - cover.top - cover.bottom;
  const rim = 0.96; // the far edge of the wall tops may just touch the frame
  const up = Math.max((L / 2 + T) / (t * free), (W / 2 + T) / (t * aspect)) * rim + H;
  const tilt = up * 0.07;
  const slide = (cover.bottom - cover.top) * t * (up - H * 0.5);
  return { eye: new THREE.Vector3(0, up, tilt + slide), target: new THREE.Vector3(0, 0, slide), fov };
}

export function CameraRig({ view, room, cover }: { view: CameraView; room: Room; cover: { top: number; bottom: number } }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size, invalidate } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const shot = useMemo(() => shotFor(view, room, aspect, cover), [view, room.width, room.length, room.height, room.wallThickness, aspect, cover.top, cover.bottom]); // eslint-disable-line react-hooks/exhaustive-deps
  const flight = useRef<{ t: number; from: Shot; to: Shot } | null>(null);
  const first = useRef(true);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const still = first.current || matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.current = false;
    flight.current = { t: still ? 1 : 0, from: { eye: cam.position.clone(), target: controls.current?.target.clone() ?? new THREE.Vector3(), fov: cam.fov }, to: shot };
    invalidate();
  }, [shot, camera, invalidate]);

  useFrame((_, delta) => {
    const f = flight.current, c = controls.current;
    if (!f || !c) return;
    f.t = Math.min(1, f.t + Math.min(delta, 0.05) / 0.8);
    const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.lerpVectors(f.from.eye, f.to.eye, k);
    c.target.lerpVectors(f.from.target, f.to.target, k);
    cam.fov = f.from.fov + (f.to.fov - f.from.fov) * k;
    cam.updateProjectionMatrix();
    c.update();
    if (f.t >= 1) flight.current = null; else invalidate();
  });

  return (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.12} enablePan={view !== 'inside'} enableZoom={view !== 'inside'} rotateSpeed={view === 'inside' ? -0.35 : 0.7}
      minDistance={view === 'inside' ? 0 : 1.2} maxDistance={view === 'inside' ? 1 : 22} maxPolarAngle={view === 'inside' ? Math.PI * 0.86 : Math.PI * 0.47}
      onStart={() => { flight.current = null; }} />
  );
}
