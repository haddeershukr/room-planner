import { Group, Label, Tag, Text } from 'react-konva';

export const FONT = 'Readex Pro, Tahoma, sans-serif';

/** Text whose size stays the same on screen at every zoom. */
export function ScreenLabel({ x, y, text, scale, tone = 'plain', size = 14 }: { x: number; y: number; text: string; scale: number; tone?: 'plain' | 'accent' | 'bare'; size?: number }) {
  const s = 1 / scale;
  if (tone === 'bare') {
    const w = 240;
    return <Text x={x} y={y} scaleX={s} scaleY={s} offsetX={w / 2} offsetY={size * 0.7 * text.split('\n').length} width={w} align="center" text={text} fontSize={size} lineHeight={1.4} fontFamily={FONT} fill="#23201d" listening={false} />;
  }
  return (
    <Group x={x} y={y} scaleX={s} scaleY={s} listening={false}>
      <Label x={0} y={12}>
        <Tag fill={tone === 'accent' ? '#0e5a5e' : '#ffffff'} cornerRadius={7} pointerDirection="down" pointerWidth={0} pointerHeight={0} />
        <Text text={text} fontSize={size} fontFamily={FONT} fontStyle="500" fill={tone === 'accent' ? '#ffffff' : '#23201d'} padding={5} />
      </Label>
    </Group>
  );
}
