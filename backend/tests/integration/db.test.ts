import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import {
  hasTestDatabase,
  getTestPrisma,
  resetDatabase,
  disconnectDatabase,
} from '../setup';

describe.skipIf(!hasTestDatabase)(
  'PostgreSQL (Supabase) Schema & Constraint Integration',
  () => {
    beforeAll(async () => {
      await getTestPrisma().$connect();
    });

    beforeEach(async () => {
      await resetDatabase();
    });

    afterAll(async () => {
      await disconnectDatabase();
    });

    it('connects to real PostgreSQL and verifies database version', async () => {
      const result = await getTestPrisma().$queryRaw<Array<{ version: string }>>`SELECT version()`;
      expect(result[0]?.version).toContain('PostgreSQL');
    });

    it('enforces case-insensitive uniqueness on events.eventCode (BR-01, OD-06)', async () => {
      const prisma = getTestPrisma();
      await prisma.event.create({
        data: {
          eventCode: 'CONCERT-2026-001',
          name: 'Summer Concert',
          venue: 'Arena',
          category: 'CONCERT',
          startAt: new Date('2026-12-25T20:00:00Z'),
          ticketPrice: 50.0,
          seatsAvailable: 100,
        },
      });

      await expect(
        prisma.event.create({
          data: {
            eventCode: 'concert-2026-001',
            name: 'Duplicate Concert',
            venue: 'Arena',
            category: 'CONCERT',
            startAt: new Date('2026-12-26T20:00:00Z'),
            ticketPrice: 60.0,
            seatsAvailable: 50,
          },
        }),
      ).rejects.toThrow();
    });

    it('enforces CHECK (seatsAvailable >= 0) at the database level (BR-06)', async () => {
      await expect(
        getTestPrisma().$executeRaw`
          INSERT INTO "events" ("eventCode", "name", "venue", "category", "startAt", "ticketPrice", "seatsAvailable")
          VALUES ('NEG-2026-001', 'Negative Seats', 'Hall', 'CONCERT', '2026-12-25T20:00:00Z', 25.00, -1)
        `,
      ).rejects.toThrow();
    });
  },
);
