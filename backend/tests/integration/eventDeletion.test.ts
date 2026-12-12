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
    'Event Deletion Integration',
    () => {
        let app: ReturnType<typeof createApp>;
        let adminToken: string;
        let userId: string;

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
                data: { email: 'admin@example.com', passwordHash, role: 'ADMIN' },
            });
            const user = await prisma.user.create({
                data: { email: 'user@example.com', passwordHash, role: 'USER' },
            });
            userId = user.id;

            adminToken = signAccessToken(
                { sub: admin.id, email: admin.email, role: 'ADMIN' },
                testJwtSecret,
            );
        });

        afterAll(async () => {
            await disconnectDatabase();
        });

        it('allows deleting an event with only cancelled bookings, but blocks confirmed bookings', async () => {
            const prisma = getTestPrisma();

            // Event 1: Only cancelled bookings
            const event1 = await prisma.event.create({
                data: {
                    eventCode: 'EVENT-1',
                    name: 'Event 1',
                    venue: 'Venue 1',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 10,
                    seatsAvailable: 10,
                },
            });
            await prisma.booking.create({
                data: { userId, eventId: event1.id, ticketCount: 2, totalPrice: 20, status: 'CANCELLED' },
            });

            // Event 2: Confirmed booking
            const event2 = await prisma.event.create({
                data: {
                    eventCode: 'EVENT-2',
                    name: 'Event 2',
                    venue: 'Venue 2',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 10,
                    seatsAvailable: 10,
                },
            });
            await prisma.booking.create({
                data: { userId, eventId: event2.id, ticketCount: 2, totalPrice: 20, status: 'CONFIRMED' },
            });

            // Event 3: No bookings
            const event3 = await prisma.event.create({
                data: {
                    eventCode: 'EVENT-3',
                    name: 'Event 3',
                    venue: 'Venue 3',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 10,
                    seatsAvailable: 10,
                },
            });

            // Try deleting Event 1 (should succeed and remove cancelled bookings)
            const res1 = await request(app)
                .delete(`/api/events/${event1.id}`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(res1.status).toBe(204);
            const event1Check = await prisma.event.findUnique({ where: { id: event1.id } });
            expect(event1Check).toBeNull();
            const bookings1 = await prisma.booking.findMany({ where: { eventId: event1.id } });
            expect(bookings1.length).toBe(0);

            // Try deleting Event 2 (should fail)
            const res2 = await request(app)
                .delete(`/api/events/${event2.id}`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(res2.status).toBe(409);
            expect(res2.body.error.code).toBe('EVENT_HAS_BOOKINGS');

            // Try deleting Event 3 (should succeed)
            const res3 = await request(app)
                .delete(`/api/events/${event3.id}`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(res3.status).toBe(204);
        });
    },
);
