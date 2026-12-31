import { Group, Line, Rect } from 'react-konva';
import { doorSwing, wallPoint } from '@/domain/geometry/walls';
import type { Opening, Room } from '@/domain/models/project';
import { ScreenLabel } from './konvaText';

export function OpeningShape({ opening: o, room, scale, selected, bad, onDown }: { opening: Opening; room: Room; scale: number; selected: boolean; bad: boolean; onDown: (e: PointerEvent) => void }) {
  const w = room.wallThickness;
  const a = wallPoint(room, o.wall, o.offset), b = wallPoint(room, o.wall, o.offset + o.width, -w);
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), W = Math.abs(a.x - b.x), H = Math.abs(a.y - b.y);
  const stroke = bad ? '#b3261e' : selected ? '#0e5a5e' : '#5d544b';
  const grow = Math.max(0, (32 / scale - w) / 2); // finger-sized target on a thin wall
  const along = o.wall === 'north' || o.wall === 'south';
  const swing = o.type === 'door' ? doorSwing(room, o) : null;
  const line = 1.5 / scale;
  return (
    <Group onPointerDown={(e) => { e.cancelBubble = true; onDown(e.evt); }}>
      {swing ? <Line points={swing.flatMap((p) => [p.x, p.y])} closed fill={bad ? '#b3261e' : '#0e5a5e'} opacity={0.1} listening={false} /> : null}
      {swing ? <Line points={swing.slice(1).flatMap((p) => [p.x, p.y])} stroke={stroke} strokeWidth={line} dash={[5 / scale, 4 / scale]} listening={false} /> : null}
      {swing ? <Line points={[swing[0]!, swing.at(-1)!].flatMap((p) => [p.x, p.y])} stroke={stroke} strokeWidth={line * 2} listening={false} /> : null}
      <Rect x={x} y={y} width={W} height={H} fill={o.type === 'door' ? '#f6f1ea' : '#cfe5e8'} stroke={stroke} strokeWidth={(selected || bad ? 2.5 : 1) / scale} />
      {o.type === 'window' ? <Line points={along ? [x, y + H / 2, x + W, y + H / 2] : [x + W / 2, y, x + W / 2, y + H]} stroke="#4f7f87" strokeWidth={line} listening={false} /> : null}
      <Rect x={x - (along ? 0 : grow)} y={y - (along ? grow : 0)} width={W + (along ? 0 : grow * 2)} height={H + (along ? grow * 2 : 0)} fill="transparent" />
      {selected ? <ScreenLabel {...wallPoint(room, o.wall, o.offset + o.width / 2, 22 / scale)} text={`${Math.round(o.offset)} · ${Math.round(o.width)}`} scale={scale} tone="accent" /> : null}
    </Group>
  );
}
