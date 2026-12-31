import { Copy, Languages, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton, NumberField, TextField } from '@/components/common/controls';
import { Dialog } from '@/components/common/Dialog';
import { DEFAULT_ROOM } from '@/domain/models/project';
import { useT } from '@/i18n/useT';
import type { ProjectSummary } from '@/services/persistence/db';
import { useEditor } from '@/store/editor';
import { PlanThumb } from './PlanThumb';

export function Home() {
  const { t, lang } = useT();
  const projects = useEditor((s) => s.projects);
  const storageOk = useEditor((s) => s.storageOk);
  const { openProject, setLang, openSample, deleteProject, duplicateProject, renameProject } = useEditor.getState();
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<ProjectSummary | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { day: 'numeric', month: 'long' });

  return (
    <div className="h-full overflow-y-auto">
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 pb-6 pt-8 sm:px-8">
        <h1 className="flex-1 text-3xl">{t('projects')}</h1>
        <Button kind="quiet" icon={Languages} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{t('language')}</Button>
        <Button icon={Plus} onClick={() => setCreating(true)}>{t('newProject')}</Button>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-8">
        {!storageOk ? <p role="alert" className="mb-6 rounded-2xl bg-warn-soft p-4 text-warn">{t('storageFailed')}</p> : null}
        {projects.length === 0 ? (
          <div className="grid justify-items-start gap-4 py-10"><p className="text-lg">{t('noProjects')}</p><Button kind="quiet" onClick={() => void openSample()}>{t('openSample')}</Button></div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
            {projects.map((p) => (
              <li key={p.id} data-project={p.name}>
                {p.project ? (
                  <button type="button" onClick={() => void openProject(p.id)} aria-label={`${t('open')}: ${p.name}`} className="block aspect-[4/3] w-full overflow-hidden rounded-3xl bg-stage p-5 transition-transform hover:-translate-y-0.5">
                    <PlanThumb project={p.project} />
                  </button>
                ) : <p className="grid aspect-[4/3] place-items-center rounded-3xl bg-field p-5 text-center text-muted">{t('unreadable')}</p>}
                <div className="flex items-center gap-0.5 pt-2">
                  <div className="min-w-0 flex-1 ps-1"><p className="truncate font-medium">{p.name}</p>
                    <p className="text-sm text-muted">{p.project ? <><span className="num">{p.width} × {p.length}</span> {t('cm')}، </> : null}{date.format(p.updatedAt)}</p></div>
                  {p.project ? <><IconButton icon={Pencil} label={t('rename')} onClick={() => setRenaming({ id: p.id, name: p.name })} /><IconButton icon={Copy} label={t('duplicate')} onClick={() => void duplicateProject(p.id)} /></> : null}
                  <IconButton icon={Trash2} label={t('delete')} onClick={() => setRemoving(p)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      {creating ? <NewRoomDialog onClose={() => setCreating(false)} /> : null}
      {removing ? (
        <Dialog title={t('deleteProjectAsk', { name: removing.name })} onClose={() => setRemoving(null)}>
          <div className="flex gap-2"><Button kind="bad" onClick={() => { void deleteProject(removing.id); setRemoving(null); }}>{t('delete')}</Button><Button kind="quiet" onClick={() => setRemoving(null)}>{t('cancel')}</Button></div>
        </Dialog>
      ) : null}
      {renaming ? (
        <Dialog title={t('rename')} onClose={() => setRenaming(null)}>
          <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void renameProject(renaming.id, renaming.name); setRenaming(null); }}>
            <TextField label={t('projectName')} value={renaming.name} onChange={(name) => setRenaming({ ...renaming, name })} />
            <div className="flex gap-2"><Button type="submit" disabled={!renaming.name.trim()}>{t('done')}</Button><Button kind="quiet" onClick={() => setRenaming(null)}>{t('cancel')}</Button></div>
          </form>
        </Dialog>
      ) : null}
    </div>
  );
}

function NewRoomDialog({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const newProject = useEditor((s) => s.newProject);
  const [name, setName] = useState('');
  const [room, setRoom] = useState({ width: DEFAULT_ROOM.width, length: DEFAULT_ROOM.length, height: DEFAULT_ROOM.height });
  return (
    <Dialog title={t('newProject')} onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); onClose(); void newProject(name.trim() || t('newProject'), room); }}>
        <TextField label={t('projectName')} value={name} placeholder={t('newProject')} onChange={setName} />
        <div className="grid grid-cols-3 gap-2">
          <NumberField label={t('width')} value={room.width} min={150} max={1500} onChange={(width) => setRoom((r) => ({ ...r, width }))} />
          <NumberField label={t('length')} value={room.length} min={150} max={1500} onChange={(length) => setRoom((r) => ({ ...r, length }))} />
          <NumberField label={t('ceiling')} value={room.height} min={200} max={600} onChange={(height) => setRoom((r) => ({ ...r, height }))} />
        </div>
        <div className="flex gap-2"><Button type="submit">{t('create')}</Button><Button kind="quiet" onClick={onClose}>{t('cancel')}</Button></div>
      </form>
    </Dialog>
  );
}
