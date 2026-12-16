import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin, getSettings } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { auditLabel } from '@/lib/audit';
import { firstName, formatDateTime, formatDayFromTs, formatDayShort, nextRefillDate, formatDayLong } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { waLink } from '@/lib/whatsapp/link';
import { Badge, EmptyState } from '@/components/ui';
import { FichaActions } from '@/components/ficha-actions';
import { VisitList, type VisitRow } from '@/components/visit-list';
import { Notes } from '@/components/notes';
import { EditClientForm } from '@/components/client-form';
import { CheckIcon, GiftIcon, LashIcon, WhatsAppIcon } from '@/components/icons';
import type { AuditEntry, Card, Profile, Visit } from '@/lib/types';

export const metadata = { title: 'Ficha' };

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const s = await getSettings();

  const { data: p } = await supabase.from('profiles').select('*').eq('id', id).eq('role', 'clienta').maybeSingle();
  if (!p) notFound();
  const profile = p as Profile;

  const [cards, visitsRes, notes, reminders, audit, asReferred, asReferrer] = await Promise.all([
    supabase.from('cards').select('*').eq('profile_id', id).order('opened_at', { ascending: false }),
    supabase.from('visits').select('*').eq('profile_id', id).order('visited_on', { ascending: false }).order('created_at', { ascending: false }).limit(120),
    supabase.from('client_notes').select('id, body, created_at').eq('profile_id', id).order('created_at', { ascending: false }),
    supabase.from('reminders').select('sent_at, message').eq('profile_id', id).order('sent_at', { ascending: false }).limit(5),
    supabase.from('audit_log').select('id, actor_name, action, details, created_at, profile_id').eq('profile_id', id).order('created_at', { ascending: false }).limit(25),
    supabase.from('referrals').select('referrer_id, status').eq('referred_id', id).maybeSingle(),
    supabase.from('referrals').select('referred_id, status').eq('referrer_id', id),
  ]);

  const allCards = (cards.data ?? []) as Card[];
  const current = allCards.find((c) => c.status !== 'canjeada');
  const visits = (visitsRes.data ?? []) as Visit[];

  const ids = new Set<string>();
  visits.forEach((v) => v.created_by && ids.add(v.created_by));
  if (asReferred.data) ids.add(asReferred.data.referrer_id);
  (asReferrer.data ?? []).forEach((r) => ids.add(r.referred_id));
  const names = new Map<string, string>();
  if (ids.size) {
    const { data } = await supabase.from('profiles').select('id, full_name').in('id', [...ids]);
    (data ?? []).forEach((x) => names.set(x.id, x.full_name));
  }

  const lastPremio = visits.find((v) => v.kind === 'premio' && !v.voided_at)?.id;
  const rows: VisitRow[] = visits.map((v) => ({
    id: v.id, kind: v.kind, visited_on: v.visited_on, created_at: v.created_at, voided_at: v.voided_at, same_day_override: v.same_day_override,
    by: v.created_by ? (names.get(v.created_by) ?? null) : null,
    undoable: v.kind === 'normal' ? v.card_id === current?.id : v.kind === 'premio' ? v.id === lastPremio : false,
  }));

  const lastVisit = visits.find((v) => !v.voided_at && v.kind !== 'bonus')?.visited_on ?? null;
  const next = nextRefillDate(lastVisit, s.reminder_days);
  const required = current?.visits_required ?? s.visits_per_card;
  const count = current?.visits_count ?? 0;
  const first = firstName(profile.full_name);

  return (
    <div className="space-y-6">
      <Link href="/admin/clientas" className="inline-flex min-h-[44px] items-center text-sm font-bold underline">← Clientas</Link>

      <header className="flex items-start gap-4">
        <span aria-hidden className="gold-card flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-2xl font-extrabold text-brown-deep">{profile.full_name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl">{profile.full_name}</h1>
          <p className="text-sm text-brown-soft">{formatPhone(profile.phone)} · {profile.email}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={profile.accepts_promos ? 'prize' : 'beige'}>{profile.accepts_promos ? 'Acepta promos' : 'Sin promos'}</Badge>
            <Badge>Alta {formatDayFromTs(profile.created_at)}</Badge>
            {asReferred.data && <Badge tone="rose">La recomendó {names.get(asReferred.data.referrer_id) ?? '—'}</Badge>}
          </div>
        </div>
        {profile.phone && (
          <a href={waLink(profile.phone, '')} target="_blank" rel="noopener noreferrer" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-prize text-white" aria-label={`Abrir WhatsApp con ${first}`}>
            <WhatsAppIcon />
          </a>
        )}
      </header>

      {current ? (
        <section className="gold-card gold-sheen relative space-y-4 rounded-[28px] p-5 text-brown-deep shadow-card" aria-label="Tarjeta actual">
          <div className="relative z-10 space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] opacity-80">Rellenos</p>
                <p className="text-5xl font-extrabold leading-none">{count}/{required}</p>
              </div>
              {current.status === 'completa' && <Badge tone="prize">¡Premio por canjear!</Badge>}
            </div>
            <ol className="flex flex-wrap gap-2" aria-hidden>
              {Array.from({ length: required }, (_, i) => {
                const prize = i === required - 1;
                const filled = !prize && i < count;
                return (
                  <li key={i} className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-extrabold ${prize ? (current.status === 'completa' ? 'border-prize bg-prize text-white' : 'border-prize/70 bg-prize-soft/80 text-prize') : filled ? 'border-brown-deep bg-brown-deep text-gold-light' : 'border-dashed border-brown-deep/40 bg-white/30'}`}>
                    {prize ? <GiftIcon width={20} height={20} /> : filled ? <LashIcon width={22} height={22} /> : i + 1}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ) : (
        <EmptyState title="Sin tarjeta abierta">Se abrirá al sumar la primera visita.</EmptyState>
      )}

      <FichaActions profileId={id} firstName={first} status={current?.status === 'completa' ? 'completa' : 'activa'} rewardName={s.reward_name} />

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="panel !p-4">
          <p className="text-xs font-bold uppercase text-brown-soft">Última visita</p>
          <p className="font-extrabold">{lastVisit ? formatDayShort(lastVisit) : '—'}</p>
        </div>
        <div className="panel !p-4">
          <p className="text-xs font-bold uppercase text-brown-soft">Próximo relleno</p>
          <p className="font-extrabold capitalize">{next ? formatDayLong(next.date) : '—'}</p>
        </div>
      </div>

      <section aria-labelledby="h-vis">
        <h2 id="h-vis" className="mb-3 text-lg">Historial de visitas</h2>
        {rows.length === 0 ? <EmptyState title="Sin visitas todavía" /> : <VisitList profileId={id} rows={rows} />}
        {allCards.filter((c) => c.status === 'canjeada').length > 0 && (
          <p className="mt-2 flex items-center gap-1 text-sm text-brown-soft"><CheckIcon width={16} height={16} /> {allCards.filter((c) => c.status === 'canjeada').length} tarjeta(s) completada(s) y canjeada(s)</p>
        )}
      </section>

      {(asReferrer.data ?? []).length > 0 && (
        <section aria-labelledby="h-ref">
          <h2 id="h-ref" className="mb-3 text-lg">Amigas que recomendó</h2>
          <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
            {(asReferrer.data ?? []).map((r) => (
              <li key={r.referred_id} className="flex items-center justify-between px-4 py-3">
                <Link href={`/admin/clientas/${r.referred_id}`} className="font-bold underline">{names.get(r.referred_id) ?? 'Amiga'}</Link>
                {r.status === 'pendiente' ? <Badge>Pendiente</Badge> : <Badge tone="prize">Visita sumada</Badge>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="h-notes">
        <h2 id="h-notes" className="mb-3 text-lg">Notas privadas</h2>
        <Notes profileId={id} notes={notes.data ?? []} />
      </section>

      <details className="panel group">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-extrabold">
          Editar datos
          <span aria-hidden className="text-xl transition group-open:rotate-45">+</span>
        </summary>
        <div className="mt-4">
          <EditClientForm profileId={id} defaults={{ full_name: profile.full_name, phone: formatPhone(profile.phone), birthday: profile.birthday ?? '', accepts_promos: profile.accepts_promos }} />
        </div>
      </details>

      <section aria-labelledby="h-aud">
        <h2 id="h-aud" className="mb-3 text-lg">Registro de cambios</h2>
        {(audit.data ?? []).length === 0 ? (
          <p className="text-sm text-brown-soft">Sin movimientos.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {((audit.data ?? []) as AuditEntry[]).map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-x-3 rounded-xl px-2 py-1.5 odd:bg-beige/50">
                <span className="font-semibold">{auditLabel(a.action)}</span>
                <span className="text-brown-soft">{a.actor_name ?? 'Sistema'} · {formatDateTime(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
        {(reminders.data ?? []).length > 0 && (
          <p className="mt-3 text-sm text-brown-soft">Último recordatorio enviado: {formatDateTime(reminders.data![0].sent_at)}</p>
        )}
      </section>
    </div>
  );
}
