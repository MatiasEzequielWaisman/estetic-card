/**
 * Normaliza un WhatsApp argentino al formato internacional que usa wa.me: 549 + área + número.
 * Acepta "11 5555-1234", "011 15 5555 1234", "+54 9 11 5555 1234", "5491155551234".
 * Un número con "+" y otro código de país se respeta tal cual.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const plus = raw.startsWith('+');
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (!d) return null;

  if (plus && !d.startsWith('54')) return d.length >= 10 && d.length <= 15 ? d : null;

  if (d.startsWith('54')) d = d.slice(2);
  if (d.startsWith('9') && d.length === 11) d = d.slice(1);
  if (d.startsWith('0')) d = d.slice(1);
  // Quita el "15" de celular que va después del código de área (2 a 4 dígitos).
  if (d.length === 12) {
    for (const area of [2, 3, 4]) {
      if (d.slice(area, area + 2) === '15') {
        const sin15 = d.slice(0, area) + d.slice(area + 2);
        if (sin15.length === 10) {
          d = sin15;
          break;
        }
      }
    }
  }
  if (d.length !== 10) return null;
  return '549' + d;
}

/** Para mostrar: +54 9 11 5555-1234 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (/^549\d{10}$/.test(phone)) {
    const n = phone.slice(3);
    const area = n.startsWith('11') ? 2 : n.startsWith('2') || n.startsWith('3') ? 4 : 3;
    const rest = n.slice(area);
    return `+54 9 ${n.slice(0, area)} ${rest.slice(0, rest.length - 4)}-${rest.slice(-4)}`;
  }
  return '+' + phone;
}

/** Dígitos para buscar por teléfono parcial. */
export function phoneDigits(input: string): string {
  return input.replace(/\D/g, '');
}
