'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
}

export function BottomNav({ items, wide = false }: { items: NavItem[]; wide?: boolean }) {
  const path = usePathname();
  // La pestaña tocada se marca al instante, sin esperar a que cargue la pantalla nueva.
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => setTapped(null), [path]);
  useEffect(() => {
    if (!tapped) return;
    const t = setTimeout(() => setTapped(null), 8000); // por si la navegación se cancela
    return () => clearTimeout(t);
  }, [tapped]);
  const current = tapped ?? path;
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-cream/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <ul className={`mx-auto flex ${wide ? 'max-w-3xl' : 'max-w-md'} items-stretch justify-around px-2`}>
        {items.map((it) => {
          const active = it.exact ? current === it.href : current === it.href || current.startsWith(it.href + '/');
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                onClick={() => setTapped(it.href)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold transition ${active ? 'text-brown' : 'text-brown-soft/80 hover:text-brown'}`}
              >
                <span className={`flex h-8 w-14 items-center justify-center rounded-full transition ${active ? 'bg-rose' : ''}`}>{it.icon}</span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
