import { redirect } from 'next/navigation';
import { getCurrentProfile, getSettings } from '@/lib/data';
import { Brand } from '@/components/ui';
import { CompletarForm } from '@/components/completar-form';
import { firstName } from '@/lib/format';

export const metadata = { title: 'Completar mis datos' };

export default async function Completar() {
  const [profile, s] = await Promise.all([getCurrentProfile(), getSettings()]);
  if (!profile) redirect('/ingresar');
  if (profile.role === 'admin' || profile.phone) redirect(profile.role === 'admin' ? '/admin' : '/tarjeta');
  return (
    <main className="mx-auto max-w-md px-6 py-8">
      <Brand name={s.name} logoUrl={s.logo_url} />
      <h1 className="mt-8 text-3xl">¡Hola, {firstName(profile.full_name)}!</h1>
      <p className="mb-6 mt-2 text-brown-soft">Un último paso para tu tarjeta de fidelidad: necesitamos tu WhatsApp para avisarte de tus premios.</p>
      <CompletarForm />
    </main>
  );
}
