import { redirect } from 'next/navigation';
import { getCurrentProfile, getSettings } from '@/lib/data';
import { Alert, Brand, TestModeNote } from '@/components/ui';
import { GoogleButton } from '@/components/google-button';
import { googleLoginEnabled } from '@/lib/google';
import { IngresarForm } from '@/components/auth-forms';

export const metadata = { title: 'Ingresar' };

export default async function Ingresar({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const [profile, s, sp] = await Promise.all([getCurrentProfile(), getSettings(), searchParams]);
  if (profile) redirect(profile.role === 'admin' ? '/admin' : '/tarjeta');
  return (
    <main className="mx-auto max-w-md px-6 py-8">
      <Brand name={s.name} logoUrl={s.logo_url} />
      <h1 className="mb-6 mt-8 text-3xl">Ingresá a tu tarjeta</h1>
      {sp.error === 'google' && <div className="mb-4"><Alert>No pudimos ingresar con Google. Probá de nuevo o usá tu email.</Alert></div>}
      <TestModeNote />
      {googleLoginEnabled() && <GoogleButton next={sp.next} />}
      <IngresarForm next={sp.next} />
    </main>
  );
}
