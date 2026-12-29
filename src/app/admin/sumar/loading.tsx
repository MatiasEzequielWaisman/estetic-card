import { LoadingShell, TitleSk } from '@/components/skeletons';
import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingShell>
      <TitleSk subtitle />
      <Skeleton className="h-12 !rounded-full" />
      <Skeleton className="h-72 !rounded-3xl" />
    </LoadingShell>
  );
}
