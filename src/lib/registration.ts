import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

type Admin = ReturnType<typeof createAdminClient>;

/** ¿Ya existe una clienta con ese email o teléfono? (con la clave de servicio: salta RLS) */
export async function findDuplicates(admin: Admin, email: string, phone: string | null, excludeId?: string) {
  const [byEmail, byPhone] = await Promise.all([
    admin.from('profiles').select('id').eq('email', email.toLowerCase()).maybeSingle(),
    phone ? admin.from('profiles').select('id').eq('phone', phone).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return {
    emailTaken: Boolean(byEmail.data && byEmail.data.id !== excludeId),
    phoneTaken: Boolean(byPhone.data && byPhone.data.id !== excludeId),
  };
}

/** Si quedó un usuario sin confirmar (email mal escrito), lo borra para liberar el registro. */
export async function clearStaleUnconfirmed(admin: Admin, email: string): Promise<{ exists: boolean; confirmed: boolean }> {
  const { data } = await admin.rpc('auth_user_status', { p_email: email });
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { exists: false, confirmed: false };
  if (!row.confirmed) {
    await admin.auth.admin.deleteUser(row.user_id);
    return { exists: false, confirmed: false };
  }
  return { exists: true, confirmed: true };
}
