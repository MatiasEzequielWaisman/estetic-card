import { PageTitle } from '@/components/ui';
import { SumarTabs } from '@/components/sumar-tabs';

export const metadata = { title: 'Sumar relleno' };

export default function Sumar() {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle sub="Escaneá el QR de la tarjeta o buscala por nombre o teléfono.">Sumar relleno</PageTitle>
      <SumarTabs />
    </div>
  );
}
