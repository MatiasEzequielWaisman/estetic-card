'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isConfigured, hasServiceRole } from '@/lib/env';
import { normalizePhone } from '@/lib/phone';
import { findDuplicates, clearStaleUnconfirmed } from '@/lib/registration';
import { testLoginEnabled, testSignIn } from '@/lib/test-login';
import { safeNext } from '@/lib/safe-next';
import { googleLoginEnabled, REF_COOKIE, NEXT_COOKIE, cookieOpts } from '@/lib/google';
import { getCurrentProfile, getSiteUrl } from '@/lib/data';

export interface AuthState {
  step: 'form' | 'code';
  email?: string;
  existing?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const SIN_CONFIG = 'La app todavía no está conectada a la base de datos. Revisá las variables de entorno.';

function otpError(message: string): string {
  if (/rate|too many|seconds/i.test(message)) return 'Pediste varios códigos seguidos. Esperá un minuto y probá de nuevo.';
  if (/signups not allowed|not found|invalid/i.test(message)) return 'No encontramos una cuenta con ese email.';
  return 'No pudimos enviar el código. Probá de nuevo en un momento.';
}

const registroSchema = z.object({
  full_name: z.string().trim().min(2, 'Escribí tu nombre').max(100, 'Es demasiado largo'),
  phone: z.string().trim().min(1, 'Escribí tu WhatsApp'),
  email: z.string().trim().toLowerCase().email('Revisá tu email'),
  birthday: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1920-01-01' && v <= new Date().toISOString().slice(0, 10)), 'Revisá la fecha'),
  terms: z.string().optional(),
  promos: z.string().optional(),
  ref: z.string().trim().max(20).optional(),
});

/** Registro en un solo paso: valida, evita duplicados y manda el código de 6 dígitos. */
export async function registrar(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isConfigured() || !hasServiceRole()) return { step: 'form', error: SIN_CONFIG };
  const parsed = registroSchema.safeParse(Object.fromEntries(formData));
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  // Los términos son obligatorios: se chequean aparte porque un checkbox destildado no llega en el formulario.
  if (formData.get('terms') !== 'on') fieldErrors.terms = 'Tenés que aceptar los términos y la política de privacidad';
  if (!parsed.success || Object.keys(fieldErrors).length) return { step: 'form', fieldErrors };
  const v = parsed.data;
  const phone = normalizePhone(v.phone);
  if (!phone) return { step: 'form', fieldErrors: { phone: 'Revisá el número: código de área + número, sin 0 ni 15.' } };

  const admin = createAdminClient();
  const supabase = await createClient();
  const dup = await findDuplicates(admin, v.email, phone);

  // Ya tiene cuenta con ese email → es un ingreso, no un registro.
  if (dup.emailTaken) {
    if (testLoginEnabled()) {
      const t = await testSignIn(v.email);
      if (!t.ok) return { step: 'form', error: t.error };
      redirect(t.role === 'admin' ? '/admin' : '/tarjeta');
    }
    const { error } = await supabase.auth.signInWithOtp({ email: v.email, options: { shouldCreateUser: false } });
    if (error) return { step: 'form', error: otpError(error.message) };
    return { step: 'code', email: v.email, existing: true };
  }
  if (dup.phoneTaken) {
    return { step: 'form', fieldErrors: { phone: 'Ese WhatsApp ya está registrado con otro email. Ingresá con ese email o escribinos.' } };
  }

  // Código de recomendación: se descarta si no existe o si es de la misma persona.
  let ref: string | undefined;
  if (v.ref) {
    const { data: referrer } = await admin.from('profiles').select('id, email, phone').eq('referral_code', v.ref.toUpperCase()).maybeSingle();
    if (referrer && referrer.email.toLowerCase() !== v.email && referrer.phone !== phone) ref = v.ref.toUpperCase();
  }

  const meta = {
    full_name: v.full_name,
    phone,
    birthday: v.birthday || null,
    accepts_promos: v.promos === 'on' ? 'true' : 'false',
    accepted_terms: 'true',
    ref: ref ?? null,
  };
  if (testLoginEnabled()) {
    const t = await testSignIn(v.email, { data: meta });
    if (!t.ok) return { step: 'form', error: t.error };
    redirect('/tarjeta');
  }

  const stale = await clearStaleUnconfirmed(admin, v.email);
  const { error } = await supabase.auth.signInWithOtp({
    email: v.email,
    options: {
      shouldCreateUser: !stale.exists,
      data: {
        full_name: v.full_name,
        phone,
        birthday: v.birthday || null,
        accepts_promos: v.promos === 'on' ? 'true' : 'false',
        accepted_terms: 'true',
        ref: ref ?? null,
      },
    },
  });
  if (error) return { step: 'form', error: otpError(error.message) };
  return { step: 'code', email: v.email };
}

const emailSchema = z.string().trim().toLowerCase().email('Revisá tu email');

/** Ingreso de quien ya tiene cuenta: manda el código por email. */
export async function pedirCodigo(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isConfigured()) return { step: 'form', error: SIN_CONFIG };
  const email = emailSchema.safeParse(formData.get('email'));
  if (!email.success) return { step: 'form', fieldErrors: { email: email.error.issues[0].message } };
  if (testLoginEnabled()) {
    const t = await testSignIn(email.data);
    if (!t.ok) return { step: 'form', error: t.error };
    redirect(safeNext((formData.get('next') as string | null) || null, t.role === 'admin'));
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: email.data, options: { shouldCreateUser: false } });
  if (error) return { step: 'form', error: otpError(error.message) };
  return { step: 'code', email: email.data, existing: true };
}

export async function reenviarCodigo(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!isConfigured()) return { ok: false, error: SIN_CONFIG };
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, error: 'Email inválido' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: { shouldCreateUser: false } });
  return error ? { ok: false, error: otpError(error.message) } : { ok: true };
}

/** Verifica el código de 6 dígitos. La sesión queda guardada en una cookie de larga duración. */
export async function verificarCodigo(prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get('email'));
  const token = String(formData.get('token') ?? '').replace(/\s/g, '');
  const next = (formData.get('next') as string | null) || null;
  if (!email.success) return { step: 'form', error: 'Email inválido' };
  if (!/^\d{6}$/.test(token)) return { ...prev, step: 'code', email: email.data, error: 'El código tiene 6 números.' };

  const supabase = await createClient();
  let res = await supabase.auth.verifyOtp({ email: email.data, token, type: 'email' });
  if (res.error || !res.data.user) res = await supabase.auth.verifyOtp({ email: email.data, token, type: 'signup' });
  if (res.error || !res.data.user) {
    return { ...prev, step: 'code', email: email.data, error: 'El código no es correcto o ya venció. Revisá el email o pedí uno nuevo.' };
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', res.data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { step: 'form', error: 'No pudimos crear tu perfil. Probá registrarte de nuevo o escribinos.' };
  }
  redirect(safeNext(next, profile.role === 'admin'));
}

export async function cerrarSesion() {
  if (isConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect('/');
}

/** "Continuar con Google": arma el enlace de Google en el servidor y manda a la clienta ahí. */
export async function entrarConGoogle(formData: FormData) {
  if (!isConfigured() || !googleLoginEnabled()) redirect('/ingresar');
  const jar = await cookies();
  const ref = String(formData.get('ref') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (ref.length >= 6) jar.set(REF_COOKIE, ref, cookieOpts(60 * 60 * 24 * 30));
  const next = String(formData.get('next') ?? '');
  if (next) jar.set(NEXT_COOKIE, next, cookieOpts(60 * 15));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${await getSiteUrl()}/auth/callback`, queryParams: { prompt: 'select_account' }, skipBrowserRedirect: true },
  });
  if (error || !data.url) redirect('/ingresar?error=google');
  redirect(data.url);
}

const completarSchema = z.object({
  phone: z.string().trim().min(1, 'Escribí tu WhatsApp'),
  birthday: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1920-01-01' && v <= new Date().toISOString().slice(0, 10)), 'Revisá la fecha'),
});

export interface CompletarState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Lo que escribió, para no vaciar el formulario si hay que corregir algo. */
  values?: { phone: string; birthday: string; promos: boolean };
}

/** Último paso de quien entra con Google: WhatsApp, términos y (si vino por una amiga) la recomendación. */
export async function completarPerfil(_prev: CompletarState, formData: FormData): Promise<CompletarState> {
  if (!isConfigured() || !hasServiceRole()) return { error: SIN_CONFIG };
  const profile = await getCurrentProfile();
  if (!profile) redirect('/ingresar');
  if (profile.role === 'admin' || profile.phone) redirect(profile.role === 'admin' ? '/admin' : '/tarjeta');

  const values = { phone: String(formData.get('phone') ?? ''), birthday: String(formData.get('birthday') ?? ''), promos: formData.get('promos') === 'on' };
  const parsed = completarSchema.safeParse(Object.fromEntries(formData));
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  if (formData.get('terms') !== 'on') fieldErrors.terms = 'Tenés que aceptar los términos y la política de privacidad';
  if (!parsed.success || Object.keys(fieldErrors).length) return { fieldErrors, values };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { fieldErrors: { phone: 'Revisá el número: código de área + número, sin 0 ni 15.' }, values };

  const admin = createAdminClient();
  const dup = await findDuplicates(admin, profile.email, phone, profile.id);
  if (dup.phoneTaken) return { fieldErrors: { phone: 'Ese WhatsApp ya está registrado con otro email. Ingresá con ese email o escribinos.' }, values };

  const promos = formData.get('promos') === 'on';
  const { error } = await admin
    .from('profiles')
    .update({ phone, birthday: parsed.data.birthday || null, accepts_promos: promos, terms_accepted_at: new Date().toISOString() })
    .eq('id', profile.id);
  if (error) return { error: 'No pudimos guardar tus datos. Probá de nuevo.', values };

  // Recomendación (cookie del enlace /r/CÓDIGO): mismas reglas que en el registro por email.
  const jar = await cookies();
  const ref = (jar.get(REF_COOKIE)?.value ?? '').toUpperCase();
  if (ref) {
    const { data: referrer } = await admin.from('profiles').select('id, email, phone').eq('referral_code', ref).maybeSingle();
    if (referrer && referrer.id !== profile.id && referrer.email.toLowerCase() !== profile.email.toLowerCase() && referrer.phone !== phone) {
      await admin.from('referrals').insert({ referrer_id: referrer.id, referred_id: profile.id });
    }
    jar.delete(REF_COOKIE);
  }
  const next = jar.get(NEXT_COOKIE)?.value ?? null;
  jar.delete(NEXT_COOKIE);
  redirect(safeNext(next, false));
}
