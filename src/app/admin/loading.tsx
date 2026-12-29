import { LoadingShell, TitleSk, StatsSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

/** Resumen del panel (y esqueleto por defecto de las pantallas de administración que no tienen el suyo). */
export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <TitleSk subtitle />
      <Skeleton className="h-16 !rounded-full" />
      <StatsSk />
      <Skeleton className="h-6 w-44 !rounded-lg" />
      <RowsSk rows={4} height="h-14" />
    </LoadingShell>
  );
}
