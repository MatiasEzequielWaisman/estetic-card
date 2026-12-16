import { NextResponse } from 'next/server';
import { getCurrentProfile } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { toCsv } from '@/lib/csv';
import { formatPhone } from '@/lib/phone';
import { todayISO } from '@/lib/format';
import type { ClientRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const me = await getCurrentProfile();
  if (!me || me.role !== 'admin') return new NextResponse('No autorizada', { status: 403 });
  const supabase = await createClient();

  const rows: ClientRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('v_clientas').select('*').order('full_name').range(from, from + 999);
    if (error) return new NextResponse('No se pudo exportar', { status: 500 });
    rows.push(...((data ?? []) as ClientRow[]));
    if (!data || data.length < 1000) break;
  }

  const header = ['Nombre', 'Email', 'WhatsApp', 'Cumpleaños', 'Acepta promociones', 'Alta', 'Visitas totales', 'Última visita', 'Tarjeta actual', 'Estado de la tarjeta', 'Premios canjeados'];
  const body = rows.map((r) => [
    r.full_name, r.email, formatPhone(r.phone), r.birthday ?? '', r.accepts_promos ? 'Sí' : 'No', r.created_at.slice(0, 10), r.total_visits,
    r.last_visit_on ?? '', r.visits_count !== null ? `${r.visits_count}/${r.visits_required}` : '', r.card_status ?? '', r.rewards_redeemed,
  ]);
  return new NextResponse(toCsv([header, ...body]), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="clientas-${todayISO()}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
