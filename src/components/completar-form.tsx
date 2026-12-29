'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { completarPerfil, type CompletarState } from '@/app/actions/auth';
import { SubmitButton } from './submit-button';
import { Alert, Field } from './ui';

export function CompletarForm() {
  const [state, action] = useActionState(completarPerfil, {} as CompletarState);
  const fe = state.fieldErrors ?? {};
  const v = state.values;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      <Field label="WhatsApp" htmlFor="phone" hint="Con código de área, sin 0 ni 15. Ej: 11 5555-1234" error={fe.phone}>
        <input id="phone" name="phone" defaultValue={v?.phone} className="input" type="tel" inputMode="tel" autoComplete="tel" required autoFocus aria-invalid={Boolean(fe.phone)} aria-describedby={fe.phone ? 'phone-error' : undefined} />
      </Field>
      <Field label="Cumpleaños (opcional)" htmlFor="birthday" error={fe.birthday}>
        <input id="birthday" name="birthday" defaultValue={v?.birthday} className="input" type="date" autoComplete="bday" />
      </Field>
      <div className="space-y-3 rounded-2xl bg-beige/70 p-4">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="terms" className="mt-0.5 h-6 w-6 shrink-0 accent-[#3E2349]" required />
          <span>
            Acepto los <Link href="/terminos" target="_blank" className="font-bold underline">términos</Link> y la{' '}
            <Link href="/privacidad" target="_blank" className="font-bold underline">política de privacidad</Link>.
          </span>
        </label>
        {fe.terms && <p role="alert" className="text-sm font-semibold text-danger">{fe.terms}</p>}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="promos" defaultChecked={v?.promos} className="mt-0.5 h-6 w-6 shrink-0 accent-[#3E2349]" />
          <span>Quiero recibir promociones y recordatorios por WhatsApp (opcional).</span>
        </label>
      </div>
      <SubmitButton pendingText="Guardando…">Crear mi tarjeta</SubmitButton>
    </form>
  );
}
