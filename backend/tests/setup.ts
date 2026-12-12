import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const mainDatabaseUrl = process.env.DATABASE_URL?.trim();

if (testDatabaseUrl && mainDatabaseUrl && testDatabaseUrl === mainDatabaseUrl) {
  throw new Error(
    'Safety error: TEST_DATABASE_URL must not be the same as DATABASE_URL.',
  );
}

export const hasTestDatabase = Boolean(testDatabaseUrl);

let testPrismaInstance: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!testDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL is required for integration tests and will not fall back to DATABASE_URL.',
    );
  }

  if (mainDatabaseUrl && testDatabaseUrl === mainDatabaseUrl) {
    throw new Error(
      'Safety error: TEST_DATABASE_URL must not be the same as DATABASE_URL.',
    );
  }

  if (!testPrismaInstance) {
    testPrismaInstance = new PrismaClient({
      datasources: {
        db: {
          url: testDatabaseUrl,
        },
      },
    });
  }

  return testPrismaInstance;
}

export async function resetDatabase(): Promise<void> {
  const client = getTestPrisma();
  await client.booking.deleteMany();
  await client.event.deleteMany();
  await client.user.deleteMany();
}

export async function disconnectDatabase(): Promise<void> {
  if (testPrismaInstance) {
    await testPrismaInstance.$disconnect();
    testPrismaInstance = null;
  }
}
