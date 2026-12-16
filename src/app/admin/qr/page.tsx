import { requireAdmin, getSettings, getSiteUrl } from '@/lib/data';
import { qrSvg } from '@/lib/qr';
import { PageTitle, btn } from '@/components/ui';
import { CopyButton } from '@/components/copy-button';
import { DownloadIcon } from '@/components/icons';

export const metadata = { title: 'QR del estudio' };

export default async function QrEstudio() {
  await requireAdmin();
  const [s, site] = await Promise.all([getSettings(), getSiteUrl()]);
  const url = `${site}/unirme`;
  const svg = await qrSvg(url);
  return (
    <div className="mx-auto max-w-md space-y-5">
      <PageTitle sub="Imprimilo y pegalo en el estudio: las clientas lo escanean y se registran solas.">QR del estudio</PageTitle>
      <div className="panel space-y-4 text-center">
        <p className="text-lg font-extrabold">{s.name}</p>
        <div className="mx-auto h-64 w-64 rounded-2xl bg-white p-2 [&>svg]:h-full [&>svg]:w-full" role="img" aria-label="Código QR de registro" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="font-bold">Escaneá y llevate tu tarjeta de fidelidad</p>
        <p className="break-all text-sm text-brown-soft">{url}</p>
      </div>
      <a href="/api/admin/qr-estudio" className={btn('primary', { full: true })}><DownloadIcon /> Descargar PDF A5</a>
      <CopyButton text={url} label="Copiar el link de registro" />
      {!process.env.NEXT_PUBLIC_SITE_URL && (
        <p className="text-xs text-brown-soft">Este QR usa el dominio desde el que estás mirando. Para fijarlo, definí <code>NEXT_PUBLIC_SITE_URL</code> en las variables de entorno.</p>
      )}
    </div>
  );
}
