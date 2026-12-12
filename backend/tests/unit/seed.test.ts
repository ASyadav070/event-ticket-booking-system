import { describe, it, expect, vi } from 'vitest';
import { seedAdmin, validateSeedEnv } from '../../seed/admin';
import type { PrismaClient } from '@prisma/client';

describe('Admin seed validation (OQ-01, OD-03)', () => {
  it('throws when ADMIN_EMAIL is missing', () => {
    expect(() =>
      validateSeedEnv({ ADMIN_PASSWORD: 'ValidPassword1!' }),
    ).toThrow(/ADMIN_EMAIL/i);
  });

  it('throws when ADMIN_EMAIL is invalid', () => {
    expect(() =>
      validateSeedEnv({
        ADMIN_EMAIL: 'not-an-email',
        ADMIN_PASSWORD: 'ValidPassword1!',
      }),
    ).toThrow(/ADMIN_EMAIL/i);
  });

  it('throws when ADMIN_PASSWORD is missing', () => {
    expect(() =>
      validateSeedEnv({ ADMIN_EMAIL: 'admin@example.com' }),
    ).toThrow(/ADMIN_PASSWORD/i);
  });

  it('throws when ADMIN_PASSWORD fails OD-03 complexity rules', () => {
    expect(() =>
      validateSeedEnv({
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'weak',
      }),
    ).toThrow(/ADMIN_PASSWORD/i);
  });

  it('normalizes ADMIN_EMAIL to trimmed lowercase', () => {
    const result = validateSeedEnv({
      ADMIN_EMAIL: '  Admin@Example.COM ',
      ADMIN_PASSWORD: 'ValidPassword1!',
    });

    expect(result).toEqual({
      email: 'admin@example.com',
      password: 'ValidPassword1!',
    });
  });

  it('rejects when ADMIN_EMAIL belongs to a non-admin user', async () => {
    const mockPrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'existing-user-id',
          email: 'admin@example.com',
          role: 'USER',
        }),
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    } as unknown as PrismaClient;

    await expect(
      seedAdmin(mockPrisma, {
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'ValidPassword1!',
      }),
    ).rejects.toThrow(/non-admin/i);
  });
});
