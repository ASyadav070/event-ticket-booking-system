import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import {
  hasTestDatabase,
  getTestPrisma,
  resetDatabase,
  disconnectDatabase,
} from '../setup';
import { createApp } from '../../src/app';
import { hashPassword } from '../../src/utils/password';

const testJwtSecret = 'integration-test-jwt-secret-min-32-chars';

describe.skipIf(!hasTestDatabase)(
  'Auth API Integration (/api/auth/register, /api/auth/login)',
  () => {
    let app: ReturnType<typeof createApp>;

    beforeAll(async () => {
      const prisma = getTestPrisma();
      await prisma.$connect();
      app = createApp({
        prismaClient: prisma,
        jwtSecret: testJwtSecret,
        enableAuthRateLimit: false,
      });
    });

    beforeEach(async () => {
      await resetDatabase();
    });

    afterAll(async () => {
      await disconnectDatabase();
    });

    describe('POST /api/auth/register', () => {
      it('registers a new USER, returns 201 with user only (no token), and hashes password', async () => {
        const res = await request(app).post('/api/auth/register').send({
          email: 'NewUser@Example.com',
          password: 'ValidPassword1!',
        });

        expect(res.status).toBe(201);
        expect(res.body).toEqual({
          user: {
            id: expect.any(String),
            email: 'newuser@example.com',
            role: 'USER',
          },
        });
        expect(res.body.token).toBeUndefined();
        expect(res.body.user.passwordHash).toBeUndefined();

        const dbUser = await getTestPrisma().user.findUnique({
          where: { email: 'newuser@example.com' },
        });
        expect(dbUser).not.toBeNull();
        expect(dbUser?.role).toBe('USER');
        expect(dbUser?.passwordHash).not.toBe('ValidPassword1!');
      });

      it('ignores any client-supplied role and always assigns USER (OD-01)', async () => {
        const res = await request(app).post('/api/auth/register').send({
          email: 'sneaky@example.com',
          password: 'ValidPassword1!',
          role: 'ADMIN',
        });

        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('USER');
      });

      it('rejects weak password with 400 VALIDATION_ERROR (OD-03)', async () => {
        const res = await request(app).post('/api/auth/register').send({
          email: 'weak@example.com',
          password: 'password',
        });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      });

      it('rejects duplicate email registration with 409 (EC-22)', async () => {
        await request(app).post('/api/auth/register').send({
          email: 'dup@example.com',
          password: 'ValidPassword1!',
        });

        const res = await request(app).post('/api/auth/register').send({
          email: 'DUP@example.com',
          password: 'ValidPassword1!',
        });

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBeDefined();
      });
    });

    describe('POST /api/auth/login', () => {
      it('returns 200 with user and 15-minute HS256 JWT containing sub, email, role', async () => {
        const passwordHash = await hashPassword('AdminPass123!');
        const created = await getTestPrisma().user.create({
          data: {
            email: 'admin@example.com',
            passwordHash,
            role: 'ADMIN',
          },
        });

        const res = await request(app).post('/api/auth/login').send({
          email: 'Admin@Example.com',
          password: 'AdminPass123!',
        });

        expect(res.status).toBe(200);
        expect(res.body.user).toEqual({
          id: created.id,
          email: 'admin@example.com',
          role: 'ADMIN',
        });
        expect(res.body.user.passwordHash).toBeUndefined();
        expect(typeof res.body.token).toBe('string');

        const decoded = jwt.verify(res.body.token, testJwtSecret, {
          algorithms: ['HS256'],
        }) as jwt.JwtPayload;
        expect(decoded.sub).toBe(created.id);
        expect(decoded.email).toBe('admin@example.com');
        expect(decoded.role).toBe('ADMIN');
        expect((decoded.exp as number) - (decoded.iat as number)).toBe(900);
      });

      it('returns identical generic 401 UNAUTHORIZED for non-existent email and wrong password (EC-23)', async () => {
        const passwordHash = await hashPassword('ValidPassword1!');
        await getTestPrisma().user.create({
          data: {
            email: 'user@example.com',
            passwordHash,
            role: 'USER',
          },
        });

        const missingRes = await request(app).post('/api/auth/login').send({
          email: 'nobody@example.com',
          password: 'ValidPassword1!',
        });

        const wrongPassRes = await request(app).post('/api/auth/login').send({
          email: 'user@example.com',
          password: 'WrongPassword1!',
        });

        expect(missingRes.status).toBe(401);
        expect(wrongPassRes.status).toBe(401);
        expect(missingRes.body).toEqual({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid email or password',
          },
        });
        expect(wrongPassRes.body).toEqual(missingRes.body);
      });
    });

    describe('Auth rate limiting (security-design.md §4)', () => {
      it('returns 429 after 5 requests per minute per IP when enabled', async () => {
        const rateLimitedApp = createApp({
          prismaClient: getTestPrisma(),
          jwtSecret: testJwtSecret,
          enableAuthRateLimit: true,
        });

        for (let i = 0; i < 5; i++) {
          const res = await request(rateLimitedApp).post('/api/auth/login').send({
            email: 'nobody@example.com',
            password: 'ValidPassword1!',
          });
          expect(res.status).toBe(401);
        }

        const blockedRes = await request(rateLimitedApp)
          .post('/api/auth/login')
          .send({
            email: 'nobody@example.com',
            password: 'ValidPassword1!',
          });

        expect(blockedRes.status).toBe(429);
        expect(blockedRes.body.error).toBeDefined();
      });
    });
  },
);
