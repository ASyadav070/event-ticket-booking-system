import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import {
  hasTestDatabase,
  getTestPrisma,
  resetDatabase,
  disconnectDatabase,
} from '../setup';
import { createApp } from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

const testJwtSecret = 'integration-test-jwt-secret-min-32-chars';

describe.skipIf(!hasTestDatabase)(
  'Events API Integration (/api/events, /api/events/search)',
  () => {
    let app: ReturnType<typeof createApp>;
    let adminToken: string;
    let userToken: string;
    let userId: string;

    const futureDate = (daysAhead: number) =>
      new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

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
      const prisma = getTestPrisma();
      const passwordHash = await hashPassword('Password123!');

      const admin = await prisma.user.create({
        data: {
          email: 'admin@example.com',
          passwordHash,
          role: 'ADMIN',
        },
      });
      const user = await prisma.user.create({
        data: {
          email: 'user@example.com',
          passwordHash,
          role: 'USER',
        },
      });
      userId = user.id;

      adminToken = signAccessToken(
        { sub: admin.id, email: admin.email, role: 'ADMIN' },
        testJwtSecret,
      );
      userToken = signAccessToken(
        { sub: user.id, email: user.email, role: 'USER' },
        testJwtSecret,
      );
    });

    afterAll(async () => {
      await disconnectDatabase();
    });

    describe('POST /api/events (Admin only)', () => {
      it('creates an event as ADMIN and returns 201', async () => {
        const startAt = futureDate(5);
        const res = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            eventCode: 'CONCERT-2026-001',
            name: 'Summer Rock',
            venue: 'National Stadium',
            category: 'CONCERT',
            startAt,
            ticketPrice: 75.5,
            seatsAvailable: 200,
          });

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({
          id: expect.any(String),
          eventCode: 'CONCERT-2026-001',
          name: 'Summer Rock',
          venue: 'National Stadium',
          category: 'CONCERT',
          ticketPrice: 75.5,
          seatsAvailable: 200,
        });
      });

      it('returns 401 when unauthenticated and 403 when USER (EC-21)', async () => {
        const payload = {
          eventCode: 'CONCERT-2026-001',
          name: 'Summer Rock',
          venue: 'National Stadium',
          category: 'CONCERT',
          startAt: futureDate(5),
          ticketPrice: 75.5,
          seatsAvailable: 200,
        };

        const unauthRes = await request(app).post('/api/events').send(payload);
        expect(unauthRes.status).toBe(401);
        expect(unauthRes.body.error.code).toBe('UNAUTHORIZED');

        const userRes = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);
        expect(userRes.status).toBe(403);
        expect(userRes.body.error.code).toBe('FORBIDDEN');
      });

      it('rejects duplicate eventCode case-insensitively with 409 DUPLICATE_EVENT_CODE (EC-06)', async () => {
        await getTestPrisma().event.create({
          data: {
            eventCode: 'CONCERT-2026-001',
            name: 'Existing',
            venue: 'Hall',
            category: 'CONCERT',
            startAt: new Date(futureDate(5)),
            ticketPrice: 50,
            seatsAvailable: 10,
          },
        });

        const res = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            eventCode: 'CONCERT-2026-001',
            name: 'Duplicate',
            venue: 'Hall',
            category: 'CONCERT',
            startAt: futureDate(6),
            ticketPrice: 60,
            seatsAvailable: 20,
          });

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
      });
    });

    describe('PUT /api/events/:id (Admin only)', () => {
      it('updates event details and rejects seatsAvailable in payload (API-06, EC-17)', async () => {
        const event = await getTestPrisma().event.create({
          data: {
            eventCode: 'CONF-2026-001',
            name: 'Tech Conf',
            venue: 'Convention Center',
            category: 'CONFERENCE',
            startAt: new Date(futureDate(10)),
            ticketPrice: 120,
            seatsAvailable: 50,
          },
        });

        const forbiddenSeatsRes = await request(app)
          .put(`/api/events/${event.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seatsAvailable: 999 });

        expect(forbiddenSeatsRes.status).toBe(400);
        expect(forbiddenSeatsRes.body.error.code).toBe('VALIDATION_ERROR');

        const updateRes = await request(app)
          .put(`/api/events/${event.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Tech Conf 2026', ticketPrice: 150 });

        expect(updateRes.status).toBe(200);
        expect(updateRes.body.name).toBe('Tech Conf 2026');
        expect(updateRes.body.ticketPrice).toBe(150);
        expect(updateRes.body.seatsAvailable).toBe(50);
      });
    });

    describe('DELETE /api/events/:id (Admin only)', () => {
      it('deletes an event without bookings (204) and blocks deletion with confirmed bookings (409 EVENT_HAS_BOOKINGS, EC-18)', async () => {
        const prisma = getTestPrisma();
        const emptyEvent = await prisma.event.create({
          data: {
            eventCode: 'THEATRE-2026-001',
            name: 'Play',
            venue: 'Royal Theatre',
            category: 'THEATRE',
            startAt: new Date(futureDate(8)),
            ticketPrice: 40,
            seatsAvailable: 30,
          },
        });

        const delRes = await request(app)
          .delete(`/api/events/${emptyEvent.id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(delRes.status).toBe(204);

        const bookedEvent = await prisma.event.create({
          data: {
            eventCode: 'SPORTS-2026-001',
            name: 'Final Match',
            venue: 'Stadium',
            category: 'SPORTS',
            startAt: new Date(futureDate(9)),
            ticketPrice: 80,
            seatsAvailable: 98,
          },
        });
        await prisma.booking.create({
          data: {
            userId,
            eventId: bookedEvent.id,
            ticketCount: 2,
            totalPrice: 160,
            status: 'CONFIRMED',
          },
        });

        const blockedRes = await request(app)
          .delete(`/api/events/${bookedEvent.id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(blockedRes.status).toBe(409);
        expect(blockedRes.body.error.code).toBe('EVENT_HAS_BOOKINGS');
      });
    });

    describe('GET /api/events & GET /api/events/search (Public, OD-02)', () => {
      it('lists only upcoming events with offset pagination (API-04, API-13)', async () => {
        const prisma = getTestPrisma();
        await prisma.event.createMany({
          data: [
            {
              eventCode: 'PAST-2020-001',
              name: 'Past Event',
              venue: 'Old Hall',
              category: 'CONCERT',
              startAt: new Date('2020-01-01T10:00:00Z'),
              ticketPrice: 20,
              seatsAvailable: 10,
            },
            {
              eventCode: 'UPCOMING-001',
              name: 'Upcoming One',
              venue: 'Hall A',
              category: 'CONCERT',
              startAt: new Date(futureDate(2)),
              ticketPrice: 30,
              seatsAvailable: 10,
            },
            {
              eventCode: 'UPCOMING-002',
              name: 'Upcoming Two',
              venue: 'Hall B',
              category: 'SPORTS',
              startAt: new Date(futureDate(4)),
              ticketPrice: 40,
              seatsAvailable: 10,
            },
          ],
        });

        const res = await request(app).get('/api/events?page=1&limit=1');
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(2);
        expect(res.body.page).toBe(1);
        expect(res.body.limit).toBe(1);
        expect(res.body.events).toHaveLength(1);
        expect(res.body.events[0].eventCode).toBe('UPCOMING-001');
      });

      it('searches by partial case-insensitive name/venue, category, and inclusive ranges (API-05, EC-20, EC-24)', async () => {
        const prisma = getTestPrisma();
        await prisma.event.createMany({
          data: [
            {
              eventCode: 'SEARCH-001',
              name: 'Jazz Night Live',
              venue: 'Blue Note Club',
              category: 'CONCERT',
              startAt: new Date(futureDate(3)),
              ticketPrice: 45,
              seatsAvailable: 20,
            },
            {
              eventCode: 'SEARCH-002',
              name: 'Tech Summit',
              venue: 'Grand Hall',
              category: 'CONFERENCE',
              startAt: new Date(futureDate(7)),
              ticketPrice: 150,
              seatsAvailable: 50,
            },
          ],
        });

        const matchRes = await request(app).get(
          '/api/events/search?name=jazz&venue=blue%20note&category=CONCERT&priceGte=45&priceLte=45',
        );
        expect(matchRes.status).toBe(200);
        expect(matchRes.body.total).toBe(1);
        expect(matchRes.body.events[0].eventCode).toBe('SEARCH-001');

        const emptyRes = await request(app).get('/api/events/search?name=nonexistent');
        expect(emptyRes.status).toBe(200);
        expect(emptyRes.body).toEqual({
          events: [],
          page: 1,
          limit: 10,
          total: 0,
        });

        const badRangeRes = await request(app).get(
          '/api/events/search?priceGte=100&priceLte=50',
        );
        expect(badRangeRes.status).toBe(400);
        expect(badRangeRes.body.error.code).toBe('VALIDATION_ERROR');
      });
    });
  },
);
