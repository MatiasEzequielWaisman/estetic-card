import { TIMEZONE } from './env';

/** 'YYYY-MM-DD' → Date a mediodía UTC (evita corrimientos por zona horaria). */
export function dateFromISO(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(iso: string, days: number): string {
  const d = dateFromISO(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }): string {
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', ...opts }).format(dateFromISO(iso));
}
export const formatDayLong = (iso: string) => formatDay(iso, { weekday: 'long', day: 'numeric', month: 'long' });
export const formatDayShort = (iso: string) => formatDay(iso, { day: '2-digit', month: '2-digit', year: 'numeric' });

export function formatDateTime(ts: string): string {
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ts));
}
export function formatDayFromTs(ts: string): string {
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIMEZONE, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
}

export function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? full;
}

/** Fecha sugerida del próximo relleno: última visita + N días (nunca en el pasado). */
export function nextRefillDate(lastVisitISO: string | null, days: number, today = todayISO()): { date: string; overdue: boolean } | null {
  if (!lastVisitISO) return null;
  const date = addDays(lastVisitISO, days);
  return { date, overdue: date < today };
}

/** Mayúscula solo en la primera letra (CSS `capitalize` pondría "De" en cada palabra). */
export const cap = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
