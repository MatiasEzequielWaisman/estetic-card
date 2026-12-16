import Link from 'next/link';
import { requireAdmin, getSettings, getSiteUrl, bookingLink } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { getReminderChannel } from '@/lib/whatsapp';
import { Alert, EmptyState, PageTitle } from '@/components/ui';
import { ReminderList, TemplateEditor, type ReminderItem } from '@/components/reminder-list';

export const metadata = { title: 'Recordatorios' };

interface Row {
  profile_id: string;
  full_name: string;
  phone: string;
  last_visit_on: string;
  days_since: number;
  last_reminder_at: string | null;
  sent_today: boolean;
}

export default async function Recordatorios() {
  await requireAdmin();
  const [s, site, supabase] = await Promise.all([getSettings(), getSiteUrl(), createClient()]);
  const { data, error } = await supabase.rpc('clientas_para_recordar');
  const rows = (data ?? []) as Row[];
  const toItem = (r: Row): ReminderItem => ({ id: r.profile_id, full_name: r.full_name, phone: r.phone, days_since: r.days_since, last_visit: r.last_visit_on, sent_at: r.sent_today ? r.last_reminder_at : null });
  const pending = rows.filter((r) => !r.sent_today).map(toItem);
  const sent = rows.filter((r) => r.sent_today).map(toItem);
  const link = bookingLink(s, 'Hola! Quiero reservar mi relleno') ?? site;
  const channel = getReminderChannel();
  const common = { template: s.reminder_template, link, studio: s.name, benefit: s.reminder_benefit, channel: channel.mode };

  return (
    <div className="space-y-6">
      <PageTitle sub={`Clientas con ${s.reminder_days} días o más desde su última visita que aceptaron promociones. No se repiten hasta pasados otros ${s.reminder_days} días o una visita nueva.`}>Recordatorios de hoy</PageTitle>
      {!s.booking_url && !s.whatsapp && (
        <Alert kind="info">
          El mensaje va a llevar el enlace de la app porque no cargaste un link de reservas ni un WhatsApp. Podés hacerlo en <Link href="/admin/configuracion" className="underline">Ajustes</Link>.
        </Alert>
      )}
      {error ? (
        <EmptyState title="No pudimos cargar la lista">Revisá que la migración de la base esté aplicada.</EmptyState>
      ) : (
        <>
          <section aria-labelledby="pend">
            <h2 id="pend" className="mb-3 text-lg">Para escribir ({pending.length})</h2>
            {pending.length === 0 ? <EmptyState title="Hoy no hay a quién recordar">Cuando alguien cumpla {s.reminder_days} días sin venir va a aparecer acá.</EmptyState> : <ReminderList items={pending} {...common} />}
          </section>
          {sent.length > 0 && (
            <section aria-labelledby="sent">
              <h2 id="sent" className="mb-3 text-lg">Enviados hoy ({sent.length})</h2>
              <ReminderList items={sent} {...common} />
            </section>
          )}
        </>
      )}
      <TemplateEditor template={s.reminder_template} link={link} studio={s.name} benefit={s.reminder_benefit} />
    </div>
  );
}
