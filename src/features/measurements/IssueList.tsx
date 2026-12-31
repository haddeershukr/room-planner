import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { Issue } from '@/domain/validation/validate';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';
import { useIssues, useItems, useProject } from '@/store/selectors';

export function IssueList({ issues, onPick }: { issues: readonly Issue[]; onPick?: () => void }) {
  const { t, issueText } = useT();
  const items = useItems();
  const { openings } = useProject();
  const select = useEditor((s) => s.select);
  if (issues.length === 0) return null;
  const sorted = [...issues].sort((a, b) => Number(b.severity === 'error') - Number(a.severity === 'error'));
  return (
    <ul className="grid gap-2" aria-label={t('checks')}>
      {sorted.map((issue, i) => {
        const error = issue.severity === 'error';
        const Icon = error ? CircleAlert : TriangleAlert;
        return (
          <li key={`${issue.code}-${i}`}>
            <button type="button" data-code={issue.code}
              onClick={() => {
                const id = issue.itemIds[0];
                select(id ? { type: 'item', id } : issue.openingIds[0] ? { type: 'opening', id: issue.openingIds[0] } : null);
                onPick?.();
              }}
              className={`flex w-full items-start gap-2.5 rounded-xl p-3 text-start text-[15px] leading-relaxed ${error ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn'}`}>
              <Icon size={18} className="mt-1 shrink-0" aria-hidden /><span>{issueText(issue, items, openings)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function ChecksPanel({ onPick }: { onPick?: () => void }) {
  const { t } = useT();
  const issues = useIssues();
  if (issues.length === 0) return <div className="grid gap-1"><p className="font-medium text-ok">{t('allClear')}</p><p className="text-[15px] text-muted">{t('allClearHint')}</p></div>;
  return <IssueList issues={issues} {...(onPick ? { onPick } : {})} />;
}
