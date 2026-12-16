'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, btn } from './ui';
import { ScanIcon } from './icons';

/** Acepta el QR como URL (…/admin/c/TOKEN) o como token pelado. */
export function tokenFromQr(data: string): string | null {
  const last = data.trim().split(/[/?#]/).filter(Boolean).pop() ?? '';
  return /^[0-9a-f]{32}$/i.test(last) ? last.toLowerCase() : null;
}

export function Scanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active || !video.current) return;
    let scanner: import('qr-scanner').default | null = null;
    let cancelled = false;
    let handled = false;
    (async () => {
      try {
        const QrScanner = (await import('qr-scanner')).default;
        if (cancelled || !video.current) return;
        scanner = new QrScanner(
          video.current,
          (res) => {
            if (handled) return;
            const token = tokenFromQr(res.data);
            if (!token) {
              setError('Ese QR no es de una clienta de este estudio.');
              return;
            }
            handled = true;
            scanner?.stop();
            router.push(`/admin/c/${token}`);
          },
          { preferredCamera: 'environment', highlightScanRegion: true, highlightCodeOutline: true, maxScansPerSecond: 8, returnDetailedScanResult: true },
        );
        await scanner.start();
      } catch {
        setError('No pudimos usar la cámara. Dale permiso en el navegador o buscá a la clienta por nombre o teléfono.');
        setActive(false);
      }
    })();
    return () => {
      cancelled = true;
      scanner?.stop();
      scanner?.destroy();
    };
  }, [active, router]);

  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      {active ? (
        <div className="overflow-hidden rounded-3xl bg-brown-deep shadow-soft">
          <video ref={video} className="aspect-square w-full object-cover" playsInline muted />
        </div>
      ) : (
        <button type="button" onClick={() => { setError(null); setActive(true); }} className="flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-sand bg-white/50 p-10 text-center">
          <span className="gold-card flex h-20 w-20 items-center justify-center rounded-full text-brown-deep"><ScanIcon width={40} height={40} /></span>
          <span className="text-lg font-extrabold">Activar la cámara</span>
          <span className="text-sm text-brown-soft">Apuntá al QR de la tarjeta de la clienta</span>
        </button>
      )}
      {active && (
        <button type="button" className={btn('ghost', { full: true })} onClick={() => setActive(false)}>
          Cerrar cámara
        </button>
      )}
    </div>
  );
}
