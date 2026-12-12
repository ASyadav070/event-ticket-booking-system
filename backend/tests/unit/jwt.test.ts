import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt';

describe('JWT utilities (OD-04, OD-20, FR-05)', () => {
  const secret = 'test-jwt-secret-key-at-least-32-characters';
  const payload = {
    sub: '11111111-1111-1111-1111-111111111111',
    email: 'user@example.com',
    role: 'USER' as const,
  };

  it('signs a token with HS256, 15-minute expiry, and required claims', () => {
    const token = signAccessToken(payload, secret);
    const decoded = jwt.decode(token, { complete: true });

    expect(decoded).not.toBeNull();
    expect(decoded?.header.alg).toBe('HS256');

    const body = decoded?.payload as jwt.JwtPayload;
    expect(body.sub).toBe(payload.sub);
    expect(body.email).toBe(payload.email);
    expect(body.role).toBe('USER');
    expect(body.iat).toBeTypeOf('number');
    expect(body.exp).toBeTypeOf('number');
    expect((body.exp as number) - (body.iat as number)).toBe(900);
  });

  it('verifies a valid token and returns the typed payload', () => {
    const token = signAccessToken(payload, secret);
    const verified = verifyAccessToken(token, secret);

    expect(verified.sub).toBe(payload.sub);
    expect(verified.email).toBe(payload.email);
    expect(verified.role).toBe('USER');
  });

  it('rejects a token signed with a wrong secret', () => {
    const token = signAccessToken(payload, secret);
    expect(() => verifyAccessToken(token, 'wrong-secret')).toThrow();
  });

  it('rejects an expired token', () => {
    const expiredToken = jwt.sign(payload, secret, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    expect(() => verifyAccessToken(expiredToken, secret)).toThrow();
  });

  it('rejects a malformed token', () => {
    expect(() => verifyAccessToken('not.a.jwt', secret)).toThrow();
  });
});
