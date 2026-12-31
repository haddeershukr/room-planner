import { useMemo } from 'react';
import { type FurnitureItem, type Opening, type Project, activeLayout } from '@/domain/models/project';
import { type Issue, validateProject } from '@/domain/validation/validate';
import { useEditor } from './editor';

/** The open project. Only call from components that are shown while a project is open. */
export function useProject(): Project {
  const p = useEditor((s) => s.project);
  if (!p) throw new Error('No project is open');
  return p;
}
export function useItems(): FurnitureItem[] {
  return activeLayout(useProject()).items;
}
export function useSelectedItem(): FurnitureItem | null {
  const s = useEditor((e) => e.selection);
  const items = useItems();
  return s?.type === 'item' ? (items.find((i) => i.id === s.id) ?? null) : null;
}
export function useSelectedOpening(): Opening | null {
  const s = useEditor((e) => e.selection);
  const { openings } = useProject();
  return s?.type === 'opening' ? (openings.find((o) => o.id === s.id) ?? null) : null;
}

let cache: { project: Project; issues: Issue[] } | null = null;
/** Validation result for the current project, computed once per change however many components ask. */
export function useIssues(): Issue[] {
  const p = useProject();
  return useMemo(() => {
    if (cache?.project !== p) cache = { project: p, issues: validateProject(p) };
    return cache.issues;
  }, [p]);
}
export function severityFor(issues: readonly Issue[], id: string): Issue['severity'] | null {
  let worst: Issue['severity'] | null = null;
  for (const i of issues) {
    if (!i.itemIds.includes(id) && !i.openingIds.includes(id)) continue;
    if (i.severity === 'error') return 'error';
    worst = 'warning';
  }
  return worst;
}
