import { useEffect } from 'react';
import { Home } from '@/features/projects/Home';
import { useShortcuts } from '@/hooks/useShortcuts';
import { useT } from '@/i18n/useT';
import { startAutosave, useEditor } from '@/store/editor';
import { Workspace } from './Workspace';

export function App() {
  const { t, lang, dir } = useT();
  const booted = useEditor((s) => s.booted);
  const open = useEditor((s) => s.project !== null);
  useEffect(() => {
    const stop = startAutosave();
    void useEditor.getState().boot();
    return stop;
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = t('appName');
  }, [lang, dir, t]);
  useShortcuts();
  if (!booted && !open) return <p className="grid h-full place-items-center text-lg font-medium">{t('appName')}</p>;
  return open ? <Workspace /> : <Home />;
}
