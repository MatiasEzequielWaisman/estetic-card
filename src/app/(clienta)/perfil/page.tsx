import Link from 'next/link';
import { requireProfile } from '@/lib/data';
import { cerrarSesion } from '@/app/actions/auth';
import { formatPhone } from '@/lib/phone';
import { PageTitle, btn } from '@/components/ui';
import { ProfileForm } from '@/components/profile-form';

export const metadata = { title: 'Mi perfil' };

export default async function Perfil() {
  const p = await requireProfile();
  return (
    <div className="space-y-6">
      <PageTitle sub={p.email}>Mi perfil</PageTitle>
      <ProfileForm defaults={{ full_name: p.full_name, phone: formatPhone(p.phone), birthday: p.birthday ?? '', accepts_promos: p.accepts_promos }} />
      <div className="space-y-3 border-t border-sand pt-5">
        <form action={cerrarSesion}>
          <button className={btn('ghost', { full: true })}>Cerrar sesión</button>
        </form>
        <p className="text-center text-sm text-brown-soft">
          <Link href="/terminos" className="underline">Términos</Link> · <Link href="/privacidad" className="underline">Privacidad</Link>
        </p>
      </div>
    </div>
  );
}
