import { openingApron } from '@/domain/geometry/walls';
import { boundsOf } from '@/domain/geometry/polygon';
import { type Project, activeLayout } from '@/domain/models/project';
import { SymbolShapes } from '@/features/furniture/SymbolSvg';
import { drawOrder } from '@/features/furniture/order';

export function PlanThumb({ project }: { project: Project }) {
  const { room, openings } = project;
  const w = room.wallThickness;
  return (
    <svg viewBox={`${-w} ${-w} ${room.width + w * 2} ${room.length + w * 2}`} className="size-full" aria-hidden>
      <rect x={-w} y={-w} width={room.width + w * 2} height={room.length + w * 2} fill="#fff" />
      <rect width={room.width} height={room.length} fill={room.floorColor} fillOpacity={0.55} />
      {openings.map((o) => {
        const b = boundsOf(openingApron(room, o, 1));
        const side = o.wall === 'north' || o.wall === 'south';
        return <rect key={o.id} x={side ? b.minX : o.wall === 'west' ? -w : room.width} y={side ? (o.wall === 'north' ? -w : room.length) : b.minY} width={side ? o.width : w} height={side ? w : o.width} fill={o.type === 'door' ? '#8d8175' : '#a9cbd0'} />;
      })}
      {drawOrder(activeLayout(project).items).map((i) => <g key={i.id} transform={`translate(${i.x} ${i.y}) rotate(${i.rotation})`}><SymbolShapes item={i} /></g>)}
    </svg>
  );
}
