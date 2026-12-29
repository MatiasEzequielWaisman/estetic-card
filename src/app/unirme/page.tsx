import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCurrentProfile, getSettings } from '@/lib/data';
import { hasServiceRole } from '@/lib/env';
import { createAdminClient } from '@/lib/supabase/admin';
import { Brand, TestModeNote } from '@/components/ui';
import { RegistroForm } from '@/components/auth-forms';
import { GoogleButton } from '@/components/google-button';
import { googleLoginEnabled } from '@/lib/google';
import { firstName } from '@/lib/format';

export const metadata = { title: 'Unirme' };

export default async function Unirme({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [profile, s, sp, jar] = await Promise.all([getCurrentProfile(), getSettings(), searchParams, cookies()]);
  if (profile) redirect(profile.role === 'admin' ? '/admin' : '/tarjeta');

  const refCode = (sp.ref ?? jar.get('ref')?.value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || undefined;
  let referrer: string | null = null;
  if (refCode && hasServiceRole()) {
    const { data } = await createAdminClient().from('profiles').select('full_name').eq('referral_code', refCode).maybeSingle();
    referrer = data ? firstName(data.full_name) : null;
  }

  return (
    <main className="mx-auto max-w-md px-6 py-8">
      <Brand name={s.name} logoUrl={s.logo_url} />
      <h1 className="mt-8 text-3xl">Llevate tu tarjeta de fidelidad</h1>
      <p className="mb-6 mt-2 text-brown-soft">
        {referrer ? <><strong className="text-brown">{referrer}</strong> te recomendó. </> : null}
        Sumá un relleno en cada visita y el {s.visits_per_card}.º es gratis.
      </p>
      <TestModeNote />
      {googleLoginEnabled() && <GoogleButton refCode={referrer ? refCode : undefined} next="/tarjeta" intro="Con Google te pedimos solo tu WhatsApp en el paso siguiente." />}
      <RegistroForm refCode={referrer ? refCode : undefined} next="/tarjeta" />
    </main>
  );
}
