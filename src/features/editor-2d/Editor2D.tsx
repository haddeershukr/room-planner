import { Maximize, Minus, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Layer, Stage } from 'react-konva';
import { IconButton } from '@/components/common/controls';
import { drawOrder } from '@/features/furniture/order';
import { useSize } from '@/hooks/useSize';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { severityFor, useIssues, useItems, useProject } from '@/store/selectors';
import { type Viewport, fitViewport, zoomAt } from '@/utils/viewport';
import { ItemLabel, ItemShape } from './ItemShape';
import { OpeningShape } from './OpeningShape';
import { RoomShape } from './RoomShape';
import { SelectionOverlay } from './SelectionOverlay';
import { type Guides, useCanvasGestures } from './useCanvasGestures';

export function Editor2D({ inset }: { inset: { top: number; bottom: number } }) {
  const host = useRef<HTMLDivElement>(null);
  const size = useSize(host);
  const { t } = useT();
  const project = useProject();
  const items = useItems();
  const issues = useIssues();
  const selection = useEditor((s) => s.selection);
  const { room, openings } = project;
  const [view, setView] = useState<Viewport>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [guides, setGuides] = useState<Guides>({ x: null, y: null });
  const { begin, startPan } = useCanvasGestures(host, view, setView, setGuides);

  const fit = useCallback(() => {
    if (!size.width || !size.height) return;
    const wall = room.wallThickness;
    setView(fitViewport({ width: room.width + wall * 2, length: room.length + wall * 2 }, size, { x: Math.min(72, size.width * 0.1), top: inset.top + 44, bottom: inset.bottom + 16 }));
    setView((v) => ({ ...v, offsetX: v.offsetX + wall * v.scale, offsetY: v.offsetY + wall * v.scale }));
  }, [size, room.width, room.length, room.wallThickness, inset.top, inset.bottom]);
  useEffect(fit, [fit, project.id]);

  // Canvas text is painted once, so repaint when the web font arrives.
  const [, repaint] = useState(0);
  useEffect(() => { void document.fonts?.ready.then(() => repaint((n) => n + 1)); }, []);

  const selected = selection?.type === 'item' ? items.find((i) => i.id === selection.id) : undefined;
  const centre = { x: size.width / 2, y: size.height / 2 };

  return (
    <div ref={host} data-testid="plan" data-scale={view.scale} data-offset-x={view.offsetX} data-offset-y={view.offsetY} className="absolute inset-0 touch-none overflow-hidden bg-[#efe9e2]" dir="ltr">
      {size.width > 0 ? (
        <Stage width={size.width} height={size.height} onPointerDown={(e) => { if (e.target === e.target.getStage()) startPan(e.evt); }}>
          <Layer x={view.offsetX} y={view.offsetY} scaleX={view.scale} scaleY={view.scale}>
            <RoomShape room={room} openings={openings} scale={view.scale} onPan={startPan} />
            {drawOrder(items).map((i) => (
              <ItemShape key={i.id} item={i} scale={view.scale} severity={severityFor(issues, i.id)}
                onDown={(e) => {
                  useEditor.getState().select({ type: 'item', id: i.id });
                  begin(e, (at) => ({ kind: 'move', item: i, grab: { x: at.x - i.x, y: at.y - i.y } }));
                }} />
            ))}
            {items.map((i) => (i.id === selection?.id ? null : <ItemLabel key={i.id} item={i} scale={view.scale} />))}
            {openings.map((o) => (
              <OpeningShape key={o.id} opening={o} room={room} scale={view.scale} selected={o.id === selection?.id} bad={severityFor(issues, o.id) !== null}
                onDown={(e) => {
                  useEditor.getState().select({ type: 'opening', id: o.id });
                  begin(e, (at) => ({ kind: 'opening', opening: o, grab: (o.wall === 'north' || o.wall === 'south' ? at.x : at.y) - o.offset }));
                }} />
            ))}
            {selected ? <SelectionOverlay item={selected} items={items} room={room} scale={view.scale} guides={guides} begin={begin} /> : null}
          </Layer>
        </Stage>
      ) : null}
      <div className="absolute end-3 flex flex-col rounded-2xl bg-white shadow-sm max-[959px]:hidden" style={{ bottom: inset.bottom + 12 }}>
        <IconButton icon={Plus} label={t('zoomIn')} onClick={() => setView(zoomAt(view, centre, 1.25))} />
        <IconButton icon={Minus} label={t('zoomOut')} onClick={() => setView(zoomAt(view, centre, 0.8))} />
        <IconButton icon={Maximize} label={t('fit')} onClick={fit} />
      </div>
    </div>
  );
}
