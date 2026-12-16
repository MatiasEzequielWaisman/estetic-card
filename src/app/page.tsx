import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentProfile, getSettings } from '@/lib/data';
import { Brand, btn } from '@/components/ui';
import { LashIcon } from '@/components/icons';

export default async function Home() {
  const [profile, s] = await Promise.all([getCurrentProfile(), getSettings()]);
  if (profile) redirect(profile.role === 'admin' ? '/admin' : '/tarjeta');
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between px-6 py-10">
      <Brand name={s.name} logoUrl={s.logo_url} />
      <section className="py-10 text-center">
        <div className="gold-card gold-sheen relative mx-auto flex h-24 w-24 items-center justify-center rounded-full text-brown-deep shadow-card">
          <LashIcon width={48} height={48} />
        </div>
        <h1 className="mt-6 text-3xl">Tu tarjeta de fidelidad</h1>
        <p className="mt-2 text-brown-soft">
          Sumá un relleno en cada visita y el {s.visits_per_card}.º es gratis. Todo desde tu celular.
        </p>
      </section>
      <div className="space-y-3">
        <Link href="/unirme" className={btn('primary', { full: true })}>
          Quiero mi tarjeta
        </Link>
        <Link href="/ingresar" className={btn('ghost', { full: true })}>
          Ya tengo tarjeta
        </Link>
      </div>
    </main>
  );
}
