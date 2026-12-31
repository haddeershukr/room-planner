import { type ReactNode, useEffect, useRef } from 'react';

/** Native modal dialog: focus is trapped and Escape closes it without extra code. */
export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onCancel={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-3xl bg-white p-0 text-ink backdrop:bg-black/40">
      <div className="grid gap-5 p-6"><h2 className="text-xl">{title}</h2>{children}</div>
    </dialog>
  );
}
