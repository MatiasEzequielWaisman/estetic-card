import { LoadingShell, TitleSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell>
      <TitleSk subtitle />
      <Skeleton className="h-52 !rounded-3xl" />
      <Skeleton className="h-6 w-28 !rounded-lg" />
      <RowsSk rows={2} height="h-16" />
    </LoadingShell>
  );
}
