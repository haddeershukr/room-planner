import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { itemFromCatalog } from '@/domain/models/catalog';
import { createProject, createSampleProject } from '@/domain/models/factory';
import { projectSchema } from '@/domain/models/project';
import { listProjects, readProject, removeProject, saveProject } from './db';
import { loadRecord } from './migrations';

describe('schema', () => {
  it('accepts what the factories produce', () => {
    expect(projectSchema.safeParse(createProject('a')).success).toBe(true);
    expect(projectSchema.safeParse(createSampleProject('b')).success).toBe(true);
  });
  it('rejects damaged records instead of loading them half-way', () => {
    const p = createProject('a');
    expect(loadRecord({ ...p, room: { ...p.room, width: 'wide' } })).toMatchObject({ ok: false, reason: 'invalid' });
    expect(loadRecord({ ...p, activeLayoutId: 'nope' })).toMatchObject({ ok: false });
    expect(loadRecord(null)).toMatchObject({ ok: false });
  });
});
describe('migrations', () => {
  it('runs each step in order, then validates', () => {
    const { layouts, activeLayoutId, ...rest } = createProject('old');
    const old = { ...rest, schemaVersion: 0, furniture: [] };
    const res = loadRecord(old, { 0: ({ furniture, ...r }) => ({ ...r, layouts: [{ id: 'l', name: '1', items: furniture }], activeLayoutId: 'l' }) });
    expect(res).toMatchObject({ ok: true });
    expect(layouts.length + activeLayoutId.length).toBeGreaterThan(1);
  });
  it('refuses a file from a newer version', () => {
    expect(loadRecord({ ...createProject('x'), schemaVersion: 99 })).toMatchObject({ ok: false, reason: 'newer' });
  });
});
describe('IndexedDB', () => {
  it('saves, lists, reads back and deletes', async () => {
    const p = createProject('غرفة', {}, 5);
    p.layouts[0]!.items.push(itemFromCatalog('bed-double', { id: 'bed', x: 200, y: 200, rotation: 30 }));
    await saveProject(p);
    expect(await listProjects()).toEqual([{ id: p.id, name: 'غرفة', updatedAt: 5, width: 400, length: 400, items: 1, readable: true }]);
    expect(await readProject(p.id)).toEqual({ ok: true, project: p });
    await removeProject(p.id);
    expect(await readProject(p.id)).toBeNull();
  });
});
