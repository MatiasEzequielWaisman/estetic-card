import { Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <main className="mx-auto max-w-md space-y-4 p-6" aria-busy>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-56" />
      <Skeleton className="h-14" />
    </main>
  );
}
