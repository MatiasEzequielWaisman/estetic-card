import { Skeleton } from '@/components/ui';

/** Contenedor común de los esqueletos de carga: anuncia "Cargando…" a lectores de pantalla. */
export function LoadingShell({ children, className = 'space-y-5' }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  );
}

export function TitleSk({ subtitle = false }: { subtitle?: boolean }) {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-2/3 !rounded-xl" />
      {subtitle && <Skeleton className="h-4 w-1/2 !rounded-lg" />}
    </div>
  );
}

/** Silueta de la tarjeta de fidelidad. */
export function CardSk({ className = 'h-[340px]' }: { className?: string }) {
  return <Skeleton className={`!rounded-[28px] ${className}`} />;
}

export function RowsSk({ rows = 4, height = 'h-[68px]' }: { rows?: number; height?: string }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={`${height} !rounded-2xl`} />
      ))}
    </div>
  );
}

export function StatsSk({ n = 5 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} className="h-[96px] !rounded-2xl" />
      ))}
    </div>
  );
}

export function FieldsSk({ n = 4 }: { n?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-1/3 !rounded-lg" />
          <Skeleton className="h-12 !rounded-2xl" />
        </div>
      ))}
    </div>
  );
}
