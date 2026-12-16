'use client';
import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { actualizarClienta, crearClienta, type FormState } from '@/app/actions/admin';
import { SubmitButton } from './submit-button';
import { Alert, Field } from './ui';

interface Defaults { full_name: string; phone: string; birthday: string; accepts_promos: boolean; email?: string }

export function EditClientForm({ profileId, defaults }: { profileId: string; defaults: Defaults }) {
  const router = useRouter();
  const [state, action] = useActionState<FormState, FormData>(actualizarClienta.bind(null, profileId), {});
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.ok && <Alert kind="ok">{state.message}</Alert>}
      {state.error && <Alert>{state.error}</Alert>}
      <Field label="Nombre y apellido" htmlFor="e_name" error={fe.full_name}><input id="e_name" name="full_name" defaultValue={defaults.full_name} className="input" required /></Field>
      <Field label="WhatsApp" htmlFor="e_phone" error={fe.phone}><input id="e_phone" name="phone" defaultValue={defaults.phone} className="input" type="tel" inputMode="tel" required /></Field>
      <Field label="Cumpleaños" htmlFor="e_bday" error={fe.birthday}><input id="e_bday" name="birthday" defaultValue={defaults.birthday} className="input" type="date" /></Field>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="promos" defaultChecked={defaults.accepts_promos} className="mt-0.5 h-6 w-6 accent-[#4A2F23]" /><span>Acepta promociones y recordatorios por WhatsApp</span></label>
      <SubmitButton pendingText="Guardando…">Guardar datos</SubmitButton>
    </form>
  );
}

export function NewClientForm() {
  const [state, action] = useActionState<FormState, FormData>(crearClienta, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      <Field label="Nombre y apellido" htmlFor="n_name" error={fe.full_name}><input id="n_name" name="full_name" className="input" required autoFocus /></Field>
      <Field label="WhatsApp" htmlFor="n_phone" hint="Con código de área, sin 0 ni 15." error={fe.phone}><input id="n_phone" name="phone" className="input" type="tel" inputMode="tel" required /></Field>
      <Field label="Email" htmlFor="n_email" hint="Con este email entra a su tarjeta (le llega un código)." error={fe.email}><input id="n_email" name="email" className="input" type="email" inputMode="email" required /></Field>
      <Field label="Cumpleaños (opcional)" htmlFor="n_bday" error={fe.birthday}><input id="n_bday" name="birthday" className="input" type="date" /></Field>
      <div className="space-y-3 rounded-2xl bg-beige/70 p-4">
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="terms" className="mt-0.5 h-6 w-6 shrink-0 accent-[#4A2F23]" /><span>La clienta aceptó los términos y la política de privacidad.</span></label>
        {fe.terms && <p role="alert" className="text-sm font-semibold text-danger">{fe.terms}</p>}
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="promos" className="mt-0.5 h-6 w-6 shrink-0 accent-[#4A2F23]" /><span>Aceptó recibir promociones por WhatsApp.</span></label>
      </div>
      <SubmitButton pendingText="Creando…">Crear clienta</SubmitButton>
    </form>
  );
}
