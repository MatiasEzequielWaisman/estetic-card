import { NextResponse } from 'next/server';

/** Enlace de recomendación: guarda el código 30 días y lleva al registro. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const url = new URL('/unirme', request.url);
  if (clean.length >= 6) url.searchParams.set('ref', clean);
  const res = NextResponse.redirect(url);
  if (clean.length >= 6) res.cookies.set('ref', clean, { maxAge: 60 * 60 * 24 * 30, path: '/', sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' });
  return res;
}
