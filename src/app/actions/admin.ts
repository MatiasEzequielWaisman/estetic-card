'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentProfile } from '@/lib/data';
import { normalizePhone, phoneDigits } from '@/lib/phone';
import { findDuplicates, clearStaleUnconfirmed } from '@/lib/registration';
import { codeOf, fail, friendlyError, type ActionResult } from '@/lib/errors';
import { isHex } from '@/lib/colors';
import type { ClientRow } from '@/lib/types';

async function adminContext() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== 'admin') throw new Error('NO_AUTORIZADA');
  return { supabase: await createClient(), profile };
}

/** Envuelve una acción: si no es administradora o falla la base, devuelve un mensaje claro. */
async function guarded<T>(fn: (ctx: Awaited<ReturnType<typeof adminContext>>) => Promise<T>): Promise<T | { ok: false; error: string; code?: string | null }> {
  try {
    return await fn(await adminContext());
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    return fail(friendlyError(msg), codeOf(msg));
  }
}

/** Las pantallas se actualizan con router.refresh() desde el cliente (más estable que revalidatePath dentro de la acción). */
function refresh(_profileId?: string) {}

// ---------- Visitas ----------

export async function sumarVisita(profileId: string, force = false): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const { error } = await supabase.rpc('sumar_visita', { p_profile: profileId, p_force: force });
    if (error) return fail(friendlyError(error.message), codeOf(error.message));
    refresh(profileId);
    return { ok: true as const, message: '+1 relleno sumado' };
  });
}

export async function canjearPremio(profileId: string, force = false): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const { error } = await supabase.rpc('canjear_premio', { p_profile: profileId, p_force: force });
    if (error) return fail(friendlyError(error.message), codeOf(error.message));
    refresh(profileId);
    return { ok: true as const, message: 'Premio canjeado. Se abrió una tarjeta nueva en 0.' };
  });
}

export async function deshacerVisita(visitId: string, profileId: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const { error } = await supabase.rpc('deshacer_visita', { p_visit: visitId });
    if (error) return fail(friendlyError(error.message), codeOf(error.message));
    refresh(profileId);
    return { ok: true as const, message: 'Listo, se deshizo.' };
  });
}

// ---------- Notas ----------

export async function agregarNota(profileId: string, body: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const text = body.trim();
    if (!text) return fail('Escribí la nota.');
    if (text.length > 2000) return fail('La nota es demasiado larga.');
    const { error } = await supabase.from('client_notes').insert({ profile_id: profileId, body: text });
    if (error) return fail('No pudimos guardar la nota.');
    refresh(profileId);
    return { ok: true as const };
  });
}

export async function borrarNota(noteId: string, profileId: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const { error } = await supabase.from('client_notes').delete().eq('id', noteId);
    if (error) return fail('No pudimos borrar la nota.');
    refresh(profileId);
    return { ok: true as const };
  });
}

// ---------- Clientas ----------

export interface FormState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  message?: string;
}

const clientaSchema = z.object({
  full_name: z.string().trim().min(2, 'Escribí el nombre').max(100),
  phone: z.string().trim().min(1, 'Escribí el WhatsApp'),
  birthday: z.string().trim().optional().refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1920-01-01'), 'Revisá la fecha'),
});

function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export async function actualizarClienta(profileId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const r = await guarded(async ({ supabase }) => {
    const parsed = clientaSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { fieldErrors: zodErrors(parsed.error) } as FormState;
    const phone = normalizePhone(parsed.data.phone);
    if (!phone) return { fieldErrors: { phone: 'Revisá el número: código de área + número, sin 0 ni 15.' } } as FormState;
    const patch = {
      full_name: parsed.data.full_name,
      phone,
      birthday: parsed.data.birthday || null,
      accepts_promos: formData.get('promos') === 'on',
    };
    const { error } = await supabase.from('profiles').update(patch).eq('id', profileId);
    if (error) {
      if (error.code === '23505') return { fieldErrors: { phone: 'Ese WhatsApp ya pertenece a otra clienta.' } } as FormState;
      return { error: 'No pudimos guardar los cambios.' } as FormState;
    }
    await supabase.rpc('log_audit', { p_action: 'clienta_editada', p_profile: profileId, p_details: patch });
    refresh(profileId);
    return { ok: true, message: 'Datos guardados' } as FormState;
  });
  return 'ok' in r && typeof r.ok === 'boolean' && r.ok === false && 'error' in r ? { error: r.error } : (r as FormState);
}

const altaSchema = clientaSchema.extend({
  email: z.string().trim().toLowerCase().email('Revisá el email'),
  terms: z.string().optional(),
});

/** Alta manual: crea la cuenta ya confirmada. La clienta entra después con un código a su email. */
export async function crearClienta(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await guarded(async (c) => c);
  if ('ok' in ctx) return { error: ctx.error };
  const parsed = altaSchema.safeParse(Object.fromEntries(formData));
  const termsError: Record<string, string> = formData.get('terms') === 'on' ? {} : { terms: 'Confirmá que aceptó los términos y la política de privacidad' };
  if (!parsed.success || termsError.terms) return { fieldErrors: { ...(parsed.success ? {} : zodErrors(parsed.error)), ...termsError } };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { fieldErrors: { phone: 'Revisá el número: código de área + número, sin 0 ni 15.' } };

  const admin = createAdminClient();
  const dup = await findDuplicates(admin, parsed.data.email, phone);
  if (dup.emailTaken) return { fieldErrors: { email: 'Ya existe una clienta con ese email.' } };
  if (dup.phoneTaken) return { fieldErrors: { phone: 'Ya existe una clienta con ese WhatsApp.' } };
  await clearStaleUnconfirmed(admin, parsed.data.email);

  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
      phone,
      birthday: parsed.data.birthday || null,
      accepts_promos: formData.get('promos') === 'on' ? 'true' : 'false',
      accepted_terms: 'true',
    },
  });
  if (error || !data.user) return { error: 'No pudimos crear la clienta. Revisá los datos.' };
  await ctx.supabase.rpc('log_audit', { p_action: 'clienta_creada', p_profile: data.user.id, p_details: { alta: 'manual' } });
  refresh();
  redirect(`/admin/clientas/${data.user.id}`);
}

/** Búsqueda por nombre, teléfono o email (usa la vista con RLS: solo la administradora ve resultados). */
export async function buscarClientas(query: string): Promise<ClientRow[]> {
  const ctx = await guarded(async (c) => c);
  if ('ok' in ctx) return [];
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return [];
  const safe = q.replace(/[^\p{L}\p{N}\s@.\-+_]/gu, '');
  const digits = phoneDigits(q);
  const parts = [`full_name.ilike.%${safe}%`, `email.ilike.%${safe}%`];
  if (digits.length >= 3) parts.push(`phone.ilike.%${digits}%`);
  const { data } = await ctx.supabase.from('v_clientas').select('*').or(parts.join(',')).order('full_name').limit(20);
  return (data ?? []) as ClientRow[];
}

// ---------- Configuración ----------

const configSchema = z.object({
  name: z.string().trim().min(1, 'Poné el nombre del estudio').max(80),
  color_primary: z.string().refine(isHex, 'Color inválido'),
  color_accent: z.string().refine(isHex, 'Color inválido'),
  whatsapp: z.string().trim().optional(),
  booking_url: z.string().trim().optional().refine((v) => !v || /^https?:\/\/\S+$/i.test(v), 'Tiene que empezar con https://'),
  visits_per_card: z.coerce.number().int().min(3, 'Mínimo 3').max(20, 'Máximo 20'),
  reward_name: z.string().trim().min(1, 'Escribí el premio').max(80),
  reminder_days: z.coerce.number().int().min(1, 'Mínimo 1').max(365, 'Máximo 365'),
  reminder_benefit: z.string().trim().max(80).optional(),
  reminder_template: z.string().trim().min(5, 'El mensaje es muy corto').max(600),
  terms_text: z.string().max(20000).optional(),
  privacy_text: z.string().max(20000).optional(),
});

export async function guardarConfiguracion(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await guarded(async (c) => c);
  if ('ok' in ctx) return { error: ctx.error };
  const parsed = configSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: zodErrors(parsed.error) };
  const v = parsed.data;

  let whatsapp: string | null = null;
  if (v.whatsapp) {
    whatsapp = normalizePhone(v.whatsapp);
    if (!whatsapp) return { fieldErrors: { whatsapp: 'Revisá el número: código de área + número, sin 0 ni 15.' } };
  }

  const patch: Record<string, unknown> = {
    name: v.name,
    color_primary: v.color_primary,
    color_accent: v.color_accent,
    whatsapp,
    booking_url: v.booking_url || null,
    visits_per_card: v.visits_per_card,
    reward_name: v.reward_name,
    reminder_days: v.reminder_days,
    reminder_benefit: v.reminder_benefit ?? '',
    reminder_template: v.reminder_template,
    terms_text: v.terms_text?.trim() || null,
    privacy_text: v.privacy_text?.trim() || null,
    updated_by: ctx.profile.id,
  };

  if (formData.get('quitar_logo') === 'on') patch.logo_url = null;
  const logo = formData.get('logo');
  if (logo instanceof File && logo.size > 0) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(logo.type)) return { fieldErrors: { logo: 'Subí una imagen PNG, JPG o WebP.' } };
    if (logo.size > 2 * 1024 * 1024) return { fieldErrors: { logo: 'La imagen pesa más de 2 MB.' } };
    const ext = logo.type === 'image/png' ? 'png' : logo.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `logo-${Date.now()}.${ext}`;
    const { error: upErr } = await ctx.supabase.storage.from('branding').upload(path, logo, { contentType: logo.type, upsert: false });
    if (upErr) return { error: 'No pudimos subir el logo. ¿Corriste la migración de storage?' };
    patch.logo_url = ctx.supabase.storage.from('branding').getPublicUrl(path).data.publicUrl;
  }

  const { error } = await ctx.supabase.from('studio_settings').update(patch).eq('id', 1);
  if (error) return { error: 'No pudimos guardar la configuración.' };
  await ctx.supabase.rpc('log_audit', { p_action: 'configuracion_editada', p_details: { campos: Object.keys(patch).filter((k) => k !== 'updated_by') } });
  return { ok: true, message: 'Configuración guardada' };
}

// ---------- Recordatorios ----------

export async function guardarPlantilla(template: string): Promise<ActionResult> {
  return guarded(async ({ supabase, profile }) => {
    const t = template.trim();
    if (t.length < 5) return fail('El mensaje es muy corto.');
    if (t.length > 600) return fail('El mensaje es muy largo (máximo 600 caracteres).');
    const { error } = await supabase.from('studio_settings').update({ reminder_template: t, updated_by: profile.id }).eq('id', 1);
    if (error) return fail('No pudimos guardar el mensaje.');
    await supabase.rpc('log_audit', { p_action: 'mensaje_recordatorio_editado' });
    return { ok: true as const, message: 'Mensaje guardado' };
  });
}

export async function registrarEnvio(profileId: string, message: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const { error } = await supabase.rpc('marcar_recordatorio_enviado', { p_profile: profileId, p_message: message });
    if (error) return fail(friendlyError(error.message));
    return { ok: true as const };
  });
}
