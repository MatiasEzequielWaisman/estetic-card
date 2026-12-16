'use client';
import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { guardarPerfil, type PerfilState } from '@/app/actions/clienta';
import { SubmitButton } from './submit-button';
import { Alert, Field } from './ui';

export function ProfileForm({ defaults }: { defaults: { full_name: string; phone: string; birthday: string; accepts_promos: boolean } }) {
  const router = useRouter();
  const [state, action] = useActionState<PerfilState, FormData>(guardarPerfil, {});
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.ok && <Alert kind="ok">Guardamos tus datos.</Alert>}
      {state.error && <Alert>{state.error}</Alert>}
      <Field label="Nombre y apellido" htmlFor="full_name" error={fe.full_name}>
        <input id="full_name" name="full_name" defaultValue={defaults.full_name} className="input" autoComplete="name" required />
      </Field>
      <Field label="WhatsApp" htmlFor="phone" error={fe.phone} hint="Con código de área, sin 0 ni 15.">
        <input id="phone" name="phone" defaultValue={defaults.phone} className="input" type="tel" inputMode="tel" autoComplete="tel" required />
      </Field>
      <Field label="Cumpleaños" htmlFor="birthday" error={fe.birthday}>
        <input id="birthday" name="birthday" defaultValue={defaults.birthday} className="input" type="date" autoComplete="bday" />
      </Field>
      <label className="flex items-start gap-3 rounded-2xl bg-beige/70 p-4 text-sm">
        <input type="checkbox" name="promos" defaultChecked={defaults.accepts_promos} className="mt-0.5 h-6 w-6 shrink-0 accent-[#4A2F23]" />
        <span>Quiero recibir promociones y recordatorios por WhatsApp.</span>
      </label>
      <SubmitButton pendingText="Guardando…">Guardar cambios</SubmitButton>
    </form>
  );
}
