import type { ReactNode } from 'react';
import { requireAdmin, getSettings } from '@/lib/data';
import { Brand } from '@/components/ui';
import { BottomNav } from '@/components/nav';
import { BellIcon, CogIcon, HomeIcon, ScanIcon, UsersIcon } from '@/components/icons';
import { cerrarSesion } from '@/app/actions/auth';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [admin, s] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 pb-28 pt-5">
      <header className="mb-5 flex items-center justify-between gap-3">
        <Brand name={s.name} logoUrl={s.logo_url} size={36} />
        <form action={cerrarSesion} className="flex items-center gap-2">
          <span className="hidden text-sm text-brown-soft sm:block">{admin.full_name}</span>
          <button className="min-h-[44px] rounded-full px-4 text-sm font-bold text-brown-soft underline">Salir</button>
        </form>
      </header>
      {children}
      <BottomNav
        wide
        items={[
          { href: '/admin', label: 'Resumen', icon: <HomeIcon />, exact: true },
          { href: '/admin/sumar', label: 'Sumar', icon: <ScanIcon /> },
          { href: '/admin/clientas', label: 'Clientas', icon: <UsersIcon /> },
          { href: '/admin/recordatorios', label: 'Recordar', icon: <BellIcon /> },
          { href: '/admin/configuracion', label: 'Ajustes', icon: <CogIcon /> },
        ]}
      />
    </div>
  );
}
