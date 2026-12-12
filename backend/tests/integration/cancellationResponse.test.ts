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
    'Cancellation Response Integration',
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

        it('returns seatsRestored in cancellation response', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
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
            const booking = await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 3, totalPrice: 30, status: 'CONFIRMED' },
            });

            const res = await request(app)
                .post(`/api/bookings/${booking.id}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('seatsRestored', 3);
        });
    },
);
