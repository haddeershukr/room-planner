import { type Project, SCHEMA_VERSION, projectSchema } from '@/domain/models/project';

/** migrations[n] turns a version-n record into version n+1. Add one entry with every breaking change. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

export type LoadResult = { ok: true; project: Project } | { ok: false; reason: 'newer' | 'invalid'; detail: string };

/** Everything read from disk goes through here: migrate step by step, then validate against the schema. */
export function loadRecord(raw: unknown, migrations = MIGRATIONS, target: number = SCHEMA_VERSION): LoadResult {
  if (typeof raw !== 'object' || raw === null) return { ok: false, reason: 'invalid', detail: 'not an object' };
  let record = raw as Record<string, unknown>;
  let version = Number(record['schemaVersion']);
  if (!Number.isInteger(version) || version < 0) return { ok: false, reason: 'invalid', detail: 'missing schemaVersion' };
  if (version > target) return { ok: false, reason: 'newer', detail: `version ${version}` };
  while (version < target) {
    const step = migrations[version];
    if (!step) return { ok: false, reason: 'invalid', detail: `no migration from ${version}` };
    record = { ...step(record), schemaVersion: version + 1 };
    version += 1;
  }
  const parsed = projectSchema.safeParse(record);
  return parsed.success ? { ok: true, project: parsed.data } : { ok: false, reason: 'invalid', detail: parsed.error.issues[0]?.message ?? 'schema' };
}
