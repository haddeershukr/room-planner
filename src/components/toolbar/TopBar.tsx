import { ChevronLeft, ChevronRight, CloudOff, Languages, Redo2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { IconButton, Segmented } from '@/components/common/controls';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useProject } from '@/store/selectors';

export function TopBar() {
  const { t, dir, lang } = useT();
  const project = useProject();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const view = useEditor((s) => s.view);
  const saveState = useEditor((s) => s.saveState);
  const { undo, redo, goHome, setView, renameProject, saveNow, setLang } = useEditor.getState();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => { if (draft !== null) void renameProject(project.id, draft); setDraft(null); };
  return (
    <header className="z-20 flex h-15 shrink-0 items-center gap-1 border-b border-line bg-white px-2 pt-[env(safe-area-inset-top)] sm:px-3">
      <IconButton icon={dir === 'rtl' ? ChevronRight : ChevronLeft} label={t('back')} onClick={() => void goHome()} />
      <div className="min-w-0 flex-1">
        <input aria-label={t('projectName')} value={draft ?? project.name} maxLength={60} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          className="block h-7 w-full max-w-64 truncate rounded-md bg-transparent px-1 font-medium outline-none focus:bg-field" />
        <p role="status" data-save={saveState} className="flex items-center gap-1.5 whitespace-nowrap px-1 text-[13px] leading-4 text-muted">
          {saveState === 'error' ? <><CloudOff size={14} aria-hidden className="text-bad" /><button type="button" onClick={() => void saveNow()} className="font-medium text-bad underline">{t('saveError')}. {t('retry')}</button></> : t(saveState)}
        </p>
      </div>
      <IconButton icon={Undo2} label={t('undo')} onClick={undo} disabled={!canUndo} />
      <IconButton icon={Redo2} label={t('redo')} onClick={redo} disabled={!canRedo} />
      <div className="max-sm:hidden"><IconButton icon={Languages} label={t('language')} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} /></div>
      <Segmented compact label={`${t('view2d')} / ${t('view3d')}`} value={view} options={[{ value: '3d', label: t('view3d') }, { value: '2d', label: t('view2d') }]} onChange={setView} />
    </header>
  );
}
