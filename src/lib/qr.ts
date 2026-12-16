import 'server-only';
import QRCode from 'qrcode';

/** QR como SVG (se incrusta en la página). */
export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#33201A', light: '#FFFFFF' } });
}
export function qrPng(text: string, width = 900): Promise<Buffer> {
  return QRCode.toBuffer(text, { type: 'png', margin: 1, width, errorCorrectionLevel: 'M', color: { dark: '#33201A', light: '#FFFFFF' } });
}
