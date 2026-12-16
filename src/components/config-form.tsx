'use client';
import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { guardarConfiguracion, type FormState } from '@/app/actions/admin';
import { themeVars } from '@/lib/colors';
import { formatPhone } from '@/lib/phone';
import { SubmitButton } from './submit-button';
import { Alert, Field } from './ui';
import type { StudioSettings } from '@/lib/types';

function Section({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <fieldset className="panel space-y-4">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="text-lg">{title}</h2>
        {hint && <p className="text-sm text-brown-soft">{hint}</p>}
      </div>
      {children}
    </fieldset>
  );
}

export function ConfigForm({ s, legalDefaults }: { s: StudioSettings; legalDefaults: { terms: string; privacy: string } }) {
  const router = useRouter();
  const [state, action] = useActionState<FormState, FormData>(guardarConfiguracion, {});
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);
  const [primary, setPrimary] = useState(s.color_primary);
  const [accent, setAccent] = useState(s.color_accent);
  const fe = state.fieldErrors ?? {};
  const t = themeVars(primary, accent);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.ok && <Alert kind="ok">{state.message}</Alert>}
      {state.error && <Alert>{state.error}</Alert>}

      <Section title="Identidad del estudio">
        <Field label="Nombre del estudio" htmlFor="name" error={fe.name}>
          <input id="name" name="name" defaultValue={s.name} className="input" required />
        </Field>
        <Field label="Logo" htmlFor="logo" hint="PNG, JPG o WebP, hasta 2 MB. Cuadrado se ve mejor." error={fe.logo}>
          <div className="flex items-center gap-3">
            {s.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logo_url} alt="Logo actual" className="h-14 w-14 rounded-full bg-white object-cover" />
            )}
            <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-beige file:px-4 file:py-2 file:font-bold" />
          </div>
          {s.logo_url && (
            <label className="mt-2 flex min-h-[44px] items-center gap-2 text-sm">
              <input type="checkbox" name="quitar_logo" className="h-5 w-5 accent-[#4A2F23]" /> Quitar el logo actual
            </label>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Color principal (dorado)" htmlFor="color_primary" error={fe.color_primary}>
            <input id="color_primary" name="color_primary" type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="input !p-1.5" />
          </Field>
          <Field label="Color de acento (rosa)" htmlFor="color_accent" error={fe.color_accent}>
            <input id="color_accent" name="color_accent" type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="input !p-1.5" />
          </Field>
        </div>
        <div aria-hidden className="flex items-center gap-3 rounded-2xl p-4 text-brown-deep" style={{ background: `linear-gradient(135deg, ${t['--gold-light']}, ${t['--gold']} 55%, ${t['--gold-dark']})` }}>
          <span className="font-extrabold">Vista previa de la tarjeta</span>
          <span className="ml-auto rounded-full px-4 py-1.5 text-sm font-bold" style={{ background: t['--rose'] }}>Acento</span>
        </div>
      </Section>

      <Section title="Contacto y reservas">
        <Field label="WhatsApp del estudio" htmlFor="whatsapp" hint="Con código de área, sin 0 ni 15. Se usa para reservar si no hay link." error={fe.whatsapp}>
          <input id="whatsapp" name="whatsapp" defaultValue={formatPhone(s.whatsapp)} className="input" type="tel" inputMode="tel" />
        </Field>
        <Field label="Link de reservas (opcional)" htmlFor="booking_url" hint="Si lo dejás vacío, “Reservar relleno” abre tu WhatsApp." error={fe.booking_url}>
          <input id="booking_url" name="booking_url" defaultValue={s.booking_url ?? ''} className="input" type="url" inputMode="url" placeholder="https://" />
        </Field>
      </Section>

      <Section title="Programa de fidelidad" hint="Los cambios aplican a tarjetas nuevas; las abiertas conservan su tamaño.">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Visitas por tarjeta" htmlFor="visits_per_card" hint="Incluye la gratis (6 = 5 pagas + 1)." error={fe.visits_per_card}>
            <input id="visits_per_card" name="visits_per_card" type="number" min={3} max={20} defaultValue={s.visits_per_card} className="input" required />
          </Field>
          <Field label="Premio" htmlFor="reward_name" error={fe.reward_name}>
            <input id="reward_name" name="reward_name" defaultValue={s.reward_name} className="input" required />
          </Field>
        </div>
      </Section>

      <Section title="Recordatorios">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Días para recordar" htmlFor="reminder_days" error={fe.reminder_days}>
            <input id="reminder_days" name="reminder_days" type="number" min={1} max={365} defaultValue={s.reminder_days} className="input" required />
          </Field>
          <Field label="Beneficio" htmlFor="reminder_benefit" error={fe.reminder_benefit}>
            <input id="reminder_benefit" name="reminder_benefit" defaultValue={s.reminder_benefit} className="input" />
          </Field>
        </div>
        <Field label="Mensaje" htmlFor="reminder_template" hint="Variables: {nombre} {link} {beneficio} {estudio}" error={fe.reminder_template}>
          <textarea id="reminder_template" name="reminder_template" defaultValue={s.reminder_template} rows={4} className="input !min-h-[110px] py-3" required />
        </Field>
      </Section>

      <Section title="Textos legales" hint="Si los dejás vacíos se usa un texto base. Conviene que los revise una abogada o un abogado.">
        <Field label="Términos" htmlFor="terms_text" error={fe.terms_text}>
          <textarea id="terms_text" name="terms_text" defaultValue={s.terms_text ?? ''} placeholder={legalDefaults.terms} rows={6} className="input py-3" />
        </Field>
        <Field label="Política de privacidad" htmlFor="privacy_text" error={fe.privacy_text}>
          <textarea id="privacy_text" name="privacy_text" defaultValue={s.privacy_text ?? ''} placeholder={legalDefaults.privacy} rows={6} className="input py-3" />
        </Field>
      </Section>

      <div className="sticky bottom-24 z-10"><SubmitButton pendingText="Guardando…">Guardar configuración</SubmitButton></div>
    </form>
  );
}
