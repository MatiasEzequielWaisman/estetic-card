'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { registrar, pedirCodigo, verificarCodigo, reenviarCodigo, type AuthState } from '@/app/actions/auth';
import { SubmitButton } from './submit-button';
import { Alert, Field } from './ui';

const empty: AuthState = { step: 'form' };

function CodeStep({ email, existing, next, onBack }: { email: string; existing?: boolean; next?: string; onBack: () => void }) {
  const [state, action] = useActionState(verificarCodigo, { step: 'code', email } as AuthState);
  const [cool, setCool] = useState(30);
  const [resent, setResent] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (cool <= 0) return;
    const t = setTimeout(() => setCool((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  async function resend() {
    setResent(null);
    const r = await reenviarCodigo(email);
    setResent(r.ok ? 'Te mandamos un código nuevo.' : (r.error ?? 'No pudimos reenviarlo.'));
    if (r.ok) setCool(30);
  }

  return (
    <form ref={formRef} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="email" value={email} />
      {next && <input type="hidden" name="next" value={next} />}
      <div className="text-center">
        <h2 className="text-xl">Revisá tu email</h2>
        <p className="mt-1 text-sm text-brown-soft">
          {existing ? 'Ya tenías cuenta. ' : ''}Te enviamos un código de 6 números a <strong className="text-brown">{email}</strong>. Si no aparece, mirá en spam.
        </p>
      </div>
      <Field label="Código de 6 números" htmlFor="token" error={state.error}>
        <input
          id="token"
          name="token"
          className="input text-center text-3xl font-extrabold tracking-[.5em]"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          autoFocus
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? 'token-error' : undefined}
          onChange={(e) => {
            e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '');
            if (e.currentTarget.value.length === 6) formRef.current?.requestSubmit();
          }}
        />
      </Field>
      <SubmitButton pendingText="Verificando…">Entrar</SubmitButton>
      <div className="flex flex-col items-center gap-1 text-sm">
        <button type="button" onClick={resend} disabled={cool > 0} className="min-h-[44px] font-bold underline disabled:no-underline disabled:opacity-60">
          {cool > 0 ? `Pedir otro código (${cool}s)` : 'Pedir otro código'}
        </button>
        {resent && <p role="status" className="text-brown-soft">{resent}</p>}
        <button type="button" onClick={onBack} className="min-h-[44px] text-brown-soft underline">
          Usar otro email
        </button>
      </div>
    </form>
  );
}

export function RegistroForm({ refCode, next }: { refCode?: string; next?: string }) {
  const [state, action] = useActionState(registrar, empty);
  const [editing, setEditing] = useState(false);
  useEffect(() => setEditing(false), [state]);
  const fe = state.fieldErrors ?? {};

  if (state.step === 'code' && state.email && !editing) {
    return <CodeStep email={state.email} existing={state.existing} next={next} onBack={() => setEditing(true)} />;
  }
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      {refCode && <input type="hidden" name="ref" value={refCode} />}
      <Field label="Nombre y apellido" htmlFor="full_name" error={fe.full_name}>
        <input id="full_name" name="full_name" className="input" autoComplete="name" required aria-invalid={Boolean(fe.full_name)} aria-describedby={fe.full_name ? 'full_name-error' : undefined} />
      </Field>
      <Field label="WhatsApp" htmlFor="phone" hint="Con código de área, sin 0 ni 15. Ej: 11 5555-1234" error={fe.phone}>
        <input id="phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={Boolean(fe.phone)} aria-describedby={fe.phone ? 'phone-error' : undefined} />
      </Field>
      <Field label="Email" htmlFor="email" hint="Ahí te mandamos el código para entrar." error={fe.email}>
        <input id="email" name="email" className="input" type="email" inputMode="email" autoComplete="email" required aria-invalid={Boolean(fe.email)} aria-describedby={fe.email ? 'email-error' : undefined} />
      </Field>
      <Field label="Cumpleaños (opcional)" htmlFor="birthday" error={fe.birthday}>
        <input id="birthday" name="birthday" className="input" type="date" autoComplete="bday" />
      </Field>
      <div className="space-y-3 rounded-2xl bg-beige/70 p-4">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="terms" className="mt-0.5 h-6 w-6 shrink-0 accent-[#3E2349]" required />
          <span>
            Acepto los{' '}
            <Link href="/terminos" target="_blank" className="font-bold underline">términos</Link> y la{' '}
            <Link href="/privacidad" target="_blank" className="font-bold underline">política de privacidad</Link>.
          </span>
        </label>
        {fe.terms && <p role="alert" className="text-sm font-semibold text-danger">{fe.terms}</p>}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="promos" className="mt-0.5 h-6 w-6 shrink-0 accent-[#3E2349]" />
          <span>Quiero recibir promociones y recordatorios por WhatsApp (opcional).</span>
        </label>
      </div>
      <SubmitButton pendingText="Enviando código…">Recibir mi código</SubmitButton>
      <p className="text-center text-sm text-brown-soft">
        ¿Ya tenés tarjeta? <Link href="/ingresar" className="font-bold underline">Ingresá acá</Link>
      </p>
    </form>
  );
}

export function IngresarForm({ next }: { next?: string }) {
  const [state, action] = useActionState(pedirCodigo, empty);
  const [editing, setEditing] = useState(false);
  useEffect(() => setEditing(false), [state]);

  if (state.step === 'code' && state.email && !editing) {
    return <CodeStep email={state.email} next={next} onBack={() => setEditing(true)} />;
  }
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert>{state.error} <Link href="/unirme" className="underline">Registrate acá</Link></Alert>}
      <Field label="Tu email" htmlFor="email" hint="Te mandamos un código de 6 números. Sin contraseñas." error={state.fieldErrors?.email}>
        <input id="email" name="email" className="input" type="email" inputMode="email" autoComplete="email" required autoFocus />
      </Field>
      <SubmitButton pendingText="Enviando código…">Recibir mi código</SubmitButton>
      <p className="text-center text-sm text-brown-soft">
        ¿Todavía no tenés tarjeta? <Link href="/unirme" className="font-bold underline">Unite acá</Link>
      </p>
    </form>
  );
}
