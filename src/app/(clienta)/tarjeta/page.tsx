import { redirect } from 'next/navigation';
import { requireProfile, getSettings, getSiteUrl, bookingLink } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { qrSvg } from '@/lib/qr';
import { firstName, formatDayLong, formatDayShort, formatDayFromTs, nextRefillDate } from '@/lib/format';
import { waLink } from '@/lib/whatsapp/link';
import { LoyaltyCard } from '@/components/loyalty-card';
import { InstallHelp } from '@/components/install-help';
import { Badge, EmptyState, btn } from '@/components/ui';
import { CalendarIcon, ShareIcon, GiftIcon, LashIcon } from '@/components/icons';
import type { Card, Reward, Visit } from '@/lib/types';

export const metadata = { title: 'Mi tarjeta' };

const KIND_LABEL = { normal: 'Relleno', bonus: 'Visita extra por recomendar a una amiga', premio: 'Relleno gratis canjeado' } as const;

export default async function Tarjeta() {
  const profile = await requireProfile();
  if (profile.role === 'admin') redirect('/admin');
  const [s, site, supabase] = await Promise.all([getSettings(), getSiteUrl(), createClient()]);

  const [{ data: cards }, { data: visits }, { data: rewards }] = await Promise.all([
    supabase.from('cards').select('*').eq('profile_id', profile.id).order('opened_at', { ascending: false }),
    supabase.from('visits').select('*').eq('profile_id', profile.id).order('visited_on', { ascending: false }).order('created_at', { ascending: false }).limit(60),
    supabase.from('rewards').select('*').eq('profile_id', profile.id).order('earned_at', { ascending: false }),
  ]);
  const all = (cards ?? []) as Card[];
  const current = all.find((c) => c.status !== 'canjeada');
  const closed = all.filter((c) => c.status === 'canjeada');
  const history = (visits ?? []) as Visit[];
  const prizes = ((rewards ?? []) as Reward[]).filter((r) => r.status !== 'anulado');

  if (!current) {
    return <EmptyState title="Estamos preparando tu tarjeta">Si no aparece en unos minutos, avisanos por WhatsApp.</EmptyState>;
  }

  const lastVisit = history.find((v) => v.kind !== 'bonus')?.visited_on ?? null;
  const next = nextRefillDate(lastVisit, s.reminder_days);
  const remaining = Math.max(current.visits_required - 1 - current.visits_count, 0);
  const qr = await qrSvg(`${site}/admin/c/${profile.qr_token}`);
  const reservar = bookingLink(s);
  const shareUrl = `${site}/r/${profile.referral_code}`;
  const shareMsg = `¡Hola! Te recomiendo ${s.name}. Registrate con mi enlace y llevate tu tarjeta de fidelidad: ${shareUrl}`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl">Hola, {firstName(profile.full_name)}</h1>

      <LoyaltyCard
        cardId={current.id}
        studioName={s.name}
        logoUrl={s.logo_url}
        holder={profile.full_name}
        count={current.visits_count}
        required={current.visits_required}
        status={current.status}
        rewardName={s.reward_name}
        qrSvg={qr}
      />

      {current.status !== 'completa' && (
        <p className="text-center text-sm font-semibold text-brown-soft">
          {remaining === 1 ? 'Te falta 1 relleno' : `Te faltan ${remaining} rellenos`} para tu <strong className="text-prize">{s.reward_name.toLowerCase()}</strong>.
        </p>
      )}

      <div className="grid gap-3">
        {reservar ? (
          <a href={reservar} target="_blank" rel="noopener noreferrer" className={btn('primary', { full: true })}>
            Reservar relleno
          </a>
        ) : (
          <p className="rounded-2xl bg-beige p-3 text-center text-sm text-brown-soft">Pronto vas a poder reservar desde acá.</p>
        )}
        <a href={waLink(null, shareMsg)} target="_blank" rel="noopener noreferrer" className={btn('rose', { full: true })}>
          <ShareIcon width={20} height={20} /> Recomendar a una amiga
        </a>
      </div>

      <section className="panel flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-light/70"><CalendarIcon /></span>
        <div>
          <h2 className="text-base">Tu próximo relleno</h2>
          {next ? (
            <>
              <p className="mt-0.5 text-lg font-extrabold capitalize">{formatDayLong(next.date)}</p>
              <p className="text-sm text-brown-soft">{next.overdue ? 'Ya es momento de reservar tu relleno.' : `Sugerido: ${s.reminder_days} días después de tu última visita.`}</p>
            </>
          ) : (
            <p className="mt-0.5 text-sm text-brown-soft">Cuando hagas tu primera visita te sugerimos la fecha ideal para volver.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="hist">
        <h2 id="hist" className="mb-3 text-lg">Historial</h2>
        {prizes.length > 0 && (
          <ul className="mb-3 space-y-2">
            {prizes.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-prize-soft px-4 py-3 text-prize">
                <GiftIcon />
                <div className="flex-1">
                  <p className="font-extrabold">{r.name}</p>
                  <p className="text-xs font-semibold">{r.status === 'canjeado' && r.redeemed_at ? `Canjeado el ${formatDayFromTs(r.redeemed_at)}` : 'Disponible para canjear'}</p>
                </div>
                <Badge tone="prize">{r.status === 'canjeado' ? 'Canjeado' : 'Disponible'}</Badge>
              </li>
            ))}
          </ul>
        )}
        {history.length === 0 ? (
          <EmptyState title="Todavía no tenés visitas">Tu primer relleno va a aparecer acá.</EmptyState>
        ) : (
          <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
            {history.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-4 py-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-full ${v.kind === 'premio' ? 'bg-prize text-white' : 'bg-brown-deep text-gold-light'}`}>
                  {v.kind === 'premio' ? <GiftIcon width={18} height={18} /> : <LashIcon width={20} height={20} />}
                </span>
                <span className="flex-1 text-sm font-bold">{KIND_LABEL[v.kind]}</span>
                <span className="text-sm text-brown-soft">{formatDayShort(v.visited_on)}</span>
              </li>
            ))}
          </ul>
        )}
        {closed.length > 0 && (
          <p className="mt-3 text-center text-sm text-brown-soft">
            Completaste {closed.length} {closed.length === 1 ? 'tarjeta' : 'tarjetas'}. ¡Gracias por volver!
          </p>
        )}
      </section>

      <InstallHelp />
    </div>
  );
}
