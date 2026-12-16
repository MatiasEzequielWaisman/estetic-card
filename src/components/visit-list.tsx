'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deshacerVisita } from '@/app/actions/admin';
import { formatDayShort, formatDateTime } from '@/lib/format';
import { Alert } from './ui';
import { ConfirmDialog } from './confirm-dialog';
import { UndoIcon } from './icons';

export interface VisitRow {
  id: string;
  kind: 'normal' | 'bonus' | 'premio';
  visited_on: string;
  created_at: string;
  voided_at: string | null;
  same_day_override: boolean;
  by: string | null;
  undoable: boolean;
}

const LABEL = { normal: 'Relleno', bonus: 'Visita extra (recomendación)', premio: 'Relleno gratis canjeado' } as const;

export function VisitList({ profileId, rows }: { profileId: string; rows: VisitRow[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<VisitRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      {error && <Alert>{error}</Alert>}
      <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
        {rows.map((v) => (
          <li key={v.id} className="flex items-center gap-3 px-4 py-3">
            <div className={`min-w-0 flex-1 ${v.voided_at ? 'opacity-50' : ''}`}>
              <p className={`text-sm font-extrabold ${v.voided_at ? 'line-through' : ''}`}>
                {LABEL[v.kind]} {v.same_day_override && <span className="font-semibold text-brown-soft">· 2.ª del día</span>}
              </p>
              <p className="text-xs text-brown-soft">
                {formatDayShort(v.visited_on)} · cargó {v.by ?? '—'} ({formatDateTime(v.created_at)})
                {v.voided_at && ' · Deshecha'}
              </p>
            </div>
            {v.undoable && !v.voided_at && (
              <button onClick={() => { setError(null); setTarget(v); }} className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full px-3 text-sm font-bold text-danger hover:bg-danger/10" aria-label={`Deshacer ${LABEL[v.kind]} del ${formatDayShort(v.visited_on)}`}>
                <UndoIcon width={18} height={18} /> Deshacer
              </button>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={target !== null}
        busy={pending}
        tone="danger"
        title="¿Deshacer esta visita?"
        confirmLabel="Sí, deshacer"
        onCancel={() => setTarget(null)}
        onConfirm={async () => {
          if (!target) return;
          setPending(true);
          try {
            const res = await deshacerVisita(target.id, profileId);
            if (!res.ok) setError(res.error);
            else router.refresh();
          } catch {
            setError('No pudimos conectarnos. Probá de nuevo.');
          } finally {
            setTarget(null);
            setPending(false);
          }
        }}
      >
        Queda registrado quién la deshizo y cuándo. La visita no se borra: se marca como deshecha.
      </ConfirmDialog>
    </div>
  );
}
