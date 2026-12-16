'use client';
import { useState } from 'react';
import { btn } from './ui';

export function CopyButton({ text, label = 'Copiar enlace' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={btn('ghost', { full: true })}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          window.prompt('Copiá el enlace:', text);
        }
      }}
    >
      {done ? '¡Copiado!' : label}
    </button>
  );
}
