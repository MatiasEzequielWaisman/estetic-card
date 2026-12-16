'use client';
import { useState, useTransition } from 'react';
import { agregarNota, borrarNota } from '@/app/actions/admin';
import { formatDateTime } from '@/lib/format';
import { Alert, btn } from './ui';
import { Spinner } from './icons';

export function Notes({ profileId, notes }: { profileId: string; notes: { id: string; body: string; created_at: string }[] }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const r = await agregarNota(profileId, text);
            if (r.ok) setText('');
            else setError(r.error);
          });
        }}
      >
        <label htmlFor="nota" className="sr-only">Nueva nota</label>
        <textarea id="nota" value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} className="input !min-h-[88px] py-3" placeholder="Ej: alergia al pegamento, prefiere turnos de tarde…" />
        <button className={btn('ghost', { sm: true })} disabled={pending || !text.trim()}>
          {pending ? <Spinner /> : 'Guardar nota'}
        </button>
      </form>
      {notes.length === 0 ? (
        <p className="text-sm text-brown-soft">Sin notas todavía.</p>
      ) : (
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-2 rounded-2xl bg-beige/70 p-3">
              <div className="flex-1">
                <p className="whitespace-pre-wrap text-sm">{n.body}</p>
                <p className="mt-1 text-xs text-brown-soft">{formatDateTime(n.created_at)}</p>
              </div>
              <button onClick={() => start(async () => { const r = await borrarNota(n.id, profileId); if (!r.ok) setError(r.error); })} className="min-h-[44px] min-w-[44px] text-sm font-bold text-danger" aria-label="Borrar nota">
                Borrar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
