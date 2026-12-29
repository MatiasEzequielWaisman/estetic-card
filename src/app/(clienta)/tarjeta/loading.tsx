import { LoadingShell, TitleSk, CardSk, RowsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell className="space-y-5">
      <TitleSk />
      <CardSk className="h-[430px]" />
      <Skeleton className="h-12 !rounded-full" />
      <Skeleton className="h-24 !rounded-3xl" />
      <RowsSk rows={3} height="h-14" />
    </LoadingShell>
  );
}
