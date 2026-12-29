import { describe, expect, it } from 'vitest';
import { redirectTo } from './redirect';

describe('redirectTo', () => {
  it('redirige con una ruta relativa, sin dominio', () => {
    const r = redirectTo('/sign-in?error=link_expired');
    expect(r.status).toBe(307);
    expect(r.headers.get('location')).toBe('/sign-in?error=link_expired');
  });
});
