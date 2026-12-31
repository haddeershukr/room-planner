import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { activeLayout } from '@/domain/models/project';
import { startAutosave, useEditor } from './editor';

const s = () => useEditor.getState();
const items = () => activeLayout(s().project!).items;
const stop = startAutosave(5);
afterAll(stop);
beforeEach(async () => { await s().newProject('Test', { width: 400, length: 400 }); });

describe('first working room', () => {
  it('creates, edits, saves and restores', async () => {
    s().addItem('bed-double');
    const id = items()[0]!.id;
    s().updateItem(id, { x: 150, y: 210, rotation: 90 });
    expect(s().saveState).toBe('saving');
    await new Promise((r) => setTimeout(r, 60));
    expect(s().saveState).toBe('saved');
    const projectId = s().project!.id;
    useEditor.setState({ project: null, booted: false }); // a page refresh
    await s().boot();
    expect(s().project?.id).toBe(projectId);
    expect(items()[0]).toMatchObject({ x: 150, y: 210, rotation: 90, width: 160, depth: 200 });
  });
});
describe('history', () => {
  it('treats a whole drag as one step', () => {
    s().addItem('bed-double');
    const id = items()[0]!.id;
    const start = items()[0]!.x;
    s().beginGesture();
    for (let x = 100; x < 140; x++) s().updateItem(id, { x });
    s().endGesture();
    expect(items()[0]!.x).toBe(139);
    s().undo();
    expect(items()[0]!.x).toBe(start);
    s().undo();
    expect(items()).toHaveLength(0);
    expect(s().selection).toBeNull();
    s().redo(); s().redo();
    expect(items()[0]!.x).toBe(139);
  });
  it('adds nothing for a drag that did not move', () => {
    s().beginGesture(); s().endGesture();
    expect(s().past).toHaveLength(0);
  });
});
describe('projects', () => {
  it('renames, duplicates and deletes', async () => {
    const id = s().project!.id;
    await s().renameProject(id, '  Bedroom ');
    await s().goHome();
    await s().duplicateProject(id);
    expect(s().projects.filter((p) => p.name.includes('Bedroom'))).toHaveLength(2);
    await s().deleteProject(id);
    expect(s().projects.some((p) => p.id === id)).toBe(false);
  });
});
