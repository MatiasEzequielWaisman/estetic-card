'use client';

import { useFormStatus } from 'react-dom';
import { entrarConGoogle } from '@/app/actions/auth';

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.5 7l7.3 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.6 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-ghost w-full gap-3">
      <GoogleG />
      {pending ? 'Abriendo Google…' : 'Continuar con Google'}
    </button>
  );
}

/** Botón de Google + separador. `intro` explica qué pasa después en el registro. */
export function GoogleButton({ refCode, next, intro }: { refCode?: string; next?: string; intro?: string }) {
  return (
    <div className="mb-6 space-y-3">
      <form action={entrarConGoogle}>
        {refCode && <input type="hidden" name="ref" value={refCode} />}
        {next && <input type="hidden" name="next" value={next} />}
        <Btn />
      </form>
      {intro && <p className="text-center text-sm text-brown-soft">{intro}</p>}
      <div className="flex items-center gap-3 text-sm text-brown-soft" aria-hidden>
        <span className="h-px flex-1 bg-sand" />
        o con tu email
        <span className="h-px flex-1 bg-sand" />
      </div>
    </div>
  );
}
