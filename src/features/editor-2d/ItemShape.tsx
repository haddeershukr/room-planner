import { memo } from 'react';
import { Circle, Group, Line, Path, Rect } from 'react-konva';
import type { FurnitureItem } from '@/domain/models/project';
import type { Issue } from '@/domain/validation/validate';
import { symbolFor, toneColor } from '@/features/furniture/symbols';
import { useT } from '@/i18n/useT';
import { rotatePoint } from '@/domain/geometry/polygon';
import { ScreenLabel } from './konvaText';

interface Props { item: FurnitureItem; scale: number; severity: Issue['severity'] | null; onDown: (e: PointerEvent) => void }

export const ItemShape = memo(function ItemShape({ item, scale, severity, onDown }: Props) {
  const line = { stroke: toneColor('line', item.color), strokeWidth: 1 / scale };
  const { width: w, depth: d } = item;
  const alert = severity === 'error' ? '#b3261e' : severity === 'warning' ? '#b87400' : null;
  const grow = Math.max(0, (34 / scale - Math.min(w, d)) / 2);
  return (
    <Group>
      <Group x={item.x} y={item.y} rotation={item.rotation} onPointerDown={(e) => { e.cancelBubble = true; onDown(e.evt); }}
        shadowColor="#2a1c0e" shadowOpacity={item.placement === 'rug' ? 0 : 0.22} shadowBlur={item.placement === 'rug' ? 0 : 6} shadowOffsetY={2} opacity={item.placement === 'wall' ? 0.45 : 1}>
        {symbolFor(item).map((s, i) => {
          switch (s.t) {
            case 'rect': return <Rect key={i} x={s.x} y={s.y} width={Math.max(0, s.w)} height={Math.max(0, s.h)} cornerRadius={Math.min(s.r ?? 0, Math.abs(s.w) / 2, Math.abs(s.h) / 2)} fill={toneColor(s.fill, item.color)} {...line} />;
            case 'circle': return <Circle key={i} x={s.x} y={s.y} radius={s.r} fill={toneColor(s.fill, item.color)} {...line} />;
            case 'line': return <Line key={i} points={s.pts} {...line} />;
            case 'path': return <Path key={i} data={s.d} fill={toneColor(s.fill, item.color)} {...line} />;
          }
        })}
        {alert ? <Rect x={-w / 2} y={-d / 2} width={w} height={d} stroke={alert} strokeWidth={2.5 / scale} fill={severity === 'error' ? 'rgba(179,38,30,.16)' : 'transparent'} cornerRadius={3} dash={severity === 'error' ? [] : [8 / scale, 5 / scale]} listening={false} /> : null}
        {/* finger-sized target for small pieces */}
        <Rect x={-w / 2 - grow} y={-d / 2 - grow} width={w + grow * 2} height={d + grow * 2} fill="transparent" />
      </Group>
    </Group>
  );
});

/** Names and sizes, drawn above every piece so nothing covers them. Set a little towards the front, clear of screens at the back. */
export const ItemLabel = memo(function ItemLabel({ item, scale }: { item: FurnitureItem; scale: number }) {
  const { itemName } = useT();
  const small = Math.min(item.width, item.depth) * scale, long = Math.max(item.width, item.depth) * scale;
  if (small <= 34 || long <= 92 || item.placement === 'rug' || item.placement === 'wall') return null;
  const at = rotatePoint({ x: 0, y: item.category === 'bed' ? 0 : item.depth * 0.14 }, item.rotation);
  return <ScreenLabel x={item.x + at.x} y={item.y + at.y} text={`${itemName(item)}\n${Math.round(item.width)} × ${Math.round(item.depth)}`} scale={scale} tone="bare" size={small > 60 ? 14 : 13} />;
});
