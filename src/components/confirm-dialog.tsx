'use client';
import { useEffect, useId, useRef } from 'react';
import { btn } from './ui';
import { Spinner } from './icons';

export function ConfirmDialog({
  open, title, children, confirmLabel, cancelLabel = 'Cancelar', tone = 'primary', busy, onConfirm, onCancel,
}: {
  open: boolean;
  title: string;
  children?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'primary' | 'prize' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
      onClick={(e) => { if (e.target === ref.current && !busy) onCancel(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-cream p-0 text-brown shadow-card backdrop:bg-brown-deep/50"
      aria-labelledby={titleId}
    >
      <div className="space-y-4 p-6">
        <h2 id={titleId} className="text-xl">{title}</h2>
        {children && <div className="text-sm text-brown-soft">{children}</div>}
        <div className="grid gap-2">
          <button type="button" onClick={onConfirm} disabled={busy} className={btn(tone === 'danger' ? 'primary' : tone, { full: true })} autoFocus>
            {busy ? <Spinner /> : confirmLabel}
          </button>
          <button type="button" onClick={onCancel} disabled={busy} className={btn('ghost', { full: true })}>{cancelLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
