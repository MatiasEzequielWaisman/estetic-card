import { ImageResponse } from 'next/og';
import { getSettings } from '@/lib/data';
import { mix, isHex } from '@/lib/colors';

export const dynamic = 'force-dynamic';

/** Ícono de la app: el logo del estudio, o la inicial sobre el degradé dorado. */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  const size = [180, 192, 512].includes(Number(raw)) ? Number(raw) : 192;
  const s = await getSettings();
  const gold = isHex(s.color_primary) ? s.color_primary : '#C9A25F';
  const inner = Math.round(size * 0.62);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${mix(gold, '#FFFFFF', 0.55)}, ${gold} 55%, ${mix(gold, '#3A2412', 0.35)})` }}>
        {s.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.logo_url} width={inner} height={inner} style={{ borderRadius: '50%', objectFit: 'cover', background: '#fff' }} alt="" />
        ) : (
          <div style={{ color: '#4A2F23', fontSize: Math.round(size * 0.5), fontWeight: 800, display: 'flex' }}>{s.name.trim().charAt(0).toUpperCase()}</div>
        )}
      </div>
    ),
    { width: size, height: size },
  );
}
