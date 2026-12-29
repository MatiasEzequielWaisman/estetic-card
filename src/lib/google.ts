/**
 * Ingreso con Google. Se muestra solo con GOOGLE_LOGIN=1 (variable de servidor) para no ofrecer
 * un botón que falle si todavía no se activó el proveedor en Supabase.
 */
export const googleLoginEnabled = () => process.env.GOOGLE_LOGIN === '1';

export const REF_COOKIE = 'ref';
export const NEXT_COOKIE = 'auth_next';
export const cookieOpts = (maxAge: number) => ({
  maxAge,
  path: '/',
  sameSite: 'lax' as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
});
