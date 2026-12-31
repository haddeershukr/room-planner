import { Circle, Group, Line, Path, Rect } from 'react-konva';
import { type Side, clearanceStrip, footprint, gapsAround } from '@/domain/geometry/item';
import { type Point, boundsOf, rotatePoint } from '@/domain/geometry/polygon';
import type { FurnitureItem, Room } from '@/domain/models/project';
import { ScreenLabel } from './konvaText';
import type { Guides, useCanvasGestures } from './useCanvasGestures';

const ACCENT = '#0e5a5e';
type Begin = ReturnType<typeof useCanvasGestures>['begin'];

export function SelectionOverlay({ item, items, room, scale, guides, begin }: { item: FurnitureItem; items: readonly FurnitureItem[]; room: Room; scale: number; guides: Guides; begin: Begin }) {
  const { width: w, depth: d, x, y, rotation } = item;
  const px = 1 / scale;
  const place = (lx: number, ly: number): Point => { const p = rotatePoint({ x: lx, y: ly }, rotation); return { x: p.x + x, y: p.y + y }; };
  const b = boundsOf(footprint(item));
  const g = gapsAround(item, items, room);
  const mid = { x: (Math.max(0, b.minX) + Math.min(room.width, b.maxX)) / 2, y: (Math.max(0, b.minY) + Math.min(room.length, b.maxY)) / 2 };
  const gapLines: Array<{ from: Point; to: Point; cm: number }> = [
    { from: { x: b.minX, y: mid.y }, to: { x: b.minX - g.left, y: mid.y }, cm: g.left },
    { from: { x: b.maxX, y: mid.y }, to: { x: b.maxX + g.right, y: mid.y }, cm: g.right },
    { from: { x: mid.x, y: b.minY }, to: { x: mid.x, y: b.minY - g.up }, cm: g.up },
    { from: { x: mid.x, y: b.maxY }, to: { x: mid.x, y: b.maxY + g.down }, cm: g.down },
  ];
  const strips: Array<[Side, number]> = [['front', item.clearance.front], ['left', item.clearance.side], ['right', item.clearance.side]];
  const sides: Array<[Side, number, number]> = [['front', 0, d / 2], ['back', 0, -d / 2], ['left', -w / 2, 0], ['right', w / 2, 0]];
  // Handles sit just outside small pieces so they never cover them.
  const out = Math.max(0, (44 - Math.min(w, d) * scale) / 2) * px;
  const turn = place(0, -d / 2 - out - 34 * px);
  const root = place(0, -d / 2);

  return (
    <Group>
      {strips.map(([side, cm]) => (cm > 0 ? <Line key={side} points={clearanceStrip(item, side, cm).flatMap((p) => [p.x, p.y])} closed fill={ACCENT} opacity={0.12} listening={false} /> : null))}
      {guides.x !== null ? <Line points={[guides.x, 0, guides.x, room.length]} stroke={ACCENT} strokeWidth={px} dash={[6 * px, 4 * px]} listening={false} /> : null}
      {guides.y !== null ? <Line points={[0, guides.y, room.width, guides.y]} stroke={ACCENT} strokeWidth={px} dash={[6 * px, 4 * px]} listening={false} /> : null}
      {gapLines.map((l, i) => (l.cm >= 1 ? (
        <Group key={i} listening={false}>
          <Line points={[l.from.x, l.from.y, l.to.x, l.to.y]} stroke={ACCENT} strokeWidth={px} />
          {l.cm * scale > 34 ? <ScreenLabel x={(l.from.x + l.to.x) / 2} y={(l.from.y + l.to.y) / 2} text={String(Math.round(l.cm))} scale={scale} /> : null}
        </Group>
      ) : null))}
      <Group x={x} y={y} rotation={rotation} listening={false}><Rect x={-w / 2} y={-d / 2} width={w} height={d} stroke={ACCENT} strokeWidth={2 * px} /></Group>
      <ScreenLabel x={x} y={y} text={`${Math.round(w)} × ${Math.round(d)}`} scale={scale} tone="accent" />
      {sides.map(([side, lx, ly]) => {
        const p = place(lx + Math.sign(lx) * out, ly + Math.sign(ly) * out);
        const flat = side === 'front' || side === 'back';
        return (
          <Group key={side} x={p.x} y={p.y} rotation={rotation} onPointerDown={(e) => { e.cancelBubble = true; begin(e.evt, () => ({ kind: 'resize', item, side })); }}>
            <Rect x={-16 * px} y={-16 * px} width={32 * px} height={32 * px} fill="transparent" />
            <Rect x={(flat ? -11 : -4) * px} y={(flat ? -4 : -11) * px} width={(flat ? 22 : 8) * px} height={(flat ? 8 : 22) * px} cornerRadius={4 * px} fill="#fff" stroke={ACCENT} strokeWidth={2 * px} />
          </Group>
        );
      })}
      <Line points={[root.x, root.y, turn.x, turn.y]} stroke={ACCENT} strokeWidth={px} listening={false} />
      <Group x={turn.x} y={turn.y} scaleX={px} scaleY={px} onPointerDown={(e) => { e.cancelBubble = true; begin(e.evt, (at) => ({ kind: 'rotate', item, startAngle: (Math.atan2(at.y - y, at.x - x) * 180) / Math.PI })); }}>
        <Circle radius={22} fill="transparent" />
        <Circle radius={14} fill={ACCENT} />
        <Path data="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5" x={-7.2} y={-7.2} scaleX={0.6} scaleY={0.6} stroke="#fff" strokeWidth={2.6} lineCap="round" lineJoin="round" />
      </Group>
    </Group>
  );
}
