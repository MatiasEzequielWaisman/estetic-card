import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSettings();
  return {
    name: `${s.name} · Tarjeta de fidelidad`,
    short_name: s.name.length > 12 ? s.name.slice(0, 12) : s.name,
    description: `Tu tarjeta de fidelidad de ${s.name}`,
    start_url: '/tarjeta',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'es-AR',
    background_color: '#FBF6EE',
    theme_color: '#FBF6EE',
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
