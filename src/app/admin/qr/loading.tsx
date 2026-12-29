import { LoadingShell, TitleSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell>
      <TitleSk subtitle />
      <Skeleton className="mx-auto aspect-square w-full max-w-xs !rounded-3xl" />
      <Skeleton className="h-12 !rounded-full" />
    </LoadingShell>
  );
}
