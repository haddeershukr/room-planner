import { useEffect } from 'react';
import { activeLayout } from '@/domain/models/project';
import { normalizeRotation } from '@/domain/geometry/item';
import { useEditor } from '@/store/editor';

const STEP: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useEditor.getState();
      const el = e.target as HTMLElement | null;
      if (!s.project || el?.closest('input, textarea, select, [role=dialog]')) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.code; // physical keys, so shortcuts work on an Arabic keyboard too
      if (mod && key === 'KeyZ') { e.preventDefault(); if (e.shiftKey) s.redo(); else s.undo(); return; }
      if (mod && key === 'KeyY') { e.preventDefault(); s.redo(); return; }
      if (mod && key === 'KeyD') { e.preventDefault(); s.duplicateSelected(); return; }
      if (mod) return;
      if (e.key === 'Escape') { s.select(null); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { s.removeSelected(); return; }
      const item = s.selection?.type === 'item' ? activeLayout(s.project).items.find((i) => i.id === s.selection?.id) : undefined;
      if (!item) return;
      if (key === 'KeyR') { s.updateItem(item.id, { rotation: normalizeRotation(item.rotation + (e.shiftKey ? 15 : 90)) }); return; }
      const step = STEP[e.key];
      if (step && !el?.closest('button, [role=radio]')) {
        e.preventDefault();
        const by = e.shiftKey ? 10 : 1;
        s.updateItem(item.id, { x: item.x + step[0] * by, y: item.y + step[1] * by });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
