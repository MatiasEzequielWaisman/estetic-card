import Link from 'next/link';
import { requireAdmin, getSettings } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { addDays, formatDayShort, todayISO } from '@/lib/format';
import { formatPhone, phoneDigits } from '@/lib/phone';
import { Badge, EmptyState, PageTitle, btn } from '@/components/ui';
import { DownloadIcon, PlusIcon, SearchIcon } from '@/components/icons';
import type { ClientRow } from '@/lib/types';

export const metadata = { title: 'Clientas' };
const PAGE = 30;

const FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'premio', label: 'Premio por canjear' },
  { id: 'ausentes', label: 'Hace tiempo sin venir' },
  { id: 'sin-visitas', label: 'Sin visitas' },
  { id: 'nuevas', label: 'Nuevas (30 días)' },
  { id: 'promos', label: 'Aceptan promos' },
] as const;

export default async function Clientas({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; p?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const s = await getSettings();
  const supabase = await createClient();
  const f = FILTERS.some((x) => x.id === sp.f) ? sp.f! : 'todas';
  const page = Math.max(1, Number(sp.p) || 1);
  const q = (sp.q ?? '').trim().slice(0, 60);

  let query = supabase.from('v_clientas').select('*', { count: 'exact' }).order('full_name').range((page - 1) * PAGE, page * PAGE - 1);
  if (q) {
    const safe = q.replace(/[^\p{L}\p{N}\s@.\-+_]/gu, '');
    const digits = phoneDigits(q);
    const parts = [`full_name.ilike.%${safe}%`, `email.ilike.%${safe}%`];
    if (digits.length >= 3) parts.push(`phone.ilike.%${digits}%`);
    query = query.or(parts.join(','));
  }
  const today = todayISO();
  if (f === 'premio') query = query.eq('card_status', 'completa');
  if (f === 'ausentes') query = query.lte('last_visit_on', addDays(today, -s.reminder_days));
  if (f === 'sin-visitas') query = query.is('last_visit_on', null);
  if (f === 'nuevas') query = query.gte('created_at', addDays(today, -30));
  if (f === 'promos') query = query.eq('accepts_promos', true);

  const { data, count, error } = await query;
  const rows = (data ?? []) as ClientRow[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const m = { q, f, p: page, ...over };
    Object.entries(m).forEach(([k, v]) => v && String(v) !== 'todas' && !(k === 'p' && Number(v) === 1) && p.set(k, String(v)));
    const str = p.toString();
    return `/admin/clientas${str ? `?${str}` : ''}`;
  };

  return (
    <div className="space-y-5">
      <PageTitle sub={`${total} ${total === 1 ? 'clienta' : 'clientas'}`}>Clientas</PageTitle>
      <div className="flex gap-2">
        <Link href="/admin/clientas/nueva" className={btn('primary', { sm: true })}><PlusIcon width={18} height={18} /> Alta manual</Link>
        <a href="/api/admin/clientas.csv" className={btn('ghost', { sm: true })}><DownloadIcon width={18} height={18} /> Exportar CSV</a>
      </div>
      <form action="/admin/clientas" className="relative">
        {f !== 'todas' && <input type="hidden" name="f" value={f} />}
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brown-soft" />
        <input name="q" defaultValue={q} className="input pl-12" placeholder="Buscar por nombre, teléfono o email" aria-label="Buscar clienta" />
      </form>
      <nav aria-label="Filtros" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((x) => (
          <Link key={x.id} href={href({ f: x.id, p: 1 })} aria-current={f === x.id ? 'true' : undefined} className={`flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-sm font-bold ${f === x.id ? 'bg-brown text-cream' : 'bg-beige text-brown'}`}>
            {x.label}
          </Link>
        ))}
      </nav>

      {error ? (
        <EmptyState title="No pudimos cargar las clientas">Probá de nuevo en unos segundos.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState title={q || f !== 'todas' ? 'Sin resultados' : 'Todavía no hay clientas'} action={!q && f === 'todas' ? <Link href="/admin/qr" className={btn('primary', { sm: true })}>Imprimir el QR del estudio</Link> : undefined}>
          {q || f !== 'todas' ? 'Probá con otro nombre o filtro.' : 'Cuando se registren con el QR del estudio aparecen acá.'}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/clientas/${r.id}`} className="flex min-h-[68px] items-center gap-3 px-4 py-3">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-soft font-extrabold text-rose-deep">{r.full_name.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{r.full_name}</span>
                  <span className="block truncate text-sm text-brown-soft">{formatPhone(r.phone)} · {r.last_visit_on ? `última visita ${formatDayShort(r.last_visit_on)}` : 'sin visitas'}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className="font-extrabold">{r.visits_count ?? 0}/{r.visits_required ?? s.visits_per_card}</span>
                  {r.card_status === 'completa' && <Badge tone="prize">Premio</Badge>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between">
          {page > 1 ? <Link href={href({ p: page - 1 })} className={btn('ghost', { sm: true })}>← Anterior</Link> : <span />}
          <span className="text-sm text-brown-soft">Página {page} de {pages}</span>
          {page < pages ? <Link href={href({ p: page + 1 })} className={btn('ghost', { sm: true })}>Siguiente →</Link> : <span />}
        </div>
      )}
    </div>
  );
}
