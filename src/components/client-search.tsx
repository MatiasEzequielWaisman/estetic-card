'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buscarClientas } from '@/app/actions/admin';
import { formatPhone } from '@/lib/phone';
import { Badge, EmptyState } from './ui';
import { SearchIcon, Spinner } from './icons';
import type { ClientRow } from '@/lib/types';

export function ClientSearch() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<ClientRow[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRows(null);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      setRows(await buscarClientas(q));
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brown-soft" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-12" placeholder="Nombre o teléfono" aria-label="Buscar clienta" inputMode="search" autoComplete="off" />
        {loading && <Spinner className="absolute right-4 top-1/2 -translate-y-1/2" />}
      </div>
      {rows === null ? (
        <p className="text-center text-sm text-brown-soft">Escribí al menos 2 letras o 3 números del teléfono.</p>
      ) : rows.length === 0 ? (
        <EmptyState title="No encontramos a nadie">Revisá el nombre o el teléfono.</EmptyState>
      ) : (
        <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/clientas/${r.id}`} className="flex min-h-[64px] items-center gap-3 px-4 py-3">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-soft font-extrabold text-rose-deep">{r.full_name.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{r.full_name}</span>
                  <span className="block truncate text-sm text-brown-soft">{formatPhone(r.phone)}</span>
                </span>
                {r.card_status === 'completa' ? <Badge tone="prize">Premio</Badge> : <span className="font-extrabold">{r.visits_count}/{r.visits_required}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
