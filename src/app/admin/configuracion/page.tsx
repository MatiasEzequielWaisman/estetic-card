import { requireAdmin, getSettings } from '@/lib/data';
import { defaultPrivacy, defaultTerms } from '@/lib/legal';
import { PageTitle } from '@/components/ui';
import { ConfigForm } from '@/components/config-form';

export const metadata = { title: 'Configuración' };

export default async function Configuracion() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-xl">
      <PageTitle sub="Todo lo del estudio se cambia desde acá.">Configuración</PageTitle>
      <ConfigForm s={s} legalDefaults={{ terms: defaultTerms(s).slice(0, 160) + '…', privacy: defaultPrivacy(s).slice(0, 160) + '…' }} />
    </div>
  );
}
