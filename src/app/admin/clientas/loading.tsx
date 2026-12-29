import { LoadingShell, TitleSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell>
      <TitleSk subtitle />
      <div className="flex gap-2">
        <Skeleton className="h-11 w-32 !rounded-full" />
        <Skeleton className="h-11 w-36 !rounded-full" />
      </div>
      <Skeleton className="h-12 !rounded-2xl" />
      <RowsSk rows={6} />
    </LoadingShell>
  );
}
