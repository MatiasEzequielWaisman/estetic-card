import { LoadingShell, TitleSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <TitleSk subtitle />
      <Skeleton className="h-6 w-40 !rounded-lg" />
      <RowsSk rows={4} />
      <Skeleton className="h-14 !rounded-2xl" />
    </LoadingShell>
  );
}
