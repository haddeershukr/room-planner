import { describe, expect, it } from 'vitest';
import { createProject, createSampleProject } from './models/factory';
import { activeLayout } from './models/project';
import { addItem, addLayout, addOpening, duplicateItem, patchItem, removeLayout } from './operations';
import { validateProject } from './validation/validate';

describe('adding furniture', () => {
  it('finds a valid spot for every new piece while the room has space', () => {
    let p = addOpening(addOpening(createProject('r'), 'door').project, 'window').project;
    for (const kind of ['bed-double', 'wardrobe', 'desk', 'nightstand', 'rug', 'table-lamp', 'chair'] as const) p = addItem(p, kind).project;
    expect(validateProject(p).filter((i) => i.severity === 'error')).toEqual([]);
  });
  it('duplicates beside the original with a new id', () => {
    const a = addItem(createProject('r'), 'nightstand');
    const b = duplicateItem(a.project, a.id)!;
    expect(b.id).not.toBe(a.id);
    expect(validateProject(b.project)).toEqual([]);
  });
});
describe('openings', () => {
  it('keeps adding doors without overlaps', () => {
    let p = createProject('r');
    for (let i = 0; i < 6; i++) p = addOpening(p, 'door').project;
    expect(validateProject(p)).toEqual([]);
  });
});
describe('layouts', () => {
  it('copies pieces with the same ids, and edits stay in one layout', () => {
    const p = createSampleProject('r');
    const copy = addLayout(p);
    expect(copy.layouts.map((l) => l.name)).toEqual(['1', '2', '3']);
    expect(activeLayout(copy).items.map((i) => i.id)).toEqual(p.layouts[0]!.items.map((i) => i.id));
    const moved = patchItem(copy, 'bed', { x: 100 });
    expect(moved.layouts[0]!.items.find((i) => i.id === 'bed')!.x).toBe(298);
  });
  it('never removes the last one', () => {
    let p = createSampleProject('r');
    p = removeLayout(p, p.layouts[0]!.id);
    expect(p.layouts).toHaveLength(1);
    expect(removeLayout(p, p.layouts[0]!.id)).toBe(p);
  });
});
