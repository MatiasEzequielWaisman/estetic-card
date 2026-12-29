import { LoadingShell, TitleSk, FieldsSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <TitleSk subtitle />
      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-14 shrink-0 !rounded-full" />
        <Skeleton className="h-11 flex-1 !rounded-full" />
      </div>
      <FieldsSk n={5} />
      <Skeleton className="h-12 !rounded-full" />
    </LoadingShell>
  );
}
