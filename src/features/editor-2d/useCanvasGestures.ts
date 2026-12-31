import { type RefObject, useCallback, useEffect, useRef } from 'react';
import type { Side } from '@/domain/geometry/item';
import { normalizeRotation } from '@/domain/geometry/item';
import type { Point } from '@/domain/geometry/polygon';
import { resizeFromSide } from '@/domain/geometry/resize';
import { snapPosition, toGrid } from '@/domain/geometry/snap';
import { wallLength } from '@/domain/geometry/walls';
import { type FurnitureItem, type Opening, activeLayout } from '@/domain/models/project';
import { useEditor } from '@/store/editor';
import { type Viewport, screenToWorld, zoomAt } from '@/utils/viewport';

export const GRID = 5;
const SNAP_PX = 10;

type Gesture =
  | { kind: 'pan'; start: Point; view: Viewport; moved: boolean }
  | { kind: 'pinch'; distance: number; mid: Point; view: Viewport }
  | { kind: 'move'; item: FurnitureItem; grab: Point }
  | { kind: 'rotate'; item: FurnitureItem; startAngle: number }
  | { kind: 'resize'; item: FurnitureItem; side: Side }
  | { kind: 'opening'; opening: Opening; grab: number };

export interface Guides { x: number | null; y: number | null }

/**
 * One pointer machine for mouse, pen and touch. It always works in room centimetres through the viewport,
 * and always writes to the project, so what is on screen and what is saved cannot drift apart.
 */
export function useCanvasGestures(ref: RefObject<HTMLElement | null>, view: Viewport, setView: (v: Viewport) => void, setGuides: (g: Guides) => void) {
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);

  const local = useCallback((e: { clientX: number; clientY: number }): Point => {
    const r = ref.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  }, [ref]);

  const finish = useCallback(() => {
    const g = gesture.current;
    gesture.current = null;
    setGuides({ x: null, y: null });
    if (g && g.kind !== 'pan' && g.kind !== 'pinch') useEditor.getState().endGesture();
    return g;
  }, [setGuides]);

  /** Call from an item, handle or opening. Empty floor starts a pan instead (see onDown). */
  const begin = useCallback((e: PointerEvent, make: (at: Point) => Gesture) => {
    if (pointers.current.size > 1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    gesture.current = make(screenToWorld(viewRef.current, local(e)));
    useEditor.getState().beginGesture();
  }, [local]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Capture phase: runs before Konva, so a second finger can turn a drag into a pinch.
    const onDownCapture = (e: PointerEvent) => {
      pointers.current.set(e.pointerId, local(e));
      if (pointers.current.size === 2) {
        finish();
        const [a, b] = [...pointers.current.values()] as [Point, Point];
        gesture.current = { kind: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: viewRef.current };
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!pointers.current.has(e.pointerId)) return;
      const at = local(e);
      pointers.current.set(e.pointerId, at);
      const g = gesture.current;
      if (!g) return;
      const store = useEditor.getState();
      const p = store.project;
      if (!p) return;
      const w = screenToWorld(viewRef.current, at);
      const tolerance = SNAP_PX / viewRef.current.scale;
      switch (g.kind) {
        case 'pinch': {
          const [a, b] = [...pointers.current.values()] as [Point, Point | undefined];
          if (!b) return;
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const zoomed = zoomAt(g.view, g.mid, Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, g.distance));
          setView({ ...zoomed, offsetX: zoomed.offsetX + mid.x - g.mid.x, offsetY: zoomed.offsetY + mid.y - g.mid.y });
          return;
        }
        case 'pan': {
          const dx = at.x - g.start.x, dy = at.y - g.start.y;
          if (!g.moved && Math.hypot(dx, dy) < 4) return;
          g.moved = true;
          setView({ ...g.view, offsetX: g.view.offsetX + dx, offsetY: g.view.offsetY + dy });
          return;
        }
        case 'move': {
          const to = {
            x: Math.min(p.room.width, Math.max(0, w.x - g.grab.x)),
            y: Math.min(p.room.length, Math.max(0, w.y - g.grab.y)),
          };
          const s = snapPosition(g.item, to, activeLayout(p).items, p.room, { grid: GRID, tolerance, enabled: store.snap && !e.altKey });
          setGuides({ x: s.guideX, y: s.guideY });
          store.updateItem(g.item.id, { x: s.x, y: s.y });
          return;
        }
        case 'rotate': {
          const angle = (Math.atan2(w.y - g.item.y, w.x - g.item.x) * 180) / Math.PI;
          const raw = g.item.rotation + angle - g.startAngle;
          const near = Math.round(raw / 45) * 45;
          const next = store.snap && !e.altKey ? (Math.abs(raw - near) < 6 ? near : Math.round(raw / 5) * 5) : raw;
          store.updateItem(g.item.id, { rotation: normalizeRotation(next) });
          return;
        }
        case 'resize':
          store.updateItem(g.item.id, resizeFromSide(g.item, g.side, w, store.snap && !e.altKey ? GRID : 1));
          return;
        case 'opening': {
          const along = g.opening.wall === 'north' || g.opening.wall === 'south' ? w.x : w.y;
          const max = Math.max(0, wallLength(p.room, g.opening.wall) - g.opening.width);
          const raw = Math.min(max, Math.max(0, along - g.grab));
          store.updateOpening(g.opening.id, { offset: Math.min(max, store.snap ? toGrid(raw, GRID) : Math.round(raw)) });
        }
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!pointers.current.delete(e.pointerId)) return;
      const g = finish();
      if (g?.kind === 'pan' && !g.moved && e.type === 'pointerup') useEditor.getState().select(null);
      pointers.current.clear();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      if (e.ctrlKey || !e.shiftKey) setView(zoomAt(v, local(e), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
      else setView({ ...v, offsetX: v.offsetX - e.deltaY });
    };
    el.addEventListener('pointerdown', onDownCapture, true);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDownCapture, true);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [ref, local, finish, setView, setGuides]);

  const startPan = useCallback((e: PointerEvent) => {
    if (pointers.current.size > 1) return;
    gesture.current = { kind: 'pan', start: local(e), view: viewRef.current, moved: false };
  }, [local]);

  return { begin, startPan };
}
