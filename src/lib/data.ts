import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { isConfigured } from '@/lib/env';
import type { Profile, StudioSettings } from '@/lib/types';

export const DEFAULT_SETTINGS: StudioSettings = {
  id: 1,
  name: 'Aditi Estudio',
  logo_url: '/brand/aditi-logo.png',
  color_primary: '#D9A0E2',
  color_accent: '#B57BD0',
  whatsapp: null,
  booking_url: null,
  visits_per_card: 6,
  reward_name: 'Relleno gratis',
  reminder_days: 21,
  reminder_benefit: 'Limpieza gratis',
  reminder_template: '¡Hola {nombre}! ¿Se te notan huecos? Reservá tu relleno esta semana y la limpieza corre por nuestra cuenta. {link}',
  timezone: 'America/Argentina/Buenos_Aires',
  terms_text: null,
  privacy_text: null,
};

/** Configuración del estudio (pública). Si todavía no hay base conectada, devuelve valores por defecto. */
export const getSettings = cache(async (): Promise<StudioSettings> => {
  if (!isConfigured()) return DEFAULT_SETTINGS;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from('studio_settings').select('*').eq('id', 1).maybeSingle();
    return { ...DEFAULT_SETTINGS, ...(data ?? {}) } as StudioSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  if (!isConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/ingresar');
  return profile;
}

/** Solo administradora. Una clienta que llegue acá vuelve a su tarjeta. */
export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== 'admin') redirect('/tarjeta');
  return profile;
}

/** URL pública de la app: variable de entorno o el dominio desde el que se visita. */
export async function getSiteUrl(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  if (env) return env;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/** Enlace de reservas, o WhatsApp si no hay. */
export function bookingLink(s: StudioSettings, text = 'Hola! Quiero reservar mi relleno'): string | null {
  if (s.booking_url) return s.booking_url;
  if (s.whatsapp) return `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`;
  return null;
}
