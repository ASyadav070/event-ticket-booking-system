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
    'Booking and Seat Management API Integration Audit',
    () => {
        let app: ReturnType<typeof createApp>;
        let adminToken: string;
        let userToken: string;
        let otherUserToken: string;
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
                data: { email: 'admin@example.com', passwordHash, role: 'ADMIN' },
            });
            const user = await prisma.user.create({
                data: { email: 'user@example.com', passwordHash, role: 'USER' },
            });
            const otherUser = await prisma.user.create({
                data: { email: 'other@example.com', passwordHash, role: 'USER' },
            });
            userId = user.id;

            adminToken = signAccessToken({ sub: admin.id, email: admin.email, role: 'ADMIN' }, testJwtSecret);
            userToken = signAccessToken({ sub: user.id, email: user.email, role: 'USER' }, testJwtSecret);
            otherUserToken = signAccessToken({ sub: otherUser.id, email: otherUser.email, role: 'USER' }, testJwtSecret);
        });

        afterAll(async () => {
            await disconnectDatabase();
        });

        describe('Booking Validation', () => {
            it('rejects invalid ticket quantities', async () => {
                const event = await getTestPrisma().event.create({
                    data: {
                        eventCode: 'VAL-001',
                        name: 'Concert',
                        venue: 'Arena',
                        category: 'CONCERT',
                        startAt: new Date(futureDate(2)),
                        ticketPrice: 50,
                        seatsAvailable: 100,
                    },
                });

                const invalidQuantities = [0, -1, 11, 2.5];
                for (const tickets of invalidQuantities) {
                    const res = await request(app)
                        .post(`/api/events/${event.id}/book`)
                        .set('Authorization', `Bearer ${userToken}`)
                        .send({ tickets });
                    expect(res.status).toBe(400);
                }
            });
        });

        describe('Concurrency', () => {
            it('prevents overselling with concurrent requests', async () => {
                const event = await getTestPrisma().event.create({
                    data: {
                        eventCode: 'CONC-001',
                        name: 'Concert',
                        venue: 'Arena',
                        category: 'CONCERT',
                        startAt: new Date(futureDate(2)),
                        ticketPrice: 50,
                        seatsAvailable: 1,
                    },
                });

                const results = await Promise.all([
                    request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 }),
                    request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${otherUserToken}`).send({ tickets: 1 }),
                ]);

                const successCount = results.filter(r => r.status === 201).length;
                const failCount = results.filter(r => r.status === 400).length;

                expect(successCount).toBe(1);
                expect(failCount).toBe(1);
            });
        });

        describe('Ownership', () => {
            it('prevents other users from cancelling a booking', async () => {
                const event = await getTestPrisma().event.create({
                    data: {
                        eventCode: 'OWN-001',
                        name: 'Concert',
                        venue: 'Arena',
                        category: 'CONCERT',
                        startAt: new Date(futureDate(2)),
                        ticketPrice: 50,
                        seatsAvailable: 100,
                    },
                });
                const booking = await getTestPrisma().booking.create({
                    data: {
                        userId,
                        eventId: event.id,
                        ticketCount: 1,
                        totalPrice: 50,
                        status: 'CONFIRMED',
                    },
                });

                const res = await request(app)
                    .post(`/api/bookings/${booking.id}/cancel`)
                    .set('Authorization', `Bearer ${otherUserToken}`);

                expect(res.status).toBe(403);
            });
        });
    },
);
