import jwt from 'jsonwebtoken';

export type UserRole = 'USER' | 'ADMIN';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

const JWT_EXPIRES_IN = '15m';

export function signAccessToken(
  payload: AccessTokenPayload,
  secret: string,
): string {
  return jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(
  token: string,
  secret: string,
): AccessTokenPayload {
  const decoded = jwt.verify(token, secret, {
    algorithms: ['HS256'],
  });

  if (
    typeof decoded === 'string' ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string' ||
    (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
  ) {
    throw new Error('Invalid token payload');
  }

  return {
    sub: decoded.sub,
    email: decoded.email,
    role: decoded.role,
  };
}
