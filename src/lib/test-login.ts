import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

/**
 * MODO DE PRUEBA: ingreso sin código por email.
 *
 * Solo se activa con TEST_LOGIN=1 (variable de servidor, nunca pública). Cualquiera que sepa el
 * email de una cuenta puede entrar con ella, así que NO se debe activar en el sitio definitivo.
 * Genera el código con la clave de servicio y lo verifica en el momento, sin mandar ningún email.
 */
export const testLoginEnabled = () => process.env.TEST_LOGIN === '1';

export async function testSignIn(
  email: string,
  create?: { data: Record<string, unknown> },
): Promise<{ ok: true; role: string } | { ok: false; error: string }> {
  if (!testLoginEnabled()) return { ok: false, error: 'Modo de prueba desactivado.' };
  const admin = createAdminClient();
  if (create) {
    const { error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: create.data });
    if (error) return { ok: false, error: 'No pudimos crear la cuenta de prueba. Probá de nuevo.' };
  }
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  const otp = link.data?.properties?.email_otp;
  if (link.error || !otp) return { ok: false, error: 'No encontramos una cuenta con ese email.' };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: otp, type: 'email' });
  if (error || !data.user) return { ok: false, error: 'No pudimos iniciar la sesión de prueba.' };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { ok: false, error: 'No pudimos crear el perfil. Probá de nuevo.' };
  }
  return { ok: true, role: profile.role };
}
