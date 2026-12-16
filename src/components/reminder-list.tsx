'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { registrarEnvio, guardarPlantilla } from '@/app/actions/admin';
import { waLink } from '@/lib/whatsapp/link';
import { renderTemplate } from '@/lib/message';
import { formatPhone } from '@/lib/phone';
import { Alert, Done } from './ui';
import { WhatsAppIcon, Spinner } from './icons';
import { btn } from './ui';

export interface ReminderItem {
  id: string;
  full_name: string;
  phone: string;
  days_since: number;
  last_visit: string;
  sent_at: string | null;
}

/** Con channel "link" abre WhatsApp con el mensaje escrito; con "api" lo enviaría el servidor (módulo lib/whatsapp). */
export function ReminderList({ items, template, link, studio, benefit, channel }: { items: ReminderItem[]; template: string; link: string; studio: string; benefit: string; channel: 'link' | 'api' }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const msg = (name: string) => renderTemplate(template, { nombre: name, link, beneficio: benefit, estudio: studio });

  async function mark(it: ReminderItem) {
    setBusy(it.id);
    const res = await registrarEnvio(it.id, msg(it.full_name));
    setBusy(null);
    if (!res.ok) setError(res.error);
    else start(() => router.refresh());
  }

  return (
    <div className="space-y-2">
      {error && <Alert>{error}</Alert>}
      <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-extrabold">{it.full_name}</p>
              <p className="text-sm text-brown-soft">{it.days_since} días sin venir · {formatPhone(it.phone)}</p>
            </div>
            {it.sent_at ? (
              <Done>Enviado</Done>
            ) : (
              <a
                href={waLink(it.phone, msg(it.full_name))}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void mark(it)}
                className={btn('prize', { sm: true })}
                aria-label={`Enviar recordatorio por WhatsApp a ${it.full_name}`}
              >
                {busy === it.id ? <Spinner /> : <WhatsAppIcon width={18} height={18} />} Enviar
              </a>
            )}
          </li>
        ))}
      </ul>
      {channel === 'api' && <p className="text-xs text-brown-soft">Envío automático activo.</p>}
    </div>
  );
}

export function TemplateEditor({ template, link, studio, benefit }: { template: string; link: string; studio: string; benefit: string }) {
  const [text, setText] = useState(template);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <details className="panel group">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-extrabold">
        Editar mensaje
        <span aria-hidden className="text-xl transition group-open:rotate-45">+</span>
      </summary>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          start(async () => {
            const r = await guardarPlantilla(text);
            setMsg({ ok: r.ok, text: r.ok ? (r.message ?? 'Guardado') : r.error });
          });
        }}
      >
        <label htmlFor="tpl" className="sr-only">Mensaje de recordatorio</label>
        <textarea id="tpl" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={600} className="input !min-h-[120px] py-3" />
        <p className="text-xs text-brown-soft">Variables: <code>{'{nombre}'}</code> <code>{'{link}'}</code> <code>{'{beneficio}'}</code> <code>{'{estudio}'}</code></p>
        <div className="rounded-2xl bg-beige/70 p-3 text-sm">
          <p className="mb-1 text-xs font-bold uppercase text-brown-soft">Vista previa</p>
          {renderTemplate(text, { nombre: 'María Pérez', link, beneficio: benefit, estudio: studio })}
        </div>
        {msg && <Alert kind={msg.ok ? 'ok' : 'error'}>{msg.text}</Alert>}
        <button className={btn('primary', { full: true })} disabled={pending}>{pending ? <Spinner /> : 'Guardar mensaje'}</button>
      </form>
    </details>
  );
}
