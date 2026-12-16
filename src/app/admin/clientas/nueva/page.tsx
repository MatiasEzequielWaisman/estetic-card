import Link from 'next/link';
import { requireAdmin } from '@/lib/data';
import { PageTitle } from '@/components/ui';
import { NewClientForm } from '@/components/client-form';

export const metadata = { title: 'Nueva clienta' };

export default async function Nueva() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-md">
      <Link href="/admin/clientas" className="inline-flex min-h-[44px] items-center text-sm font-bold underline">← Clientas</Link>
      <PageTitle sub="Para quien se anota en persona. Después entra con un código a su email.">Alta manual</PageTitle>
      <NewClientForm />
    </div>
  );
}
