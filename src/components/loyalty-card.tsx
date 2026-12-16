'use client';

import { useEffect, useState } from 'react';
import { CheckIcon, LashIcon } from './icons';

interface Props {
  studioName: string;
  logoUrl: string | null;
  holder: string;
  count: number;
  required: number;
  status: 'activa' | 'completa' | 'canjeada';
  rewardName: string;
  qrSvg?: string;
  cardId: string;
}

/** La tarjeta: contador, círculos (el último es el premio) y QR personal. */
export function LoyaltyCard({ studioName, logoUrl, holder, count, required, status, rewardName, qrSvg, cardId }: Props) {
  // Solo se anima lo que se llenó desde la última vez que la clienta miró su tarjeta.
  const [seen, setSeen] = useState<number | null>(null);
  useEffect(() => {
    const key = `lc:${cardId}`;
    const prev = Number(localStorage.getItem(key) ?? 0);
    setSeen(Number.isFinite(prev) ? prev : 0);
    localStorage.setItem(key, String(count));
  }, [cardId, count]);

  const prizeReady = status === 'completa';
  const prizeDone = status === 'canjeada';
  const paid = required - 1;

  return (
    <section aria-label={`Tarjeta de fidelidad: ${count} de ${required}`} className="gold-card gold-sheen relative overflow-hidden rounded-[28px] p-5 text-brown-deep shadow-card">
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full bg-white object-cover" />
            ) : (
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brown-deep font-extrabold text-gold-light">
                {studioName.trim().charAt(0).toUpperCase()}
              </span>
            )}
            <span className="truncate text-lg font-extrabold">{studioName}</span>
          </div>
        </div>

        <p className="mt-5 text-sm font-extrabold uppercase tracking-[.18em] opacity-80">Rellenos</p>
        <p className="text-5xl font-extrabold leading-none tracking-tight" aria-hidden>
          {count}/{required}
        </p>

        <ol className="mt-5 grid grid-cols-3 gap-3" aria-hidden>
          {Array.from({ length: required }, (_, i) => {
            const isPrize = i === required - 1;
            const filled = isPrize ? prizeDone : i < Math.min(count, paid);
            const fresh = seen !== null && filled && !isPrize && i >= seen;
            const delay = fresh ? { animationDelay: `${(i - seen) * 140}ms` } : undefined;
            if (isPrize) {
              return (
                <li key={i} className="flex justify-center">
                  <span
                    className={`flex aspect-square w-full max-w-[84px] flex-col items-center justify-center rounded-full border-2 text-[11px] font-extrabold tracking-wider ${
                      prizeDone
                        ? 'border-prize bg-prize text-white'
                        : prizeReady
                          ? 'animate-ring border-prize bg-prize text-white'
                          : 'border-prize/70 bg-prize-soft/80 text-prize'
                    }`}
                  >
                    {prizeDone ? <CheckIcon width={22} height={22} /> : <GiftMini />}
                    GRATIS
                  </span>
                </li>
              );
            }
            return (
              <li key={i} className="flex justify-center">
                <span
                  style={delay}
                  className={`flex aspect-square w-full max-w-[84px] items-center justify-center rounded-full border-2 ${
                    filled ? `border-brown-deep bg-brown-deep text-gold-light ${fresh ? 'animate-pop' : ''}` : 'border-dashed border-brown-deep/40 bg-white/30 text-brown-deep/50'
                  }`}
                >
                  {filled ? <LashIcon width={34} height={34} /> : <span className="text-lg font-extrabold">{i + 1}</span>}
                </span>
              </li>
            );
          })}
        </ol>

        {prizeReady && (
          <p role="status" className="mt-5 rounded-2xl bg-prize px-4 py-3 text-center text-lg font-extrabold text-white animate-rise">
            ¡Tu próximo relleno es gratis!
            <span className="block text-sm font-semibold opacity-90">{rewardName}</span>
          </p>
        )}

        {qrSvg && (
          <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white/85 p-3">
            <div className="h-24 w-24 shrink-0 [&>svg]:h-full [&>svg]:w-full" role="img" aria-label="Tu código QR personal" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <div className="min-w-0 text-brown-deep">
              <p className="truncate font-extrabold">{holder}</p>
              <p className="text-xs font-semibold opacity-80">Mostrá este código en cada visita para sumar tu relleno.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function GiftMini() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8c-2.500 0-4.500-1-4.500-2.700S9 2.500 10.500 3.500 12 8 12 8zm0 0c2.500 0 4.500-1 4.500-2.700S15 2.500 13.500 3.500 12 8 12 8z" />
    </svg>
  );
}
