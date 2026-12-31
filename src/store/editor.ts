import { create } from 'zustand';
import type { CatalogKind } from '@/domain/models/catalog';
import { createProject, createSampleProject } from '@/domain/models/factory';
import type { FurnitureItem, Opening, Project, Room } from '@/domain/models/project';
import * as ops from '@/domain/operations';
import { STRINGS, type Lang, fill } from '@/i18n/strings';
import { type ProjectSummary, getMeta, listProjects, readProject, removeProject, saveProject, setMeta } from '@/services/persistence/db';
import { createId } from '@/utils/id';

export type Selection = { type: 'item' | 'opening'; id: string } | null;
export type CameraView = 'top' | 'corner' | 'inside';
export type PanelId = 'furniture' | 'room' | 'openings' | 'checks' | 'properties';
export type SaveState = 'saved' | 'saving' | 'error';

const HISTORY_LIMIT = 100;

interface EditorState {
  lang: Lang;
  booted: boolean;
  storageOk: boolean;
  projects: ProjectSummary[];
  project: Project | null;
  past: Project[];
  future: Project[];
  /** Project as it was when the current drag began; null when nothing is being dragged. */
  gesture: Project | null;
  saveState: SaveState;
  selection: Selection;
  view: '2d' | '3d';
  camera: CameraView;
  snap: boolean;
  /** Which panel is open. On a phone this is the bottom sheet; null means closed. */
  panel: PanelId | null;

  boot: () => Promise<void>;
  setLang: (lang: Lang) => void;
  goHome: () => Promise<void>;
  openProject: (id: string) => Promise<boolean>;
  newProject: (name: string, room: Partial<Room>) => Promise<void>;
  openSample: () => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveNow: () => Promise<void>;

  select: (s: Selection) => void;
  setView: (v: '2d' | '3d') => void;
  setCamera: (c: CameraView) => void;
  setSnap: (on: boolean) => void;
  setPanel: (p: PanelId | null) => void;

  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;

  updateRoom: (patch: Partial<Room>) => void;
  addItem: (kind: CatalogKind, over?: Partial<FurnitureItem>) => void;
  updateItem: (id: string, patch: Partial<FurnitureItem>) => void;
  duplicateSelected: () => void;
  removeSelected: () => void;
  addOpening: (type: Opening['type']) => void;
  updateOpening: (id: string, patch: Partial<Opening>) => void;
  addLayout: () => void;
  removeLayout: (id: string) => void;
  switchLayout: (id: string) => void;
}

export const useEditor = create<EditorState>()((set, get) => {
  /** Every edit passes here. Inside a drag only the first state is kept, so one drag is one undo step. */
  const apply = (next: Project, extra: Partial<EditorState> = {}) => {
    const { project, past, gesture } = get();
    if (!project || next === project) return;
    set({
      project: { ...next, updatedAt: Date.now() },
      ...(gesture ? {} : { past: [...past.slice(-HISTORY_LIMIT + 1), project], future: [] }),
      ...extra,
    });
  };
  const edit = (fn: (p: Project) => Project, extra?: Partial<EditorState>) => {
    const p = get().project;
    if (p) apply(fn(p), extra);
  };
  const stillThere = (p: Project, s: Selection): Selection => {
    if (!s) return null;
    const list: Array<{ id: string }> = s.type === 'opening' ? p.openings : (p.layouts.find((l) => l.id === p.activeLayoutId)?.items ?? []);
    return list.some((x) => x.id === s.id) ? s : null;
  };
  const show = (project: Project) => {
    set({ project, past: [], future: [], gesture: null, selection: null, saveState: 'saved' });
    setMeta('lastProject', project.id).catch(() => set({ storageOk: false }));
  };
  const refresh = async () => {
    try { set({ projects: await listProjects() }); } catch { set({ storageOk: false }); }
  };

  return {
    lang: 'ar', booted: false, storageOk: true, projects: [], project: null, past: [], future: [], gesture: null,
    saveState: 'saved', selection: null, view: '3d', camera: 'top', snap: true, panel: null,

    async boot() {
      try {
        const lang = await getMeta('lang');
        if (lang === 'ar' || lang === 'en') set({ lang });
        const last = await getMeta('lastProject');
        await refresh();
        if (last) await get().openProject(last);
        else if (last === undefined && get().projects.length === 0) await get().openSample();
      } catch {
        set({ storageOk: false });
        show(createSampleProject(STRINGS[get().lang].sampleName));
      }
      set({ booted: true });
    },
    setLang(lang) {
      set({ lang });
      setMeta('lang', lang).catch(() => set({ storageOk: false }));
    },
    async goHome() {
      await get().saveNow();
      set({ project: null, selection: null, panel: null });
      setMeta('lastProject', '').catch(() => undefined);
      await refresh();
    },
    async openProject(id) {
      const res = await readProject(id);
      if (!res?.ok) return false;
      show(res.project);
      return true;
    },
    async newProject(name, room) {
      const p = createProject(name, room);
      show(p);
      set({ view: '2d', panel: null });
      await get().saveNow();
    },
    async openSample() {
      show(createSampleProject(STRINGS[get().lang].sampleName));
      set({ view: '3d', camera: 'top' });
      await get().saveNow();
    },
    async renameProject(id, name) {
      const clean = name.trim().slice(0, 80);
      if (!clean) return;
      if (get().project?.id === id) return edit((p) => ({ ...p, name: clean }));
      const res = await readProject(id);
      if (res?.ok) await saveProject({ ...res.project, name: clean, updatedAt: Date.now() });
      await refresh();
    },
    async duplicateProject(id) {
      const res = await readProject(id);
      if (!res?.ok) return;
      const now = Date.now();
      const name = fill(STRINGS[get().lang].copyOf, { name: res.project.name }).slice(0, 80);
      await saveProject({ ...res.project, id: createId('project'), name, createdAt: now, updatedAt: now });
      await refresh();
    },
    async deleteProject(id) {
      await removeProject(id);
      await refresh();
    },
    async saveNow() {
      const p = get().project;
      if (!p) return;
      try {
        await saveProject(p);
        if (get().project === p) set({ saveState: 'saved' });
      } catch {
        set({ saveState: 'error' });
      }
    },

    select: (selection) => set({ selection }),
    setView: (view) => set({ view }),
    setCamera: (camera) => set({ camera }),
    setSnap: (snap) => set({ snap }),
    setPanel: (panel) => set({ panel }),

    beginGesture() {
      if (!get().gesture) set({ gesture: get().project });
    },
    endGesture() {
      const { gesture, project, past } = get();
      if (!gesture) return;
      set({ gesture: null, ...(gesture !== project ? { past: [...past.slice(-HISTORY_LIMIT + 1), gesture], future: [] } : {}) });
    },
    undo() {
      const { past, project, future, selection } = get();
      const prev = past.at(-1);
      if (!prev || !project) return;
      set({ project: { ...prev, updatedAt: Date.now() }, past: past.slice(0, -1), future: [project, ...future], selection: stillThere(prev, selection), gesture: null });
    },
    redo() {
      const { past, project, future, selection } = get();
      const next = future[0];
      if (!next || !project) return;
      set({ project: { ...next, updatedAt: Date.now() }, past: [...past, project], future: future.slice(1), selection: stillThere(next, selection), gesture: null });
    },

    updateRoom: (patch) => edit((p) => ops.patchRoom(p, patch)),
    addItem(kind, over) {
      const p = get().project;
      if (!p) return;
      const res = ops.addItem(p, kind, over);
      apply(res.project, { selection: { type: 'item', id: res.id } });
    },
    updateItem: (id, patch) => edit((p) => ops.patchItem(p, id, patch)),
    duplicateSelected() {
      const { project: p, selection: s } = get();
      const res = p && s?.type === 'item' ? ops.duplicateItem(p, s.id) : null;
      if (res) apply(res.project, { selection: { type: 'item', id: res.id } });
    },
    removeSelected() {
      const s = get().selection;
      if (s) edit((p) => (s.type === 'item' ? ops.removeItem(p, s.id) : ops.removeOpening(p, s.id)), { selection: null });
    },
    addOpening(type) {
      const p = get().project;
      if (!p) return;
      const res = ops.addOpening(p, type);
      apply(res.project, { selection: { type: 'opening', id: res.id } });
    },
    updateOpening: (id, patch) => edit((p) => ops.patchOpening(p, id, patch)),
    addLayout: () => edit(ops.addLayout),
    removeLayout: (id) => edit((p) => ops.removeLayout(p, id), { selection: null }),
    switchLayout(id) {
      const { project, selection } = get();
      if (!project || project.activeLayoutId === id) return;
      const next = { ...project, activeLayoutId: id, updatedAt: Date.now() };
      set({ project: next, selection: stillThere(next, selection) }); // looking around is not an edit, so no undo step
    },
  };
});

/** Save shortly after the last change, and immediately when the page is being left. */
export function startAutosave(delay = 350): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => { clearTimeout(timer); timer = undefined; void useEditor.getState().saveNow(); };
  const stop = useEditor.subscribe((s, prev) => {
    if (!s.project || s.project === prev.project || s.project.id !== prev.project?.id) return;
    if (s.saveState !== 'saving') useEditor.setState({ saveState: 'saving' });
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  });
  const onLeave = () => { if (timer) flush(); };
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onLeave);
  }
  return () => {
    stop(); clearTimeout(timer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onLeave);
    }
  };
}
