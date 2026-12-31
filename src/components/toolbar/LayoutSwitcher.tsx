import { Plus, X } from 'lucide-react';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useProject } from '@/store/selectors';

/** 1 or 2? The same pieces in different arrangements. In 3D they slide to their new places. */
export function LayoutSwitcher() {
  const { t } = useT();
  const { layouts, activeLayoutId } = useProject();
  const { switchLayout, addLayout, removeLayout } = useEditor.getState();
  return (
    <div role="group" aria-label={t('layouts')} className="flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-md">
      {layouts.map((l) => {
        const on = l.id === activeLayoutId;
        return (
          <div key={l.id} className={`flex items-center rounded-xl transition-colors ${on ? 'bg-accent text-white' : 'hover:bg-field'}`}>
            <button type="button" aria-pressed={on} aria-label={t('layout', { name: l.name })} onClick={() => switchLayout(l.id)} className="num h-11 min-w-11 rounded-xl px-3 text-lg font-medium">{l.name}</button>
            {on && layouts.length > 1 ? <button type="button" aria-label={t('deleteLayout', { name: l.name })} onClick={() => removeLayout(l.id)} className="grid h-11 w-9 place-items-center rounded-xl opacity-80 hover:opacity-100"><X size={16} aria-hidden /></button> : null}
          </div>
        );
      })}
      <button type="button" aria-label={t('addLayout')} title={t('addLayout')} onClick={addLayout} className="grid size-11 shrink-0 place-items-center rounded-xl text-accent hover:bg-accent-soft"><Plus size={20} aria-hidden /></button>
    </div>
  );
}
