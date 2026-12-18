import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getSettings } from '@/lib/data';
import { mix, isHex } from '@/lib/colors';

export const dynamic = 'force-dynamic';

/** Ícono de la app: el logo del estudio, o la inicial sobre el degradé dorado. */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  const size = [180, 192, 512].includes(Number(raw)) ? Number(raw) : 192;
  const s = await getSettings();
  const logo = await logoSrc(s.logo_url);
  const gold = isHex(s.color_primary) ? s.color_primary : '#D9A0E2';
  const inner = Math.round(size * 0.62);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${mix(gold, '#FFFFFF', 0.55)}, ${gold} 55%, ${mix(gold, '#2B1635', 0.35)})` }}>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} width={inner} height={inner} style={{ borderRadius: '50%', objectFit: 'cover', background: '#fff' }} alt="" />
        ) : (
          <div style={{ color: '#3E2349', fontSize: Math.round(size * 0.5), fontWeight: 800, display: 'flex' }}>{s.name.trim().charAt(0).toUpperCase()}</div>
        )}
      </div>
    ),
    { width: size, height: size },
  );
}

/** Los logos de `public/` se leen del disco (Next bloquea que el ícono se descargue a sí mismo desde localhost). */
async function logoSrc(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith('/') || url.startsWith('//')) return url;
  const pub = path.resolve(process.cwd(), 'public');
  const file = path.resolve(pub, '.' + url);
  if (!file.startsWith(pub + path.sep)) return null;
  try {
    const type = file.endsWith('.png') ? 'image/png' : file.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    return `data:${type};base64,${(await readFile(file)).toString('base64')}`;
  } catch {
    return null;
  }
}
