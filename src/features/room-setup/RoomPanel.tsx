import { ColorField, NumberField } from '@/components/common/controls';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useProject } from '@/store/selectors';

export const WALL_COLORS = ['#EBDFD1', '#F4F1EC', '#E6D6CC', '#D9DCCB', '#CFDAD9', '#D8CCD6'];
export const FLOOR_COLORS = ['#A98868', '#D9BC94', '#B78F62', '#7D5F48', '#CFC6BA', '#B9AFA4'];

export function RoomPanel() {
  const { t } = useT();
  const { room } = useProject();
  const update = useEditor((s) => s.updateRoom);
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t('width')} value={room.width} min={150} max={1500} onChange={(width) => update({ width })} />
        <NumberField label={t('length')} value={room.length} min={150} max={1500} onChange={(length) => update({ length })} />
        <NumberField label={t('ceiling')} value={room.height} min={200} max={600} onChange={(height) => update({ height })} />
        <NumberField label={t('wallThickness')} value={room.wallThickness} min={5} max={60} onChange={(wallThickness) => update({ wallThickness })} />
      </div>
      <ColorField label={t('wallColor')} value={room.wallColor} swatches={WALL_COLORS} onChange={(wallColor) => update({ wallColor })} />
      <ColorField label={t('floorColor')} value={room.floorColor} swatches={FLOOR_COLORS} onChange={(floorColor) => update({ floorColor })} />
    </div>
  );
}
