import { LoadingShell, TitleSk, FieldsSk } from '@/components/skeletons';

export default function Loading() {
  return (
    <LoadingShell className="space-y-6">
      <TitleSk />
      <FieldsSk n={4} />
    </LoadingShell>
  );
}
