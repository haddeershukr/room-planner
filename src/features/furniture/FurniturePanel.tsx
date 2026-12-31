import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, NumberField, TextField } from '@/components/common/controls';
import { CATALOG } from '@/domain/models/catalog';
import { CATEGORIES, type Category } from '@/domain/models/project';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { SymbolThumb } from './SymbolSvg';

/** Which model stands in for a custom piece of each category. */
const CUSTOM_KIND = {
  bed: 'bed-double', wardrobe: 'wardrobe', nightstand: 'nightstand', desk: 'desk', chair: 'chair', dresser: 'dresser', bookcase: 'bookcase', sofa: 'sofa', storage: 'cabinet', mirror: 'mirror-standing', rug: 'rug', decor: 'plant',
} as const satisfies Record<Category, (typeof CATALOG)[number]['kind']>;

export function FurniturePanel({ onAdded }: { onAdded?: () => void }) {
  const { t, categories, kinds } = useT();
  const addItem = useEditor((s) => s.addItem);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return CATEGORIES.map((c) => ({
      c, entries: CATALOG.filter((e) => e.category === c && (!needle || kinds[e.kind].toLowerCase().includes(needle) || categories[c].toLowerCase().includes(needle))),
    })).filter((g) => g.entries.length > 0);
  }, [q, kinds, categories]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <label className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-accent">
        <Search size={18} aria-hidden className="text-muted" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchFurniture')} aria-label={t('searchFurniture')} className="h-11 w-full min-w-0 bg-transparent outline-none placeholder:text-muted" />
      </label>
      {groups.map(({ c, entries }) => (
        <section key={c} aria-label={categories[c]}>
          <h3 className="mb-2 text-[15px]">{categories[c]}</h3>
          <div className="grid grid-cols-3 gap-2">
            {entries.map((e) => (
              <button key={e.kind} type="button" data-kind={e.kind} onClick={() => { addItem(e.kind); onAdded?.(); }}
                className="group grid gap-1 rounded-2xl bg-field p-2 text-center transition-colors hover:bg-accent-soft">
                <span className="mx-auto block size-16"><SymbolThumb item={e} /></span>
                <span className="text-[13px] font-medium leading-tight">{kinds[e.kind]}</span>
                <span className="num text-[13px] text-muted">{e.width} × {e.depth}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {groups.length === 0 ? <p className="text-muted">{t('noMatch', { q })}</p> : null}
      <CustomPiece {...(onAdded ? { onAdded } : {})} />
    </div>
  );
}

function CustomPiece({ onAdded }: { onAdded?: () => void }) {
  const { t, categories } = useT();
  const addItem = useEditor((s) => s.addItem);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('storage');
  const [size, setSize] = useState({ width: 100, depth: 50, height: 80 });
  return (
    <form className="grid gap-3 rounded-2xl border border-line p-4" aria-label={t('custom')}
      onSubmit={(e) => { e.preventDefault(); addItem(CUSTOM_KIND[category], { name: name.trim(), ...size }); setName(''); onAdded?.(); }}>
      <h3 className="text-[15px]">{t('custom')}</h3>
      <TextField label={t('name')} value={name} onChange={setName} />
      <label className="grid gap-1 text-sm text-muted">{t('category')}
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="h-11 rounded-xl border border-line bg-white px-3 text-base text-ink">
          {CATEGORIES.map((c) => <option key={c} value={c}>{categories[c]}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        {(['width', 'depth', 'height'] as const).map((k) => <NumberField key={k} label={t(k)} value={size[k]} min={1} max={1000} onChange={(v) => setSize((s) => ({ ...s, [k]: v }))} />)}
      </div>
      <Button type="submit" icon={Plus}>{t('customAdd')}</Button>
    </form>
  );
}
