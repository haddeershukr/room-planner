import { DoorOpen, Grid2x2 } from 'lucide-react';
import { Button } from '@/components/common/controls';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { severityFor, useIssues, useProject } from '@/store/selectors';

export function OpeningsPanel({ onPick }: { onPick?: () => void }) {
  const { t, walls } = useT();
  const { openings } = useProject();
  const issues = useIssues();
  const { addOpening, select } = useEditor.getState();
  const selection = useEditor((s) => s.selection);
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Button kind="quiet" icon={DoorOpen} onClick={() => { addOpening('door'); onPick?.(); }}>{t('addDoor')}</Button>
        <Button kind="quiet" icon={Grid2x2} onClick={() => { addOpening('window'); onPick?.(); }}>{t('addWindow')}</Button>
      </div>
      <ul className="grid gap-1">
        {openings.map((o) => {
          const bad = severityFor(issues, o.id);
          return (
            <li key={o.id}>
              <button type="button" aria-pressed={selection?.id === o.id} onClick={() => { select({ type: 'opening', id: o.id }); onPick?.(); }}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-start ${selection?.id === o.id ? 'bg-accent-soft' : 'hover:bg-field'}`}>
                {o.type === 'door' ? <DoorOpen size={20} aria-hidden /> : <Grid2x2 size={20} aria-hidden />}
                <span className="flex-1"><span className="font-medium">{t(o.type)}</span> <span className="text-muted">{walls[o.wall]}</span></span>
                <span className={`num text-[15px] ${bad ? 'text-bad' : 'text-muted'}`}>{o.width} × {o.height}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
