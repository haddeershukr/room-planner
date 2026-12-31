import { memo } from 'react';
import type { FurnitureItem } from '@/domain/models/project';
import { Bed, Dresser, FloorLamp, Nightstand, RoundMirror, StandingMirror, TableLamp, Vanity, Wardrobe } from './bedroom';
import { Basket, Bookcase, Books, Cabinet, Chair, Desk, Laptop, Monitor, Plant, Poster, Rug, Sofa, Stool, WallShelf } from './living';
import { Box } from './parts';
import type { ModelProps } from './types';

type Props = Pick<FurnitureItem, 'id' | 'kind' | 'width' | 'depth' | 'height' | 'color'>;

/** The one place that turns a `kind` into a model. Swap a case for a loaded asset and nothing else changes. */
export const Model = memo(function Model({ id, kind, width, depth, height, color }: Props) {
  const p: ModelProps = { id, w: width / 100, d: depth / 100, h: height / 100, color };
  switch (kind) {
    case 'bed-single': case 'bed-double': return <Bed {...p} />;
    case 'wardrobe': return <Wardrobe {...p} />;
    case 'wardrobe-sliding': return <Wardrobe {...p} sliding />;
    case 'nightstand': return <Nightstand {...p} />;
    case 'desk': return <Desk {...p} />;
    case 'chair': return <Chair {...p} />;
    case 'stool': return <Stool {...p} />;
    case 'vanity': return <Vanity {...p} />;
    case 'dresser': return <Dresser {...p} />;
    case 'bookcase': case 'bookcase-low': return <Bookcase {...p} />;
    case 'sofa': case 'armchair': return <Sofa {...p} />;
    case 'cabinet': return <Cabinet {...p} />;
    case 'basket': return <Basket {...p} />;
    case 'mirror-standing': return <StandingMirror {...p} />;
    case 'mirror-round': return <RoundMirror {...p} />;
    case 'rug': return <Rug {...p} />;
    case 'rug-cloud': return <Rug {...p} cloud />;
    case 'plant': return <Plant {...p} />;
    case 'plant-small': return <Plant {...p} small />;
    case 'floor-lamp': return <FloorLamp {...p} />;
    case 'table-lamp': return <TableLamp {...p} />;
    case 'monitor': return <Monitor {...p} />;
    case 'laptop': return <Laptop {...p} />;
    case 'books': return <Books {...p} />;
    case 'wall-shelf': return <WallShelf {...p} />;
    case 'poster': return <Poster {...p} />;
    default: return <Box size={[p.w, p.h, p.d]} at={[0, p.h / 2, 0]} r={0.01} color={color} />;
  }
});
