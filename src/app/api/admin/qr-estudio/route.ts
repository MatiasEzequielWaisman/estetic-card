import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getCurrentProfile, getSettings, getSiteUrl } from '@/lib/data';
import { qrPng } from '@/lib/qr';

export const dynamic = 'force-dynamic';

const A5: [number, number] = [419.53, 595.28]; // 148 × 210 mm en puntos
const BROWN = rgb(0.29, 0.184, 0.137);
const GOLD = rgb(0.788, 0.635, 0.373);

// Helvetica (WinAnsi) no dibuja emojis ni símbolos raros: se filtran.
const clean = (t: string) => t.replace(/[^ -~¡-ÿ]/g, '');

export async function GET() {
  const me = await getCurrentProfile();
  if (!me || me.role !== 'admin') return new NextResponse('No autorizada', { status: 403 });
  const [s, site] = await Promise.all([getSettings(), getSiteUrl()]);
  const url = `${site}/unirme`;

  const pdf = await PDFDocument.create();
  const page = pdf.addPage(A5);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const [w, h] = A5;

  page.drawRectangle({ x: 0, y: 0, width: w, height: h, color: rgb(0.984, 0.965, 0.933) });
  page.drawRectangle({ x: 0, y: h - 14, width: w, height: 14, color: GOLD });
  page.drawRectangle({ x: 0, y: 0, width: w, height: 14, color: GOLD });

  const center = (text: string, y: number, size: number, font = bold, color = BROWN) => {
    const t = clean(text);
    page.drawText(t, { x: (w - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color });
  };
  const wrap = (text: string, size: number, font: typeof bold, max: number) => {
    const words = clean(text).split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > max && line) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  };

  let y = h - 70;
  if (s.logo_url) {
    try {
      const res = await fetch(s.logo_url);
      const type = res.headers.get('content-type') ?? '';
      const buf = new Uint8Array(await res.arrayBuffer());
      const img = type.includes('png') ? await pdf.embedPng(buf) : type.includes('jpeg') || type.includes('jpg') ? await pdf.embedJpg(buf) : null;
      if (img) {
        const size = 64;
        page.drawImage(img, { x: (w - size) / 2, y: y - size + 14, width: size, height: size });
        y -= size + 8;
      }
    } catch { /* sin logo en el PDF */ }
  }
  for (const line of wrap(s.name, 26, bold, w - 80)) {
    center(line, y - 10, 26);
    y -= 30;
  }

  const qrSize = 250;
  const qr = await pdf.embedPng(await qrPng(url));
  const qy = y - qrSize - 10;
  page.drawRectangle({ x: (w - qrSize) / 2 - 12, y: qy - 12, width: qrSize + 24, height: qrSize + 24, color: rgb(1, 1, 1), borderColor: GOLD, borderWidth: 2 });
  page.drawImage(qr, { x: (w - qrSize) / 2, y: qy, width: qrSize, height: qrSize });

  let ty = qy - 52;
  for (const line of wrap('Escaneá y llevate tu tarjeta de fidelidad', 21, bold, w - 90)) {
    center(line, ty, 21);
    ty -= 26;
  }
  center(`Sumá un relleno en cada visita y el ${s.visits_per_card}.º es gratis`, ty - 6, 11, regular);
  center(url.replace(/^https?:\/\//, ''), 34, 10, regular, rgb(0.48, 0.35, 0.29));

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="qr-estudio-A5.pdf"', 'Cache-Control': 'no-store' },
  });
}
