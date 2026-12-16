'use client';
import { btn } from '@/components/ui';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl">Uy, algo salió mal</h1>
      <p className="text-brown-soft">No pudimos cargar esta pantalla. Probá de nuevo.</p>
      <button onClick={reset} className={btn('primary')}>
        Reintentar
      </button>
    </main>
  );
}
