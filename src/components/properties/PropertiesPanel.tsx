import { Copy, RotateCw, Trash2 } from 'lucide-react';
import { Button, ColorField, NumberField, Segmented, TextField } from '@/components/common/controls';
import { gapsAround, normalizeRotation } from '@/domain/geometry/item';
import { type FurnitureItem, type Opening, WALLS } from '@/domain/models/project';
import { wallLength } from '@/domain/geometry/walls';
import { IssueList } from '@/features/measurements/IssueList';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useIssues, useItems, useProject, useSelectedItem, useSelectedOpening } from '@/store/selectors';

const SWATCHES = ['#C99A66', '#EFE9DF', '#9AA583', '#7A3A52', '#D9B8A6', '#2F2D2B'];

export function PropertiesPanel() {
  const item = useSelectedItem();
  const opening = useSelectedOpening();
  if (item) return <ItemProperties key={item.id} item={item} />;
  if (opening) return <OpeningProperties key={opening.id} opening={opening} />;
  return null;
}

function ItemProperties({ item }: { item: FurnitureItem }) {
  const { t, itemName } = useT();
  const { updateItem, duplicateSelected, removeSelected, beginGesture, endGesture } = useEditor.getState();
  const issues = useIssues().filter((i) => i.itemIds.includes(item.id));
  const set = (patch: Partial<FurnitureItem>) => updateItem(item.id, patch);
  return (
    <div className="grid gap-5">
      <IssueList issues={issues} />
      <div className="grid grid-cols-3 gap-2">
        <NumberField label={t('width')} value={item.width} min={1} max={1000} onChange={(width) => set({ width })} />
        <NumberField label={t('depth')} value={item.depth} min={1} max={1000} onChange={(depth) => set({ depth })} />
        <NumberField label={t('height')} value={item.height} min={1} max={1000} onChange={(height) => set({ height })} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button kind="quiet" icon={RotateCw} onClick={() => set({ rotation: normalizeRotation(item.rotation + 90) })}>90°</Button>
        <Button kind="quiet" icon={Copy} onClick={duplicateSelected}>{t('duplicate')}</Button>
        <Button kind="quiet" icon={Trash2} onClick={removeSelected}>{t('delete')}</Button>
      </div>
      <Gaps item={item} />
      <div className="grid grid-cols-3 gap-2">
        <NumberField label={t('fromLeft')} value={item.x} min={-200} max={1700} onChange={(x) => set({ x })} />
        <NumberField label={t('fromTop')} value={item.y} min={-200} max={1700} onChange={(y) => set({ y })} />
        <NumberField label={t('rotation')} value={item.rotation} min={-360} max={360} unit="°" step={5} onChange={(r) => set({ rotation: normalizeRotation(r) })} />
      </div>
      {item.placement === 'wall' ? <NumberField label={t('elevation')} value={item.elevation} min={0} max={500} onChange={(elevation) => set({ elevation })} /> : null}
      <ColorField label={t('color')} value={item.color} swatches={SWATCHES} onChange={(color) => set({ color })} />
      <div onFocus={beginGesture} onBlur={endGesture}><TextField label={t('name')} value={item.name} placeholder={itemName({ ...item, name: '' })} onChange={(name) => set({ name })} /></div>
      {item.placement === 'floor' ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 font-medium">{t('clearance')}</legend>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t('clearanceFront')} value={item.clearance.front} min={0} max={300} onChange={(front) => set({ clearance: { ...item.clearance, front } })} />
            <NumberField label={t('clearanceSide')} value={item.clearance.side} min={0} max={300} onChange={(side) => set({ clearance: { ...item.clearance, side } })} />
          </div>
          <p className="text-sm text-muted">{t('clearanceHint')}</p>
        </fieldset>
      ) : null}
    </div>
  );
}

function Gaps({ item }: { item: FurnitureItem }) {
  const { t, walls } = useT();
  const { room } = useProject();
  const items = useItems();
  const g = gapsAround(item, items, room);
  const cell = (label: string, v: number) => (
    <div className="flex items-baseline justify-between gap-2 rounded-xl bg-field px-3 py-2"><dt className="text-sm text-muted">{label}</dt><dd className="num text-lg font-medium">{Math.round(v)}</dd></div>
  );
  return (
    <section aria-label={t('measured')}>
      <h3 className="mb-2 text-[15px]">{t('measured')} <span className="font-normal text-muted">({t('cm')})</span></h3>
      <dl className="grid grid-cols-2 gap-2">{cell(walls.north, g.up)}{cell(walls.south, g.down)}{cell(walls.east, g.right)}{cell(walls.west, g.left)}</dl>
    </section>
  );
}

function OpeningProperties({ opening: o }: { opening: Opening }) {
  const { t, walls } = useT();
  const { room } = useProject();
  const { updateOpening, removeSelected } = useEditor.getState();
  const issues = useIssues().filter((i) => i.openingIds.includes(o.id));
  const set = (patch: Partial<Opening>) => updateOpening(o.id, patch);
  const length = wallLength(room, o.wall);
  return (
    <div className="grid gap-5">
      <IssueList issues={issues} />
      <div className="grid gap-1.5"><span className="text-sm text-muted">{t('wall')}</span>
        <Segmented label={t('wall')} compact value={o.wall} options={WALLS.map((w) => ({ value: w, label: walls[w] }))}
          onChange={(wall) => set({ wall, offset: Math.max(0, Math.min(o.offset, wallLength(room, wall) - o.width)) })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t('width')} value={o.width} min={20} max={length} onChange={(width) => set({ width })} />
        <NumberField label={t('height')} value={o.height} min={20} max={600} onChange={(height) => set({ height })} />
        <NumberField label={t('offset')} value={o.offset} min={0} max={Math.max(0, length - o.width)} onChange={(offset) => set({ offset })} />
        {o.type === 'window' ? <NumberField label={t('sill')} value={o.sill} min={0} max={500} onChange={(sill) => set({ sill })} /> : null}
      </div>
      {o.type === 'door' ? (
        <>
          <div className="grid gap-1.5"><span className="text-sm text-muted">{t('swing')}</span>
            <Segmented label={t('swing')} value={o.swing} options={[{ value: 'in', label: t('swingIn') }, { value: 'out', label: t('swingOut') }]} onChange={(swing) => set({ swing })} /></div>
          <div className="grid gap-1.5"><span className="text-sm text-muted">{t('hinge')}</span>
            <Segmented label={t('hinge')} value={o.hinge} options={[{ value: 'start', label: t('hingeStart') }, { value: 'end', label: t('hingeEnd') }]} onChange={(hinge) => set({ hinge })} /></div>
        </>
      ) : null}
      <Button kind="quiet" icon={Trash2} onClick={removeSelected}>{t('delete')}</Button>
    </div>
  );
}
