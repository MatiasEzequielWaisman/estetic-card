#!/usr/bin/env node
/**
 * Crea (o promueve) a la primera administradora.
 *
 *   npm run crear-admin -- ana@estudio.com "Ana Pérez"
 *
 * Necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (en .env.local o exportadas).
 * Es idempotente: si el email ya existe, solo le da el rol de administradora.
 * Después entrá a /ingresar con ese email: te llega un código de 6 dígitos.
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';

for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(' ').trim() || 'Administradora';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
  console.error('Uso: npm run crear-admin -- email@dominio.com "Nombre Apellido"');
  process.exit(1);
}
if (!url || !key) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (mirá .env.example).');
  process.exit(1);
}

const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const mail = email.toLowerCase();

let { data: profile } = await admin.from('profiles').select('id, role').eq('email', mail).maybeSingle();
if (!profile) {
  const { data, error } = await admin.auth.admin.createUser({ email: mail, email_confirm: true, user_metadata: { full_name: name, accepted_terms: 'true' } });
  if (error) {
    console.error('No se pudo crear el usuario:', error.message);
    process.exit(1);
  }
  ({ data: profile } = await admin.from('profiles').select('id, role').eq('id', data.user.id).maybeSingle());
}
if (!profile) {
  console.error('El usuario existe pero no tiene perfil. ¿Aplicaste la migración 20260101000000_init.sql?');
  process.exit(1);
}
const { error } = await admin.from('profiles').update({ role: 'admin' }).eq('id', profile.id);
if (error) {
  console.error('No se pudo asignar el rol:', error.message);
  process.exit(1);
}
console.log(`✔ ${mail} ya es administradora. Entrá a /ingresar con ese email.`);
