import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requireProfile, getSettings } from '@/lib/data';
import { Brand } from '@/components/ui';
import { BottomNav } from '@/components/nav';
import { HeartIcon, LashIcon, UserIcon } from '@/components/icons';

export default async function ClientaLayout({ children }: { children: ReactNode }) {
  const [profile, s] = await Promise.all([requireProfile(), getSettings()]);
  if (profile.role === 'admin') redirect('/admin');
  // Quien entró con Google todavía no cargó su WhatsApp ni aceptó los términos.
  if (!profile.phone) redirect('/completar');
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-28 pt-5">
      <header className="mb-5">
        <Brand name={s.name} logoUrl={s.logo_url} size={36} />
      </header>
      {children}
      <BottomNav
        items={[
          { href: '/tarjeta', label: 'Mi tarjeta', icon: <LashIcon /> },
          { href: '/amigas', label: 'Amigas', icon: <HeartIcon /> },
          { href: '/perfil', label: 'Mi perfil', icon: <UserIcon /> },
        ]}
      />
    </div>
  );
}
