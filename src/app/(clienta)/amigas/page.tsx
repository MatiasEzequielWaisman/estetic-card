import { requireProfile, getSettings, getSiteUrl } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';
import { waLink } from '@/lib/whatsapp/link';
import { formatDayFromTs } from '@/lib/format';
import { Badge, EmptyState, PageTitle, btn } from '@/components/ui';
import { CopyButton } from '@/components/copy-button';
import { ShareIcon } from '@/components/icons';

export const metadata = { title: 'Amigas' };

interface Rec {
  first_name: string;
  status: 'pendiente' | 'visita_sumada' | 'en_espera';
  created_at: string;
}

export default async function Amigas() {
  const profile = await requireProfile();
  const [s, site, supabase] = await Promise.all([getSettings(), getSiteUrl(), createClient()]);
  const { data } = await supabase.rpc('mis_recomendaciones');
  const recs = (data ?? []) as Rec[];
  const url = `${site}/r/${profile.referral_code}`;
  const msg = `¡Hola! Te recomiendo ${s.name}. Registrate con mi enlace y llevate tu tarjeta de fidelidad: ${url}`;

  return (
    <div className="space-y-5">
      <PageTitle sub="Cuando tu amiga completa su primera visita, tu tarjeta suma una visita extra. Una vez por amiga.">Recomendá a una amiga</PageTitle>
      <section className="panel space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-brown-soft">Tu enlace</p>
        <p className="break-all rounded-2xl bg-beige px-4 py-3 text-sm font-bold">{url}</p>
        <a href={waLink(null, msg)} target="_blank" rel="noopener noreferrer" className={btn('rose', { full: true })}>
          <ShareIcon width={20} height={20} /> Compartir por WhatsApp
        </a>
        <CopyButton text={url} />
      </section>

      <section aria-labelledby="amigas">
        <h2 id="amigas" className="mb-3 text-lg">Tus amigas</h2>
        {recs.length === 0 ? (
          <EmptyState title="Todavía no hay amigas">Compartí tu enlace y acá vas a ver cuándo se suman.</EmptyState>
        ) : (
          <ul className="divide-y divide-sand/70 rounded-3xl border border-sand/70 bg-white/70">
            {recs.map((r, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-soft font-extrabold text-rose-deep">{r.first_name.charAt(0).toUpperCase()}</span>
                <div className="flex-1">
                  <p className="font-extrabold">{r.first_name}</p>
                  <p className="text-xs text-brown-soft">Se registró el {formatDayFromTs(r.created_at)}</p>
                  {r.status === 'en_espera' && <p className="text-xs font-semibold text-prize">Se aplica en tu próxima tarjeta</p>}
                </div>
                {r.status === 'pendiente' ? <Badge tone="beige">Pendiente</Badge> : <Badge tone="prize">Visita sumada</Badge>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
