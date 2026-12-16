'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sumarVisita, canjearPremio } from '@/app/actions/admin';
import { Alert, btn } from './ui';
import { ConfirmDialog } from './confirm-dialog';
import { GiftIcon, PlusIcon, Spinner } from './icons';

type Step = null | { kind: 'sumar' | 'canjear'; force: boolean };

export function FichaActions({ profileId, firstName, status, rewardName }: { profileId: string; firstName: string; status: 'activa' | 'completa'; rewardName: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(null);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(kind: 'sumar' | 'canjear', force: boolean) {
    setPending(true);
    try {
      const res = kind === 'sumar' ? await sumarVisita(profileId, force) : await canjearPremio(profileId, force);
      if (res.ok) {
        setStep(null);
        setMsg({ ok: true, text: res.message ?? 'Listo' });
        router.refresh();
      } else if (res.code === 'MISMO_DIA') {
        // Segunda suma el mismo día: solo con confirmación explícita.
        setStep({ kind, force: true });
      } else {
        setStep(null);
        setMsg({ ok: false, text: res.error });
      }
    } catch {
      setStep(null);
      setMsg({ ok: false, text: 'No pudimos conectarnos. Revisá tu internet y probá de nuevo.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {msg && <Alert kind={msg.ok ? 'ok' : 'error'}>{msg.text}</Alert>}
      {status === 'completa' ? (
        <button className={`${btn('prize', { full: true })} !min-h-[64px] text-lg`} onClick={() => { setMsg(null); setStep({ kind: 'canjear', force: false }); }} disabled={pending}>
          {pending ? <Spinner /> : <><GiftIcon /> Canjear {rewardName.toLowerCase()}</>}
        </button>
      ) : (
        <button className={`${btn('primary', { full: true })} !min-h-[64px] text-lg`} onClick={() => { setMsg(null); setStep({ kind: 'sumar', force: false }); }} disabled={pending}>
          {pending ? <Spinner /> : <><PlusIcon /> +1 relleno</>}
        </button>
      )}

      <ConfirmDialog
        open={step !== null}
        busy={pending}
        tone={step?.kind === 'canjear' ? 'prize' : 'primary'}
        title={
          step?.force
            ? 'Ya sumó una visita hoy'
            : step?.kind === 'canjear'
              ? `¿Canjear ${rewardName.toLowerCase()} de ${firstName}?`
              : `¿Sumar +1 relleno a ${firstName}?`
        }
        confirmLabel={step?.force ? 'Sí, sumar de todos modos' : step?.kind === 'canjear' ? 'Canjear y abrir tarjeta nueva' : 'Confirmar +1 relleno'}
        onConfirm={() => step && void run(step.kind, step.force)}
        onCancel={() => setStep(null)}
      >
        {step?.force
          ? 'Para evitar duplicados, solo se suma otra visita el mismo día si lo confirmás.'
          : step?.kind === 'canjear'
            ? 'La tarjeta actual se cierra y queda en su historial. Se abre una nueva en 0.'
            : 'Se registra con tu usuario y la fecha de hoy. Podés deshacerlo después.'}
      </ConfirmDialog>
    </div>
  );
}
