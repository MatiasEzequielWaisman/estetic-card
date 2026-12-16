import { notFound, redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';

/** Destino del QR personal: lo abre la cámara del celular de la administradora o el escáner de la app. */
export default async function PorToken({ params }: { params: Promise<{ token: string }> }) {
  await requireAdmin();
  const { token } = await params;
  if (!/^[0-9a-f]{32}$/i.test(token)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from('profiles').select('id').eq('qr_token', token.toLowerCase()).eq('role', 'clienta').maybeSingle();
  if (!data) notFound();
  redirect(`/admin/clientas/${data.id}`);
}
