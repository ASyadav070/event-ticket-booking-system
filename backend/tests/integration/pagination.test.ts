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
    'Booking Pagination Integration',
    () => {
        let app: ReturnType<typeof createApp>;
        let userToken: string;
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

            const user = await prisma.user.create({
                data: { email: 'user@example.com', passwordHash, role: 'USER' },
            });
            userId = user.id;

            userToken = signAccessToken(
                { sub: user.id, email: user.email, role: 'USER' },
                testJwtSecret,
            );
        });

        afterAll(async () => {
            await disconnectDatabase();
        });

        it('should return bookings with pagination', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'PAG-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 50,
                    seatsAvailable: 100,
                },
            });

            // Create 15 bookings
            for (let i = 0; i < 15; i++) {
                await prisma.booking.create({
                    data: { userId, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CONFIRMED' },
                });
            }

            // Page 1
            const res1 = await request(app)
                .get('/api/bookings/me?page=1&limit=10')
                .set('Authorization', `Bearer ${userToken}`);

            expect(res1.status).toBe(200);
            expect(res1.body.bookings.length).toBe(10);
            expect(res1.body.total).toBe(15);

            // Page 2
            const res2 = await request(app)
                .get('/api/bookings/me?page=2&limit=10')
                .set('Authorization', `Bearer ${userToken}`);

            expect(res2.status).toBe(200);
            expect(res2.body.bookings.length).toBe(5);
            expect(res2.body.total).toBe(15);
        });

        it('should fail when page is invalid', async () => {
            // This test is expected to fail with the current bug if we pass a page that results in negative skip
            const res = await request(app)
                .get('/api/bookings/me?page=0&limit=10')
                .set('Authorization', `Bearer ${userToken}`);

            // We expect this to be handled gracefully, either by defaulting to 1 or returning 400
            // The current bug is that it throws an error because skip becomes negative
            expect(res.status).not.toBe(500);
        });
    }
);
