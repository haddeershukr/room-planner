import { Copy, RotateCw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { IconButton } from '@/components/common/controls';
import { normalizeRotation } from '@/domain/geometry/item';
import { useIsDesktop } from '@/hooks/useMedia';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useSelectedItem, useSelectedOpening } from '@/store/selectors';

export function SelectionBar() {
  const { t, itemName } = useT();
  const item = useSelectedItem();
  const opening = useSelectedOpening();
  const desktop = useIsDesktop();
  const { updateItem, duplicateSelected, removeSelected, setPanel, select } = useEditor.getState();
  if (!item && !opening) return null;
  const size = item ? `${Math.round(item.width)} × ${Math.round(item.depth)}` : `${opening!.width} × ${opening!.height}`;
  return (
    <div role="toolbar" aria-label={t('properties')} className="sheet-in flex max-w-full items-center rounded-2xl bg-white p-1.5 shadow-md">
      <div className="min-w-0 px-2 leading-tight"><p className="max-w-32 truncate text-[15px] font-medium">{item ? itemName(item) : t(opening!.type)}</p><p className="num text-[13px] text-muted">{size}</p></div>
      {item ? <IconButton icon={RotateCw} label={t('rotate')} onClick={() => updateItem(item.id, { rotation: normalizeRotation(item.rotation + 90) })} /> : null}
      {!desktop ? <IconButton icon={SlidersHorizontal} label={t('editSize')} onClick={() => setPanel('properties')} /> : null}
      {item ? <IconButton icon={Copy} label={t('duplicate')} onClick={duplicateSelected} /> : null}
      <IconButton icon={Trash2} label={t('delete')} onClick={removeSelected} tone="bad" />
      {!desktop ? <IconButton icon={X} label={t('close')} onClick={() => select(null)} /> : null}
    </div>
  );
}
