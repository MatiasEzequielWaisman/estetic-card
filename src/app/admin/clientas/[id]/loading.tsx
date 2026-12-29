import { LoadingShell, CardSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

/** Ficha de una clienta. */
export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <Skeleton className="h-5 w-24 !rounded-lg" />
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 shrink-0 !rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-2/3 !rounded-xl" />
          <Skeleton className="h-4 w-1/2 !rounded-lg" />
        </div>
      </div>
      <CardSk className="h-44" />
      <Skeleton className="h-14 !rounded-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16 !rounded-2xl" />
        <Skeleton className="h-16 !rounded-2xl" />
      </div>
      <RowsSk rows={3} height="h-16" />
    </LoadingShell>
  );
}
