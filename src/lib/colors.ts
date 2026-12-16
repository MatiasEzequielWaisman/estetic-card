function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
/** Mezcla `hex` con `other` (0 = hex, 1 = other). */
export function mix(hex: string, other: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(other);
  return rgbToHex(a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount);
}
export const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

/** Variables CSS derivadas de los dos colores del estudio. */
export function themeVars(primary: string, accent: string): Record<string, string> {
  const p = isHex(primary) ? primary : '#C9A25F';
  const a = isHex(accent) ? accent : '#D9A0A0';
  return {
    '--gold': p,
    '--gold-light': mix(p, '#FFFFFF', 0.55),
    '--gold-dark': mix(p, '#3A2412', 0.35),
    '--rose': a,
    '--rose-soft': mix(a, '#FFFFFF', 0.6),
    '--rose-deep': mix(a, '#4A2F23', 0.35),
  };
}
