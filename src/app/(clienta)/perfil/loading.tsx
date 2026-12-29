import { LoadingShell, TitleSk, FieldsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <TitleSk subtitle />
      <FieldsSk n={3} />
      <Skeleton className="h-16 !rounded-2xl" />
      <Skeleton className="h-12 !rounded-full" />
    </LoadingShell>
  );
}
