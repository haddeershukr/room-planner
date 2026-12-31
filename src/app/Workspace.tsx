import { X } from 'lucide-react';
import { Suspense, lazy, useState } from 'react';
import { Button, IconButton, Segmented } from '@/components/common/controls';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PANELS, PanelBody, useChecksBadge } from '@/components/sidebar/panels';
import { LayoutSwitcher } from '@/components/toolbar/LayoutSwitcher';
import { SelectionBar } from '@/components/toolbar/SelectionBar';
import { TopBar } from '@/components/toolbar/TopBar';
import { Editor2D } from '@/features/editor-2d/Editor2D';
import { ChecksPanel } from '@/features/measurements/IssueList';
import { PlanThumb } from '@/features/projects/PlanThumb';
import { useIsDesktop } from '@/hooks/useMedia';
import { useT } from '@/i18n/useT';
import { type PanelId, useEditor } from '@/store/editor';
import { useItems, useProject } from '@/store/selectors';

const Viewer3D = lazy(() => import('@/features/viewer-3d/Viewer3D').then((m) => ({ default: m.Viewer3D })));

export function Workspace() {
  const desktop = useIsDesktop();
  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        {desktop ? <LeftSidebar /> : null}
        <main className="relative min-w-0 flex-1 overflow-hidden bg-stage"><Canvas desktop={desktop} /></main>
        {desktop ? <RightSidebar /> : null}
      </div>
      {desktop ? <StatusBar /> : <MobileNav />}
      {desktop ? null : <Sheet />}
    </div>
  );
}

function Canvas({ desktop }: { desktop: boolean }) {
  const { t } = useT();
  const view = useEditor((s) => s.view);
  const camera = useEditor((s) => s.camera);
  const empty = useItems().length === 0;
  const project = useProject();
  const { setCamera, setPanel } = useEditor.getState();
  return (
    <>
      <ErrorBoundary key={`${view}-${project.id}`} fallback={(retry) => <Notice text={t('crashed')} action={t('retry')} onAction={retry} />}>
        {view === '2d' ? <Editor2D inset={{ top: 0, bottom: 76 }} /> : (
          <Suspense fallback={<PlanWhileLoading />}><Viewer3D /></Suspense>
        )}
      </ErrorBoundary>
      {view === '3d' ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center"><div className="pointer-events-auto rounded-2xl bg-white p-0.5 shadow-md">
          <Segmented compact label={t('view3d')} value={camera} onChange={setCamera} options={[{ value: 'top', label: t('camTop') }, { value: 'corner', label: t('camCorner') }, { value: 'inside', label: t('camInside') }]} />
        </div></div>
      ) : null}
      {empty ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center p-6"><div className="pointer-events-auto grid justify-items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-md">
          <p>{t('emptyRoom')}</p>
          {desktop ? null : <Button onClick={() => setPanel('furniture')}>{t('addFurniture')}</Button>}
        </div></div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 grid justify-items-center gap-2 *:pointer-events-auto">
        <SelectionBar />
        <LayoutSwitcher />
      </div>
    </>
  );
}

/** The 3D code is a separate download. On a slow connection people see their real room at once instead of a blank stage. */
function PlanWhileLoading() {
  const { t } = useT();
  const project = useProject();
  return (
    <div className="absolute inset-x-0 bottom-20 top-17 grid grid-rows-[minmax(0,1fr)_auto] justify-items-center gap-2 px-4">
      <div className="size-full opacity-80"><PlanThumb project={project} /></div>
      <p role="status" className="flex items-center gap-2 rounded-full bg-white px-4 py-1.5 font-medium shadow-sm">
        <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-accent" />{t('loading3d')}
      </p>
    </div>
  );
}

export function Notice({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center"><p className="font-medium">{text}</p>{action && onAction ? <Button onClick={onAction}>{action}</Button> : null}</div>;
}

function LeftSidebar() {
  const { t } = useT();
  const [tab, setTab] = useState<PanelId>('furniture');
  return (
    <aside className="flex w-80 shrink-0 flex-col border-e border-line bg-white">
      <div className="p-3 pb-0"><Segmented compact label={t('furniture')} value={tab} onChange={setTab} options={(['furniture', 'room', 'openings'] as const).map((id) => ({ value: id, label: t(PANELS[id].label) }))} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4"><PanelBody id={tab} /></div>
    </aside>
  );
}

function RightSidebar() {
  const { t } = useT();
  const selected = useEditor((s) => s.selection !== null);
  return (
    <aside className="w-80 shrink-0 overflow-y-auto border-s border-line bg-white p-4" aria-label={t(selected ? 'properties' : 'checks')}>
      <h2 className="mb-4 text-lg">{t(selected ? 'properties' : 'checks')}</h2>
      {selected ? <PanelBody id="properties" /> : <div className="grid gap-4"><ChecksPanel /><p className="text-[15px] text-muted">{t('selectHint')}</p></div>}
    </aside>
  );
}

function StatusBar() {
  const { t } = useT();
  const { room } = useProject();
  const items = useItems();
  const snap = useEditor((s) => s.snap);
  const setSnap = useEditor((s) => s.setSnap);
  const badge = useChecksBadge();
  const Icon = badge.icon;
  return (
    <footer className="flex h-11 shrink-0 items-center gap-5 border-t border-line bg-white px-4 text-[15px]" data-testid="status">
      <p className={`flex items-center gap-2 font-medium ${badge.tone}`}><Icon size={18} aria-hidden />
        {badge.errors + badge.warnings === 0 ? t('allClear') : [badge.errors ? t('errors', { n: badge.errors }) : '', badge.warnings ? t('warnings', { n: badge.warnings }) : ''].filter(Boolean).join('، ')}</p>
      <p className="text-muted"><span className="num">{room.width} × {room.length}</span> {t('cm')}</p>
      <p className="flex-1 text-muted">{t('piecesCount', { n: items.length })}</p>
      <label className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} className="size-4 accent-accent" />{t('snap')}</label>
    </footer>
  );
}

const NAV = ['furniture', 'room', 'openings', 'checks'] as const;
function MobileNav() {
  const { t } = useT();
  const panel = useEditor((s) => s.panel);
  const setPanel = useEditor((s) => s.setPanel);
  const badge = useChecksBadge();
  const count = badge.errors + badge.warnings;
  return (
    <nav className="z-20 grid shrink-0 grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      {NAV.map((id) => {
        const Icon = id === 'checks' ? badge.icon : PANELS[id].icon;
        return (
          <button key={id} type="button" aria-expanded={panel === id} onClick={() => setPanel(panel === id ? null : id)}
            className={`relative grid min-h-15 justify-items-center gap-0.5 pt-2 text-[13px] font-medium ${id === 'checks' && count ? badge.tone : panel === id ? 'text-accent' : 'text-ink'}`}>
            <Icon size={22} strokeWidth={1.75} aria-hidden />
            <span className="whitespace-nowrap">{id === 'checks' && count ? <><span className="num">{count}</span> </> : null}{t(PANELS[id].label)}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Sheet() {
  const { t } = useT();
  const panel = useEditor((s) => s.panel);
  const setPanel = useEditor((s) => s.setPanel);
  const selected = useEditor((s) => s.selection !== null);
  if (!panel || (panel === 'properties' && !selected)) return null;
  const close = () => setPanel(null);
  // Measurements are read while looking at the room, so those sheets stay lower.
  const tall = panel === 'furniture';
  return (
    <section role="dialog" aria-label={t(PANELS[panel].label)} className={`sheet-in fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl bg-white shadow-[0_-8px_30px_rgb(40_25_10/.22)] ${tall ? 'h-[72svh]' : 'max-h-[58svh]'}`}>
      <div className="flex items-center gap-2 p-3 pb-1 ps-5"><h2 className="flex-1 text-lg">{t(PANELS[panel].label)}</h2><IconButton icon={X} label={t('close')} onClick={close} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-1"><PanelBody id={panel} close={close} /></div>
    </section>
  );
}
