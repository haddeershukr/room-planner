import { memo } from 'react';
import { Group, Line, Rect } from 'react-konva';
import type { Opening, Room } from '@/domain/models/project';
import { ScreenLabel } from './konvaText';

const mixWhite = (hex: string, k: number) => `#${[1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16); return Math.round(c + (255 - c) * k).toString(16).padStart(2, '0'); }).join('')}`;

export const RoomShape = memo(function RoomShape({ room, scale, onPan }: { room: Room; openings: readonly Opening[]; scale: number; onPan: (e: PointerEvent) => void }) {
  const { width: W, length: L, wallThickness: w } = room;
  // 50 cm lines always; 10 cm lines once they are far enough apart to help.
  const minor = scale * 10 >= 9;
  const step = minor ? 10 : 50;
  const lines = [];
  for (let x = step; x < W; x += step) lines.push(<Line key={`x${x}`} points={[x, 0, x, L]} stroke="#3b2c1c" opacity={x % 50 === 0 ? 0.16 : 0.06} strokeWidth={1 / scale} />);
  for (let y = step; y < L; y += step) lines.push(<Line key={`y${y}`} points={[0, y, W, y]} stroke="#3b2c1c" opacity={y % 50 === 0 ? 0.16 : 0.06} strokeWidth={1 / scale} />);
  const out = w + 16 / scale;
  const dim = { stroke: '#6a625a', strokeWidth: 1 / scale };
  const tick = 4 / scale;
  return (
    <Group onPointerDown={(e) => { e.cancelBubble = true; onPan(e.evt); }}>
      <Rect x={-w} y={-w} width={W + w * 2} height={L + w * 2} fill="#5d544b" cornerRadius={1} />
      <Rect width={W} height={L} fill={mixWhite(room.floorColor, 0.66)} />
      <Group listening={false}>
        {lines}
        <Line points={[0, -out, W, -out]} {...dim} /><Line points={[0, -out - tick, 0, -out + tick]} {...dim} /><Line points={[W, -out - tick, W, -out + tick]} {...dim} />
        <ScreenLabel x={W / 2} y={-out} text={String(W)} scale={scale} />
        <Line points={[-out, 0, -out, L]} {...dim} /><Line points={[-out - tick, 0, -out + tick, 0]} {...dim} /><Line points={[-out - tick, L, -out + tick, L]} {...dim} />
        <ScreenLabel x={-out} y={L / 2} text={String(L)} scale={scale} />
      </Group>
    </Group>
  );
});
