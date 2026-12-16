import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import { getSettings } from '@/lib/data';
import { isConfigured } from '@/lib/env';
import { themeVars } from '@/lib/colors';
import { RegisterSW } from '@/components/pwa';
import { Alert } from '@/components/ui';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s.name} · Tarjeta de fidelidad`, template: `%s · ${s.name}` },
    description: `Tu tarjeta de fidelidad de ${s.name}: sumá rellenos y llevate uno gratis.`,
    applicationName: s.name,
    appleWebApp: { capable: true, title: s.name, statusBarStyle: 'default' },
    icons: { icon: '/icons/192', apple: '/icons/180' },
    formatDetection: { telephone: false },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: '#FBF7FC',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="es-AR" style={themeVars(s.color_primary, s.color_accent) as React.CSSProperties}>
      <body className="min-h-dvh">
        {!isConfigured() && (
          <div className="mx-auto max-w-xl p-4">
            <Alert kind="info">
              Falta conectar la base de datos. Copiá <code>.env.example</code> a <code>.env.local</code> y completá las claves de Supabase (mirá el README).
            </Alert>
          </div>
        )}
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
