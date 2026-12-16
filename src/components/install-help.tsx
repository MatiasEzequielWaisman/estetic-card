'use client';
import { useEffect, useState } from 'react';
import { btn } from './ui';

type BIPEvent = Event & { prompt: () => Promise<void> };

export function InstallHelp() {
  const [prompt, setPrompt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const on = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIPEvent);
    };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);
  if (installed) return null;
  return (
    <details className="panel group">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-extrabold">
        Agregá la app a tu pantalla de inicio
        <span aria-hidden className="text-xl transition group-open:rotate-45">+</span>
      </summary>
      <div className="mt-3 space-y-4 text-sm">
        {prompt && (
          <button className={btn('primary', { full: true })} onClick={() => prompt.prompt()}>
            Instalar ahora
          </button>
        )}
        <div>
          <p className="font-extrabold">iPhone (Safari)</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-brown-soft">
            <li>Abrí esta página en <strong>Safari</strong>.</li>
            <li>Tocá el botón <strong>Compartir</strong> (el cuadrado con la flecha hacia arriba).</li>
            <li>Elegí <strong>Agregar a inicio</strong> y confirmá con <strong>Agregar</strong>.</li>
          </ol>
        </div>
        <div>
          <p className="font-extrabold">Android (Chrome)</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-brown-soft">
            <li>Abrí esta página en <strong>Chrome</strong>.</li>
            <li>Tocá los <strong>tres puntitos</strong> de arriba a la derecha.</li>
            <li>Elegí <strong>Instalar app</strong> o <strong>Agregar a la pantalla principal</strong>.</li>
          </ol>
        </div>
      </div>
    </details>
  );
}
