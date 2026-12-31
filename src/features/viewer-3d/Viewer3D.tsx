import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSize } from '@/hooks/useSize';
import { useIsDesktop } from '@/hooks/useMedia';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { severityFor, useIssues, useItems, useProject } from '@/store/selectors';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { PlacedItem } from './PlacedItem';
import { RoomMesh } from './RoomMesh';
import { SelectionMarks } from './SelectionMarks';

const STAGE = '#d6bfa3';

function hasWebGL(): boolean {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function Viewer3D() {
  const { t } = useT();
  const host = useRef<HTMLDivElement>(null);
  const size = useSize(host);
  const desktop = useIsDesktop();
  const ok = useMemo(hasWebGL, []);
  if (!ok) return <p className="absolute inset-0 grid place-items-center p-6 text-center">{t('no3d')}</p>;
  return (
    <div ref={host} data-testid="scene" className="absolute inset-0 touch-none" dir="ltr">
      <Canvas shadows="percentage" frameloop="demand" dpr={[1, 2]} gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.86 }}
        camera={{ fov: 46, near: 0.05, far: 60, position: [0, 9, 0.6] }} onPointerMissed={() => useEditor.getState().select(null)}>
        <color attach="background" args={[STAGE]} />
        <Contents light={!desktop} cover={size.height ? { top: 58 / size.height, bottom: 80 / size.height } : { top: 0, bottom: 0 }} />
      </Canvas>
    </div>
  );
}

function Contents({ light, cover }: { light: boolean; cover: { top: number; bottom: number } }) {
  const { room, openings } = useProject();
  const items = useItems();
  const issues = useIssues();
  const camera = useEditor((s) => s.camera);
  const selection = useEditor((s) => s.selection);
  const reach = Math.max(room.width, room.length) / 200 + 0.6;
  return (
    <>
      <CameraRig view={camera} room={room} cover={cover} />
      <hemisphereLight args={['#fff3e2', '#a97b52', 0.5]} />
      <directionalLight position={[-1.35, 7.8, -1.2]} intensity={1.75} color="#ffdcb4" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={9} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-reach - 1} shadow-camera-right={reach + 1} shadow-camera-top={reach + 1} shadow-camera-bottom={-reach - 1} shadow-camera-near={1} shadow-camera-far={14} />
      <Environment resolution={128} frames={1} environmentIntensity={0.62}>
        <color attach="background" args={['#d8c8b4']} />
        <Lightformer intensity={2.2} color="#fff1dc" position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[7, 7, 1]} />
        <Lightformer intensity={2.6} color="#fffaf0" position={[0, 1.5, -5]} scale={[4, 3, 1]} />
        <Lightformer intensity={0.7} color="#ffd9ac" position={[5, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 3, 1]} />
      </Environment>
      <RoomMesh room={room} openings={openings} />
      {items.map((i) => <PlacedItem key={i.id} item={i} items={items} room={room} />)}
      <SelectionMarks items={items} room={room} selectedId={selection?.type === 'item' ? selection.id : null} severity={(id) => severityFor(issues, id)} />
      <Effects light={light} />
    </>
  );
}
