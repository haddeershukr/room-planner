import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { restingHeight } from '@/domain/geometry/item';
import { snapPosition } from '@/domain/geometry/snap';
import { type FurnitureItem, type Room, activeLayout } from '@/domain/models/project';
import { useEditor } from '@/store/editor';
import { Model } from './models';
import { fromScene, hiddenWalls, nearestWall, toScene, toYaw } from './space';

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0));
const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();
const ndc = new THREE.Vector2();

/**
 * One piece in the 3D room. Its place always comes from the project; when that changes from anywhere
 * (undo, the plan, another layout) it glides there instead of jumping.
 */
export function PlacedItem({ item, items, room }: { item: FurnitureItem; items: readonly FurnitureItem[]; room: Room }) {
  const ref = useRef<THREE.Group>(null);
  const placed = useRef(false);
  const { camera, gl, controls, invalidate } = useThree();
  const [x, y, z] = toScene(room, item.x, item.y, restingHeight(item, items));
  const yaw = toYaw(item.rotation);
  const wall = item.placement === 'wall' ? nearestWall(room, item.x, item.y) : null;

  useEffect(() => { invalidate(); }, [x, y, z, yaw, invalidate]);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    if (wall) g.visible = !hiddenWalls[wall];
    const turn = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
    if (!placed.current || reduced()) {
      g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(1);
      placed.current = true;
      return;
    }
    const dt = Math.min(delta, 0.05), speed = useEditor.getState().gesture ? 28 : 5.5, k = 1 - Math.exp(-speed * dt);
    g.position.x += (x - g.position.x) * k;
    g.position.y += (y - g.position.y) * k;
    g.position.z += (z - g.position.z) * k;
    g.rotation.y += turn * k;
    const left = Math.abs(x - g.position.x) + Math.abs(y - g.position.y) + Math.abs(z - g.position.z) + Math.abs(turn) * 0.3;
    if (left > 0.0008) invalidate();
    else { g.position.set(x, y, z); g.rotation.y = yaw; }
  });

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.pointerType === 'mouse' && e.nativeEvent.button !== 0) return;
    e.stopPropagation();
    const store = useEditor.getState();
    const wasSelected = store.selection?.id === item.id;
    const orbit = controls as unknown as { enabled: boolean } | null;
    const start = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    // On touch the first tap only selects, so a swipe to look around never drags a wardrobe along.
    const mayMove = e.nativeEvent.pointerType === 'mouse' || wasSelected;
    const level = ref.current?.position.y ?? 0;
    const at = (ev: PointerEvent): { x: number; y: number } | null => {
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      plane.constant = -Math.max(level, e.point.y);
      return ray.ray.intersectPlane(plane, hit) ? fromScene(room, hit.x, hit.z) : null;
    };
    const grab = at(e.nativeEvent);
    if (mayMove && orbit) orbit.enabled = false;
    let moving = false, cancelled = false;
    const id = e.nativeEvent.pointerId;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) { cancelled = true; return; }
      if (cancelled) return;
      if (!moving && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) return;
      if (!mayMove || !grab) { cancelled = true; return; }
      const s = useEditor.getState();
      if (!moving) { moving = true; s.select({ type: 'item', id: item.id }); s.beginGesture(); }
      const now = at(ev), p = s.project;
      if (!now || !p) return;
      const to = {
        x: Math.min(p.room.width, Math.max(0, item.x + now.x - grab.x)),
        y: Math.min(p.room.length, Math.max(0, item.y + now.y - grab.y)),
      };
      const snapped = snapPosition(item, to, activeLayout(p).items, p.room, { grid: 5, tolerance: 9, enabled: s.snap && !ev.altKey });
      s.updateItem(item.id, { x: snapped.x, y: snapped.y });
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (orbit) orbit.enabled = true;
      if (moving) useEditor.getState().endGesture();
      else if (!cancelled && ev.type === 'pointerup') useEditor.getState().select({ type: 'item', id: item.id });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <group ref={ref} name={`item:${item.id}`} onPointerDown={onPointerDown}
      onPointerOver={(e) => { e.stopPropagation(); gl.domElement.style.cursor = 'grab'; }} onPointerOut={() => { gl.domElement.style.cursor = ''; }}>
      <Model id={item.id} kind={item.kind} width={item.width} depth={item.depth} height={item.height} color={item.color} />
    </group>
  );
}
