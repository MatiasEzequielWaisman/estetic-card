import Link from 'next/link';
import { btn } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl">No encontramos esa página</h1>
      <Link href="/" className={btn('primary')}>
        Volver al inicio
      </Link>
    </main>
  );
}
