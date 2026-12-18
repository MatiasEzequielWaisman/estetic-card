import type { ReactNode } from 'react';
import { CheckIcon } from './icons';

type Variant = 'primary' | 'rose' | 'gold' | 'ghost' | 'prize' | 'danger';
// Nombres completos (no armados con template strings) para que Tailwind no los elimine al compilar.
const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'btn-primary',
  rose: 'btn-rose',
  gold: 'btn-gold',
  ghost: 'btn-ghost',
  prize: 'btn-prize',
  danger: 'btn-danger',
};
export function btn(variant: Variant = 'primary', opts: { sm?: boolean; full?: boolean } = {}) {
  return ['btn', VARIANT_CLASS[variant], opts.sm ? 'btn-sm' : '', opts.full ? 'w-full' : ''].filter(Boolean).join(' ');
}

export function Brand({ name, logoUrl, size = 40 }: { name: string; logoUrl: string | null; size?: number }) {
  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" width={size} height={size} className="rounded-full bg-white object-cover shadow-soft" style={{ width: size, height: size }} />
      ) : (
        <span aria-hidden className="gold-card flex items-center justify-center rounded-full font-extrabold text-brown-deep shadow-soft" style={{ width: size, height: size }}>
          {name.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span className="text-lg font-extrabold leading-tight">{name}</span>
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-bold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-brown-soft">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const styles = {
    error: 'border-danger/40 bg-danger/10 text-danger',
    ok: 'border-prize/40 bg-prize-soft text-prize',
    info: 'border-sand bg-beige text-brown',
  }[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-2xl border-2 px-4 py-3 text-sm font-semibold ${styles}`}>
      {children}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-sand p-8 text-center">
      <p className="text-lg font-extrabold">{title}</p>
      {children && <p className="mt-1 text-sm text-brown-soft">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Badge({ tone = 'beige', children }: { tone?: 'beige' | 'rose' | 'prize' | 'gold'; children: ReactNode }) {
  const t = { beige: 'bg-beige text-brown', rose: 'bg-rose-soft text-rose-deep', prize: 'bg-prize-soft text-prize', gold: 'bg-gold-light/60 text-brown-deep' }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${t}`}>{children}</span>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'prize' }) {
  return (
    <div className="panel !p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-brown-soft">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold ${tone === 'prize' ? 'text-prize' : ''}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-brown-soft">{hint}</p>}
    </div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl">{children}</h1>
      {sub && <p className="mt-1 text-sm text-brown-soft">{sub}</p>}
    </header>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-sand/60 ${className}`} aria-hidden />;
}

export function Done({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-bold text-prize">
      <CheckIcon width={16} height={16} /> {children}
    </span>
  );
}

/** Aviso del modo de prueba (ingreso sin código). Solo se muestra si TEST_LOGIN=1. */
export function TestModeNote() {
  if (process.env.TEST_LOGIN !== '1') return null;
  return (
    <p role="note" className="mb-4 rounded-2xl border border-dashed border-brown/40 bg-beige/70 px-4 py-3 text-sm">
      <strong>Modo de prueba:</strong> entrás solo con tu email, sin código. Desactivalo antes de usar la app con clientas reales.
    </p>
  );
}
