import { describe, expect, it } from 'vitest';
import { normalizePhone, formatPhone } from './phone';
import { renderTemplate } from './message';
import { nextRefillDate, addDays, formatDayLong } from './format';
import { csvCell, toCsv } from './csv';
import { waLink } from './whatsapp/link';
import { themeVars } from './colors';

describe('normalizePhone', () => {
  it.each([
    ['11 5555-1234', '5491155551234'],
    ['011 15 5555 1234', '5491155551234'],
    ['+54 9 11 5555 1234', '5491155551234'],
    ['5491155551234', '5491155551234'],
    ['+54 11 5555 1234', '5491155551234'],
    ['0351 15 456 7890', '5493514567890'],
    ['(0223) 155-123456', '5492235123456'],
    ['  ', null],
    ['123', null],
    ['hola', null],
  ])('%s → %s', (input, out) => expect(normalizePhone(input)).toBe(out));
  it('respeta otros países con +', () => expect(normalizePhone('+598 99 123 456')).toBe('59899123456'));
  it('formatea para mostrar', () => expect(formatPhone('5491155551234')).toBe('+54 9 11 5555-1234'));
});

describe('renderTemplate', () => {
  it('reemplaza variables y usa el primer nombre', () => {
    expect(renderTemplate('¡Hola {nombre}! Reservá: {link}', { nombre: 'Ana María Pérez', link: 'https://x.y' })).toBe('¡Hola Ana! Reservá: https://x.y');
  });
  it('soporta beneficio y estudio', () => {
    expect(renderTemplate('{beneficio} en {estudio}', { nombre: 'A', link: '', beneficio: 'Limpieza gratis', estudio: 'Lash' })).toBe('Limpieza gratis en Lash');
  });
});

describe('fechas', () => {
  it('suma días sin corrimientos', () => expect(addDays('2026-12-16', 21)).toBe('2027-01-06'));
  it('próximo relleno = última visita + 21', () => expect(nextRefillDate('2026-12-01', 21, '2026-12-16')).toEqual({ date: '2026-12-22', overdue: false }));
  it('marca vencida', () => expect(nextRefillDate('2026-11-01', 21, '2026-12-16')?.overdue).toBe(true));
  it('sin visitas no sugiere fecha', () => expect(nextRefillDate(null, 21)).toBeNull());
  it('formatea en español', () => expect(formatDayLong('2026-12-22')).toBe('martes, 22 de diciembre'));
});

describe('csv', () => {
  it('escapa comillas y comas', () => expect(csvCell('a, "b"')).toBe('"a, ""b"""'));
  it('neutraliza fórmulas', () => expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`));
  it('incluye BOM', () => expect(toCsv([['a']]).startsWith('﻿')).toBe(true));
});

describe('whatsapp / colores', () => {
  it('arma el enlace con el mensaje codificado', () => expect(waLink('5491155551234', 'Hola ñandú')).toBe('https://wa.me/5491155551234?text=Hola%20%C3%B1and%C3%BA'));
  it('sin teléfono usa selector de contactos', () => expect(waLink(null, 'x')).toBe('https://wa.me/?text=x'));
  it('deriva variables de tema', () => expect(themeVars('#C9A25F', '#D9A0A0')['--gold']).toBe('#C9A25F'));
});
