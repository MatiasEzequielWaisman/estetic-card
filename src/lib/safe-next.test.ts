import { describe, expect, it } from 'vitest';
import { safeNext } from './safe-next';

describe('safeNext', () => {
  it('acepta rutas internas de la app', () => {
    expect(safeNext('/amigas', false)).toBe('/amigas');
    expect(safeNext('/admin/clientas', true)).toBe('/admin/clientas');
  });
  it('una clienta nunca va a /admin', () => {
    expect(safeNext('/admin', false)).toBe('/tarjeta');
  });
  it('rechaza destinos externos o raros', () => {
    expect(safeNext('//evil.com', false)).toBe('/tarjeta');
    expect(safeNext('https://evil.com', false)).toBe('/tarjeta');
    expect(safeNext('/otra-cosa', true)).toBe('/admin');
    expect(safeNext(null, true)).toBe('/admin');
  });
});
