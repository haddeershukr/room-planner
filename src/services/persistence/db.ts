import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import type { Project } from '@/domain/models/project';
import { type LoadResult, loadRecord } from './migrations';

interface Schema extends DBSchema {
  projects: { key: string; value: Project };
  meta: { key: string; value: string };
}

/** `project` is null when the stored record cannot be read; the record itself is never touched. */
export interface ProjectSummary { id: string; name: string; updatedAt: number; width: number; length: number; project: Project | null }

let connection: Promise<IDBPDatabase<Schema>> | null = null;
function db(): Promise<IDBPDatabase<Schema>> {
  connection ??= openDB<Schema>('room-planner', 1, {
    upgrade(d) {
      d.createObjectStore('projects', { keyPath: 'id' });
      d.createObjectStore('meta');
    },
    terminated() { connection = null; },
  }).catch((e: unknown) => { connection = null; throw e; });
  return connection;
}

export async function saveProject(project: Project): Promise<void> {
  await (await db()).put('projects', project);
}
export async function readProject(id: string): Promise<LoadResult | null> {
  const raw: unknown = await (await db()).get('projects', id);
  return raw === undefined ? null : loadRecord(raw);
}
export async function removeProject(id: string): Promise<void> {
  await (await db()).delete('projects', id);
}
export async function listProjects(): Promise<ProjectSummary[]> {
  const all: unknown[] = await (await db()).getAll('projects');
  return all.map((raw): ProjectSummary => {
    const res = loadRecord(raw);
    const loose = raw as Partial<Project>;
    if (!res.ok) return { id: String(loose.id), name: String(loose.name ?? '?'), updatedAt: Number(loose.updatedAt) || 0, width: 0, length: 0, project: null };
    const { project: p } = res;
    return { id: p.id, name: p.name, updatedAt: p.updatedAt, width: p.room.width, length: p.room.length, project: p };
  }).sort((a, b) => b.updatedAt - a.updatedAt);
}
export async function getMeta(key: string): Promise<string | undefined> {
  return (await db()).get('meta', key);
}
export async function setMeta(key: string, value: string): Promise<void> {
  await (await db()).put('meta', value, key);
}
