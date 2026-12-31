import { Html, Line } from '@react-three/drei';
import { footprint, gapsAround } from '@/domain/geometry/item';
import { type Polygon, boundsOf } from '@/domain/geometry/polygon';
import type { FurnitureItem, Room } from '@/domain/models/project';
import type { Issue } from '@/domain/validation/validate';
import type { Vec3 } from './models/parts';
import { toScene } from './space';

const COLORS = { error: '#d2281e', warning: '#d48a00' } as const;

function Outline({ poly, room, color, width }: { poly: Polygon; room: Room; color: string; width: number }) {
  const pts = [...poly, poly[0]!].map((p) => toScene(room, p.x, p.y, 2));
  return <Line points={pts} color={color} lineWidth={width} depthTest={false} transparent renderOrder={20} />;
}

/** Outlines on the floor: problems always, the selected piece with the free space around it in cm. */
export function SelectionMarks({ items, room, selectedId, severity }: { items: readonly FurnitureItem[]; room: Room; selectedId: string | null; severity: (id: string) => Issue['severity'] | null }) {
  const selected = items.find((i) => i.id === selectedId);
  return (
    <group>
      {items.map((i) => { const s = severity(i.id); return s ? <Outline key={i.id} poly={footprint(i)} room={room} color={COLORS[s]} width={3.5} /> : null; })}
      {selected ? <><Outline poly={footprint(selected)} room={room} color="#0e5a5e" width={4} /><GapLines item={selected} items={items} room={room} /></> : null}
    </group>
  );
}

function GapLines({ item, items, room }: { item: FurnitureItem; items: readonly FurnitureItem[]; room: Room }) {
  if (item.placement === 'surface') return null;
  const b = boundsOf(footprint(item)), g = gapsAround(item, items, room);
  const mx = (b.minX + b.maxX) / 2, my = (b.minY + b.maxY) / 2;
  const lines: Array<[number, Vec3, Vec3]> = [
    [g.left, toScene(room, b.minX, my, 3), toScene(room, b.minX - g.left, my, 3)],
    [g.right, toScene(room, b.maxX, my, 3), toScene(room, b.maxX + g.right, my, 3)],
    [g.up, toScene(room, mx, b.minY, 3), toScene(room, mx, b.minY - g.up, 3)],
    [g.down, toScene(room, mx, b.maxY, 3), toScene(room, mx, b.maxY + g.down, 3)],
  ];
  return lines.map(([cm, from, to], i) => (cm >= 12 ? (
    <group key={i}>
      <Line points={[from, to]} color="#0e5a5e" lineWidth={2} depthTest={false} transparent renderOrder={21} />
      <Html position={[(from[0] + to[0]) / 2, 0.03, (from[2] + to[2]) / 2]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className="num rounded-lg bg-white px-2 py-0.5 text-sm font-medium text-ink shadow-sm">{Math.round(cm)}</span>
      </Html>
    </group>
  ) : null));
}
