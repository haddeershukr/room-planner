import type { FurnitureItem } from '@/domain/models/project';
import { cloudOutline } from '@/utils/cloud';

/**
 * Plan symbols as plain shapes in cm, centred on the item, front towards +y.
 * The 2D canvas and the SVG thumbnails both draw from here.
 */
export type Tone = 'base' | 'light' | 'dark' | 'line' | 'glow' | 'green' | 'cloth';
export type Shape =
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number; fill: Tone }
  | { t: 'circle'; x: number; y: number; r: number; fill: Tone }
  | { t: 'line'; pts: number[] }
  | { t: 'path'; d: string; fill: Tone };

type Input = Pick<FurnitureItem, 'kind' | 'category' | 'width' | 'depth'>;

function ring(points: Array<[number, number]>): string {
  return `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
}
const cloudPath = (w: number, d: number, inset = 0) => ring(cloudOutline(w, d, inset));
const roundPath = (w: number, d: number, inset = 0) => ring(cloudOutline(w - inset * 2, d - inset * 2, 0, 1, 0, 48));
const leafPath = (w: number, d: number) => ring(cloudOutline(w, d, 0, 8, 0.14, 96));

export function symbolFor({ kind, category, width: w, depth: d }: Input): Shape[] {
  const L = -w / 2, T = -d / 2;
  const body = (r = 2, fill: Tone = 'base'): Shape => ({ t: 'rect', x: L, y: T, w, h: d, r, fill });
  const doors = (n: number): Shape[] => Array.from({ length: n - 1 }, (_, i) => ({ t: 'line', pts: [L + (w * (i + 1)) / n, d / 2 - 5, L + (w * (i + 1)) / n, d / 2] }));
  switch (category) {
    case 'bed': {
      const head = Math.min(8, d * 0.05), m = 4;
      const pillows = w >= 140 ? 2 : 1;
      const pw = (w - m * 2 - 8) / pillows - 4;
      return [
        body(4), { t: 'rect', x: L + m, y: T + head, w: w - m * 2, h: d - head - m, r: 6, fill: 'light' },
        ...Array.from({ length: pillows }, (_, i): Shape => ({ t: 'rect', x: L + m + 6 + i * (pw + 4), y: T + head + 6, w: pw, h: 34, r: 9, fill: 'light' })),
        { t: 'line', pts: [L + m, T + head + 58, w / 2 - m, T + head + 58] },
        { t: 'rect', x: L + m, y: d / 2 - m - 62, w: w - m * 2, h: 38, r: 2, fill: 'cloth' },
      ];
    }
    case 'wardrobe':
      return [body(), { t: 'line', pts: [L, d / 2 - 5, w / 2, d / 2 - 5] }, ...doors(Math.max(2, Math.round(w / (kind === 'wardrobe-sliding' ? 80 : 45)))), { t: 'line', pts: [L + 6, 0, w / 2 - 6, 0] }];
    case 'nightstand': case 'storage':
      if (kind === 'basket') return [{ t: 'path', d: roundPath(w, d), fill: 'base' }, { t: 'path', d: roundPath(w, d, 5), fill: 'dark' }];
      return [body(3), { t: 'line', pts: [L, d / 2 - 4, w / 2, d / 2 - 4] }, ...(w > 60 ? doors(2) : [])];
    case 'desk':
      return [body(3), ...(w >= 120 ? [{ t: 'line', pts: [L + 42, T, L + 42, d / 2] } as Shape] : [])];
    case 'dresser':
      if (kind === 'vanity') return [body(3), { t: 'rect', x: -Math.min(22, w / 3), y: T + 2, w: Math.min(44, w / 1.5), h: 5, r: 2, fill: 'light' }];
      return [body(3), { t: 'line', pts: [L, d / 2 - 4, w / 2, d / 2 - 4] }, ...doors(2)];
    case 'chair':
      if (kind === 'stool') return [{ t: 'path', d: roundPath(w, d), fill: 'base' }];
      return [{ t: 'rect', x: L + 4, y: T + 8, w: w - 8, h: d - 10, r: 12, fill: 'base' }, { t: 'rect', x: L + 7, y: T, w: w - 14, h: 11, r: 5, fill: 'dark' }];
    case 'bookcase': {
      const n = Math.max(2, Math.round(w / 40));
      return [body(1), ...Array.from({ length: n - 1 }, (_, i): Shape => ({ t: 'line', pts: [L + (w * (i + 1)) / n, T, L + (w * (i + 1)) / n, d / 2] }))];
    }
    case 'sofa': {
      const arm = Math.min(18, w * 0.16), seats = Math.max(1, Math.round((w - arm * 2) / 70));
      return [body(12), { t: 'rect', x: L + arm, y: T + d * 0.28, w: w - arm * 2, h: d * 0.7, r: 7, fill: 'light' },
        ...Array.from({ length: seats - 1 }, (_, i): Shape => { const x = L + arm + ((w - arm * 2) * (i + 1)) / seats; return { t: 'line', pts: [x, T + d * 0.28, x, d / 2 - 3] }; })];
    }
    case 'mirror':
      return [body(1), { t: 'line', pts: [L + 3, d / 2 - 1.5, w / 2 - 3, d / 2 - 1.5] }];
    case 'rug':
      return kind === 'rug-cloud'
        ? [{ t: 'path', d: cloudPath(w, d), fill: 'base' }, { t: 'path', d: cloudPath(w, d, Math.min(w, d) * 0.09), fill: 'light' }]
        : [body(6), { t: 'rect', x: L + 7, y: T + 7, w: w - 14, h: d - 14, r: 3, fill: 'light' }];
    case 'decor':
      if (kind.startsWith('plant')) return [{ t: 'path', d: leafPath(w, d), fill: 'green' }, { t: 'circle', x: 0, y: 0, r: Math.min(w, d) * 0.16, fill: 'dark' }];
      if (kind.endsWith('lamp')) return [{ t: 'circle', x: 0, y: 0, r: Math.min(w, d) / 2, fill: 'glow' }, { t: 'circle', x: 0, y: 0, r: Math.min(w, d) * 0.18, fill: 'light' }];
      if (kind === 'monitor') return [{ t: 'rect', x: L, y: -3, w, h: 6, r: 2, fill: 'dark' }, { t: 'rect', x: -w * 0.18, y: T, w: w * 0.36, h: d, r: 2, fill: 'base' }];
      if (kind === 'laptop') return [body(2), { t: 'rect', x: L + 3, y: T + d * 0.35, w: w - 6, h: d * 0.35, r: 1, fill: 'dark' }];
      return [body(2)];
  }
}

const mix = (hex: string, with_: number, amount: number): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c.map((v) => Math.round(v + (with_ - v) * amount).toString(16).padStart(2, '0')).join('')}`;
};
export function toneColor(tone: Tone, color: string): string {
  switch (tone) {
    case 'base': return mix(color, 255, 0.12);
    case 'light': return mix(color, 255, 0.62);
    case 'dark': return mix(color, 40, 0.22);
    case 'line': return mix(color, 20, 0.55);
    case 'glow': return '#F9D98C';
    case 'cloth': return '#B7BBA3';
    case 'green': return mix(color, 255, 0.1);
  }
}
