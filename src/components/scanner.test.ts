import { describe, expect, it } from 'vitest';
import { tokenFromQr } from './scanner';

const T = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

describe('tokenFromQr', () => {
  it('acepta URL completa', () => expect(tokenFromQr(`https://app.com/admin/c/${T}`)).toBe(T));
  it('acepta token pelado y mayúsculas', () => expect(tokenFromQr(` ${T.toUpperCase()} `)).toBe(T));
  it('acepta query o barra final', () => expect(tokenFromQr(`https://x.com/admin/c/${T}/?a=1`)).toBe(T));
  it('rechaza basura', () => {
    expect(tokenFromQr('hola')).toBeNull();
    expect(tokenFromQr('https://x.com/admin/c/123')).toBeNull();
    expect(tokenFromQr('')).toBeNull();
  });
});
