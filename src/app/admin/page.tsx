import Link from 'next/link';
import { requireAdmin, getSettings } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { auditLabel } from '@/lib/audit';
import { formatDateTime } from '@/lib/format';
import { Alert, EmptyState, PageTitle, Stat, btn } from '@/components/ui';
import { ScanIcon } from '@/components/icons';
import type { AuditEntry } from '@/lib/types';

export const metadata = { title: 'Resumen' };

interface Resumen {
  clientas_activas: number;
  visitas_mes: number;
  premios_por_canjear: number;
  para_recordar: number;
  nuevas_por_recomendacion: number;
  total_clientas: number;
}

export default async function AdminHome() {
  const admin = await requireAdmin();
  const settings = await getSettings();
  const supabase = await createClient();
  const [{ data: resumen, error }, { data: audit }] = await Promise.all([
    supabase.rpc('resumen_admin'),
    supabase.from('audit_log').select('id, actor_name, action, profile_id, details, created_at').order('created_at', { ascending: false }).limit(8),
  ]);
  const r = (resumen ?? null) as Resumen | null;
  const names = new Map<string, string>();
  const ids = [...new Set(((audit ?? []) as AuditEntry[]).map((a) => a.profile_id).filter(Boolean) as string[])];
  if (ids.length) {
    const { data } = await supabase.from('profiles').select('id, full_name').in('id', ids);
    (data ?? []).forEach((p) => names.set(p.id, p.full_name));
  }

  return (
    <div className="space-y-6">
      <PageTitle sub="Así viene el estudio.">Hola, {admin.full_name.split(' ')[0]}</PageTitle>
      {!settings.whatsapp && !settings.booking_url && (
        <Alert kind="info">
          Todavía no cargaste el WhatsApp ni un link de reservas: el botón “Reservar relleno” de las clientas no tiene a dónde ir.{' '}
          <Link href="/admin/configuracion" className="underline">Completar ahora</Link>
        </Alert>
      )}
      <Link href="/admin/sumar" className={`${btn('primary', { full: true })} !min-h-[64px] text-lg`}>
        <ScanIcon /> Sumar un relleno
      </Link>

      {error || !r ? (
        <EmptyState title="No pudimos cargar el resumen">Revisá que la migración de la base esté aplicada.</EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Clientas activas" value={r.clientas_activas} hint={`de ${r.total_clientas} · visitaron en 90 días`} />
          <Stat label="Visitas del mes" value={r.visitas_mes} />
          <Link href="/admin/clientas?f=premio" className="contents"><Stat label="Premios por canjear" value={r.premios_por_canjear} tone={r.premios_por_canjear > 0 ? 'prize' : undefined} /></Link>
          <Link href="/admin/recordatorios" className="contents"><Stat label="Para recordar hoy" value={r.para_recordar} /></Link>
          <Stat label="Nuevas por recomendación" value={r.nuevas_por_recomendacion} hint="este mes" />
        </div>
      )}

      <section aria-labelledby="mov">
        <h2 id="mov" className="mb-3 text-lg">Últimos movimientos</h2>
        {!audit || audit.length === 0 ? (
          <EmptyState title="Todavía no hay movimientos">Cuando sumes la primera visita aparece acá.</EmptyState>
        ) : (
          <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
            {(audit as AuditEntry[]).map((a) => (
              <li key={a.id} className="px-4 py-3 text-sm">
                <p className="font-bold">
                  {auditLabel(a.action)}
                  {a.profile_id && names.get(a.profile_id) ? <> · <Link className="underline" href={`/admin/clientas/${a.profile_id}`}>{names.get(a.profile_id)}</Link></> : null}
                </p>
                <p className="text-xs text-brown-soft">{a.actor_name ?? 'Sistema'} · {formatDateTime(a.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/qr" className={btn('ghost', { full: true })}>QR del estudio (imprimir)</Link>
        <Link href="/admin/clientas/nueva" className={btn('ghost', { full: true })}>Alta manual de clienta</Link>
      </div>
    </div>
  );
}
