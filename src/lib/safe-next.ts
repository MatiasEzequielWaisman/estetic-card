/** Destino seguro después de ingresar: solo rutas internas de la app, y /admin solo para administradoras. */
export function safeNext(next: string | null, isAdmin: boolean): string {
  const fallback = isAdmin ? '/admin' : '/tarjeta';
  if (!next || !next.startsWith('/') || next.startsWith('//')) return fallback;
  if (next.startsWith('/admin') && !isAdmin) return '/tarjeta';
  if (!['/tarjeta', '/amigas', '/perfil', '/admin'].some((p) => next === p || next.startsWith(p + '/'))) return fallback;
  return next;
}
