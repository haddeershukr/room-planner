import type { FurnitureItem } from '@/domain/models/project';
import { type Shape, symbolFor, toneColor } from './symbols';

type Input = Pick<FurnitureItem, 'kind' | 'category' | 'width' | 'depth' | 'color'>;

export function SymbolShapes({ item }: { item: Input }) {
  const line = toneColor('line', item.color);
  const common = { stroke: line, strokeWidth: 1.2, vectorEffect: 'non-scaling-stroke' as const };
  return symbolFor(item).map((s: Shape, i) => {
    switch (s.t) {
      case 'rect': return <rect key={i} x={s.x} y={s.y} width={Math.max(0, s.w)} height={Math.max(0, s.h)} rx={s.r} fill={toneColor(s.fill, item.color)} {...common} />;
      case 'circle': return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={toneColor(s.fill, item.color)} {...common} />;
      case 'line': return <line key={i} x1={s.pts[0]} y1={s.pts[1]} x2={s.pts[2]} y2={s.pts[3]} {...common} />;
      case 'path': return <path key={i} d={s.d} fill={toneColor(s.fill, item.color)} {...common} />;
    }
  });
}

/** Library picture. Small things are enlarged a little so a lamp is still recognisable next to a wardrobe. */
export function SymbolThumb({ item }: { item: Input }) {
  const reach = Math.max(item.width, item.depth);
  const view = Math.max(reach * 1.12, 205 * Math.min(1, 0.35 + reach / 250));
  return (
    <svg viewBox={`${-view / 2} ${-view / 2} ${view} ${view}`} className="size-full" aria-hidden><SymbolShapes item={item} /></svg>
  );
}
