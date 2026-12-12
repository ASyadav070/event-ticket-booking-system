import 'dotenv/config';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { prisma as defaultPrisma } from '../src/config/db';
import { hashPassword, validatePasswordComplexity } from '../src/utils/password';

export interface SeedEnv {
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

export interface ValidatedSeedCredentials {
  email: string;
  password: string;
}

export interface SeedResult {
  status: 'created' | 'skipped';
  userId: string;
}

const seedEnvSchema = z.object({
  ADMIN_EMAIL: z
    .string({ required_error: 'ADMIN_EMAIL is required' })
    .trim()
    .min(1, 'ADMIN_EMAIL is required')
    .email('ADMIN_EMAIL must be a valid email address')
    .transform((value) => value.toLowerCase()),
  ADMIN_PASSWORD: z
    .string({ required_error: 'ADMIN_PASSWORD is required' })
    .min(1, 'ADMIN_PASSWORD is required')
    .refine(
      validatePasswordComplexity,
      'ADMIN_PASSWORD must be at least 8 characters and include uppercase, lowercase, number, and special character',
    ),
});

export function validateSeedEnv(env: SeedEnv): ValidatedSeedCredentials {
  const parsed = seedEnvSchema.safeParse({
    ADMIN_EMAIL: env.ADMIN_EMAIL,
    ADMIN_PASSWORD: env.ADMIN_PASSWORD,
  });

  if (!parsed.success) {
    const messages = parsed.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(`Invalid admin seed configuration: ${messages}`);
  }

  return {
    email: parsed.data.ADMIN_EMAIL,
    password: parsed.data.ADMIN_PASSWORD,
  };
}

export async function seedAdmin(
  prismaClient: PrismaClient,
  env: SeedEnv = process.env,
): Promise<SeedResult> {
  const { email, password } = validateSeedEnv(env);

  const existingByEmail = await prismaClient.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });

  if (existingByEmail) {
    if (existingByEmail.role !== 'ADMIN') {
      throw new Error(
        'Cannot seed admin: a non-admin user already exists for ADMIN_EMAIL',
      );
    }

    return {
      status: 'skipped',
      userId: existingByEmail.id,
    };
  }

  const existingAdmin = await prismaClient.user.findFirst({
    where: { role: 'ADMIN' },
    select: { id: true },
  });

  if (existingAdmin) {
    return {
      status: 'skipped',
      userId: existingAdmin.id,
    };
  }

  const passwordHash = await hashPassword(password);
  const created = await prismaClient.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
    },
    select: { id: true },
  });

  return {
    status: 'created',
    userId: created.id,
  };
}

async function runCli(): Promise<void> {
  try {
    const result = await seedAdmin(defaultPrisma, process.env);
    console.log(`Admin seed ${result.status} (id: ${result.userId})`);
  } finally {
    await defaultPrisma.$disconnect();
  }
}

if (require.main === module) {
  runCli().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Admin seed failed';
    console.error(message);
    process.exitCode = 1;
  });
}
