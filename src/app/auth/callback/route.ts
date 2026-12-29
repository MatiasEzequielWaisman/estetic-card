import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSiteUrl } from '@/lib/data';
import { isConfigured } from '@/lib/env';
import { safeNext } from '@/lib/safe-next';
import { NEXT_COOKIE } from '@/lib/google';

/** Vuelta desde Google: canjea el código por la sesión y decide a dónde va. */
export async function GET(request: Request) {
  const site = await getSiteUrl();
  const fail = () => NextResponse.redirect(`${site}/ingresar?error=google`);
  const code = new URL(request.url).searchParams.get('code');
  if (!isConfigured() || !code) return fail();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail();

  const { data: profile } = await supabase.from('profiles').select('role, phone').eq('id', data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return fail();
  }
  // Una clienta nueva (sin WhatsApp) completa sus datos y acepta los términos antes de usar la app.
  if (profile.role === 'clienta' && !profile.phone) return NextResponse.redirect(`${site}/completar`);

  const jar = await cookies();
  const next = jar.get(NEXT_COOKIE)?.value ?? null;
  jar.delete(NEXT_COOKIE);
  return NextResponse.redirect(site + safeNext(next, profile.role === 'admin'));
}
