import type { LucideIcon } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { useT } from '@/i18n/useT';
import { useEditor } from '@/store/editor';

export function IconButton({ icon: Icon, label, onClick, disabled, active, tone = 'plain' }: {
  icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; active?: boolean; tone?: 'plain' | 'bad';
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} aria-pressed={active}
      className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors disabled:opacity-35 ${active ? 'bg-accent-soft text-accent' : tone === 'bad' ? 'text-bad enabled:hover:bg-bad-soft' : 'enabled:hover:bg-field'}`}>
      <Icon size={20} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

export function Button({ children, onClick, kind = 'primary', type = 'button', icon: Icon, disabled }: {
  children: ReactNode; onClick?: () => void; kind?: 'primary' | 'quiet' | 'bad'; type?: 'button' | 'submit'; icon?: LucideIcon; disabled?: boolean;
}) {
  const look = { primary: 'bg-accent text-white hover:bg-[#0a484b]', quiet: 'bg-field text-ink hover:bg-line', bad: 'bg-bad text-white hover:bg-[#8f1e18]' }[kind];
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 font-medium transition-colors disabled:opacity-40 ${look}`}>
      {Icon ? <Icon size={18} strokeWidth={2} aria-hidden className="shrink-0" /> : null}{children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label, compact }: {
  value: T; options: ReadonlyArray<{ value: T; label: string }>; onChange: (v: T) => void; label: string; compact?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-field p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={`min-h-9 flex-1 pointer-coarse:min-h-11 whitespace-nowrap rounded-lg text-[15px] font-medium transition-colors ${compact ? 'px-3' : 'px-4'} ${o.value === value ? 'bg-white text-accent shadow-sm' : 'text-muted hover:text-ink'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫', '.').replace(',', '.');

/** A measurement in cm. Typing previews live; the whole edit is one undo step; bad input is explained, never applied. */
export function NumberField({ label, value, onChange, min, max, unit, step = 1 }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; unit?: string; step?: number;
}) {
  const id = useId();
  const { t } = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? value : Number(toLatin(draft.trim()) || Number.NaN);
  const bad = !Number.isFinite(parsed) || parsed < min || parsed > max;
  const { beginGesture, endGesture } = useEditor.getState();
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={id} className="text-sm text-muted">{label}</label>
      <div className={`flex items-center rounded-xl border bg-white px-3 focus-within:border-accent ${bad ? 'border-bad' : 'border-line'}`}>
        <input id={id} inputMode="decimal" autoComplete="off" dir="ltr" value={draft ?? String(Math.round(value * 10) / 10)} aria-invalid={bad} aria-describedby={bad ? `${id}-e` : undefined}
          className="num h-11 w-full min-w-0 bg-transparent font-medium outline-none"
          onFocus={(e) => { beginGesture(); e.target.select(); }}
          onBlur={() => { setDraft(null); endGesture(); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const next = Math.min(max, Math.max(min, (bad ? value : parsed) + (e.key === 'ArrowUp' ? step : -step) * (e.shiftKey ? 10 : 1)));
              setDraft(String(next)); onChange(next);
            }
          }}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(toLatin(e.target.value.trim()) || Number.NaN);
            if (Number.isFinite(n) && n >= min && n <= max) onChange(n);
          }} />
        <span className="ps-1 text-sm text-muted">{unit ?? t('cm')}</span>
      </div>
      {bad ? <p id={`${id}-e`} role="alert" className="text-sm text-bad">{t('limits', { min, max })}</p> : null}
    </div>
  );
}

export function TextField({ label, value, onChange, placeholder, onCommit }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; onCommit?: () => void }) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm text-muted">{label}</label>
      <input id={id} value={value} placeholder={placeholder} maxLength={60} autoComplete="off" onChange={(e) => onChange(e.target.value)} onBlur={onCommit}
        onKeyDown={(e) => { if (e.key === 'Enter' && onCommit) e.currentTarget.blur(); }}
        className="h-11 rounded-xl border border-line bg-white px-3 outline-none placeholder:text-muted focus:border-accent" />
    </div>
  );
}

export function ColorField({ label, value, onChange, swatches }: { label: string; value: string; onChange: (v: string) => void; swatches: readonly string[] }) {
  const { beginGesture, endGesture } = useEditor.getState();
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <span id={id} className="text-sm text-muted">{label}</span>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1">
        {swatches.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={c.toLowerCase() === value.toLowerCase()} onClick={() => onChange(c)} className="grid size-11 place-items-center rounded-full">
            <span className={`size-8 rounded-full border border-black/15 ${c.toLowerCase() === value.toLowerCase() ? 'ring-2 ring-accent ring-offset-2' : ''}`} style={{ background: c }} />
          </button>
        ))}
        <label className="grid size-11 cursor-pointer place-items-center rounded-full focus-within:outline-2 focus-within:outline-accent" title={label}>
          <span className="size-8 rounded-full border border-black/15" style={{ background: 'conic-gradient(#d9705c,#d9b35c,#8fae6a,#5c9ab0,#8b6db0,#d9705c)' }} />
          <input type="color" className="sr-only" aria-label={label} value={value} onFocus={beginGesture} onBlur={endGesture} onChange={(e) => onChange(e.target.value)} />
        </label>
      </div>
    </div>
  );
}
