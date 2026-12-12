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
    'Booking Edge Cases Integration',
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

        it('booking price snapshot remains unchanged after event price changes', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'PRICE-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 50,
                    seatsAvailable: 100,
                },
            });

            const booking = await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CONFIRMED' },
            });

            // Update event price
            await prisma.event.update({
                where: { id: event.id },
                data: { ticketPrice: 100 },
            });

            // Check user bookings list
            const listRes = await request(app)
                .get('/api/bookings/me')
                .set('Authorization', `Bearer ${userToken}`);

            const userBooking = listRes.body.bookings.find((b: any) => b.id === booking.id);
            expect(userBooking.totalPrice).toBe(50);
        });

        it('cancellation after event start is rejected', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'START-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() - 10000), // Past
                    ticketPrice: 50,
                    seatsAvailable: 100,
                },
            });

            const booking = await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CONFIRMED' },
            });

            const res = await request(app)
                .post(`/api/bookings/${booking.id}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(400);
        });

        it('duplicate cancellation is rejected', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'DUP-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 50,
                    seatsAvailable: 100,
                },
            });

            const booking = await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CANCELLED' },
            });

            const res = await request(app)
                .post(`/api/bookings/${booking.id}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(400);
        });

        it('exactly-once seat restoration', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'REST-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 50,
                    seatsAvailable: 10,
                },
            });

            const booking = await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 3, totalPrice: 150, status: 'CONFIRMED' },
            });

            // Update event to reflect booking
            await prisma.event.update({
                where: { id: event.id },
                data: { seatsAvailable: 7 }
            });

            // Cancel
            await request(app)
                .post(`/api/bookings/${booking.id}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
            // Initial 10, booked 3 (7 left), cancelled 3 (10 restored)
            expect(updatedEvent?.seatsAvailable).toBe(10);
        });

        it('booking history isolation between users', async () => {
            const prisma = getTestPrisma();
            const event = await prisma.event.create({
                data: {
                    eventCode: 'ISO-001',
                    name: 'Concert',
                    venue: 'Arena',
                    category: 'CONCERT',
                    startAt: new Date(Date.now() + 1000000),
                    ticketPrice: 50,
                    seatsAvailable: 100,
                },
            });

            const otherUser = await prisma.user.create({
                data: { email: 'other@example.com', passwordHash: 'hash', role: 'USER' },
            });
            const otherUserToken = signAccessToken({ sub: otherUser.id, email: otherUser.email, role: 'USER' }, testJwtSecret);

            await prisma.booking.create({
                data: { userId, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CONFIRMED' },
            });
            await prisma.booking.create({
                data: { userId: otherUser.id, eventId: event.id, ticketCount: 1, totalPrice: 50, status: 'CONFIRMED' },
            });

            const res = await request(app)
                .get('/api/bookings/me')
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.body.bookings.length).toBe(1);
            expect(res.body.bookings[0].userId).toBe(userId);
        });
    },
);
