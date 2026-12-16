'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { normalizePhone } from '@/lib/phone';

export interface PerfilState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const schema = z.object({
  full_name: z.string().trim().min(2, 'Escribí tu nombre').max(100),
  phone: z.string().trim().min(1, 'Escribí tu WhatsApp'),
  birthday: z.string().trim().optional().refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1920-01-01' && v <= new Date().toISOString().slice(0, 10)), 'Revisá la fecha'),
});

/** La clienta edita SOLO sus datos: RLS y los permisos por columna lo garantizan en la base. */
export async function guardarPerfil(_prev: PerfilState, formData: FormData): Promise<PerfilState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors };
  }
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { fieldErrors: { phone: 'Revisá el número: código de área + número, sin 0 ni 15.' } };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Tu sesión venció. Volvé a ingresar.' };

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.full_name,
      phone,
      birthday: parsed.data.birthday || null,
      accepts_promos: formData.get('promos') === 'on',
    })
    .eq('id', user.id);
  if (error) {
    if (error.code === '23505') return { fieldErrors: { phone: 'Ese WhatsApp ya está registrado en otra cuenta.' } };
    return { error: 'No pudimos guardar los cambios. Probá de nuevo.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}
