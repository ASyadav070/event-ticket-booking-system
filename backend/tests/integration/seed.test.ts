import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import {
  hasTestDatabase,
  getTestPrisma,
  resetDatabase,
  disconnectDatabase,
} from '../setup';
import { seedAdmin } from '../../seed/admin';
import { comparePassword, hashPassword } from '../../src/utils/password';

describe.skipIf(!hasTestDatabase)(
  'Admin Seed Integration (OQ-01, TEST_DATABASE_URL)',
  () => {
    const validEnv = {
      ADMIN_EMAIL: 'Admin@Example.com',
      ADMIN_PASSWORD: 'AdminPassword123!',
    };

    beforeAll(async () => {
      await getTestPrisma().$connect();
    });

    beforeEach(async () => {
      await resetDatabase();
    });

    afterAll(async () => {
      await disconnectDatabase();
    });

    it('creates an ADMIN user with a bcrypt-hashed password', async () => {
      const prisma = getTestPrisma();
      const result = await seedAdmin(prisma, validEnv);

      expect(result.status).toBe('created');

      const admins = await prisma.user.findMany({
        where: { email: 'admin@example.com' },
      });

      expect(admins).toHaveLength(1);
      expect(admins[0].role).toBe('ADMIN');
      expect(admins[0].passwordHash).not.toBe(validEnv.ADMIN_PASSWORD);
      await expect(
        comparePassword(validEnv.ADMIN_PASSWORD, admins[0].passwordHash),
      ).resolves.toBe(true);
    });

    it('is idempotent and does not duplicate or reset an existing admin password', async () => {
      const prisma = getTestPrisma();
      const originalHash = await hashPassword('OriginalAdminPass1!');

      const existing = await prisma.user.create({
        data: {
          email: 'admin@example.com',
          passwordHash: originalHash,
          role: 'ADMIN',
        },
      });

      const result = await seedAdmin(prisma, {
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'DifferentNewPassword1!',
      });

      expect(result.status).toBe('skipped');
      expect(result.userId).toBe(existing.id);

      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' },
      });

      expect(admins).toHaveLength(1);
      expect(admins[0].passwordHash).toBe(originalHash);
      await expect(
        comparePassword('OriginalAdminPass1!', admins[0].passwordHash),
      ).resolves.toBe(true);
    });
  },
);
