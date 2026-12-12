import { PrismaClient } from '@prisma/client';
import { IBookingRepository } from '../repositories/bookingRepository';
import { IEventRepository } from '../repositories/eventRepository';
import { NotFoundError, ValidationError, ForbiddenError } from '../utils/errors';

export interface BookingDto {
    id: string;
    userId: string;
    eventId: string;
    ticketCount: number;
    totalPrice: number;
    status: string;
    bookedAt: string;
    seatsRestored?: number;
}

export class BookingService {
    constructor(
        private readonly bookingRepository: IBookingRepository,
        private readonly eventRepository: IEventRepository,
        private readonly prisma: PrismaClient,
    ) { }

    async listUserBookings(userId: string, page: number, limit: number): Promise<{ bookings: BookingDto[]; total: number }> {
        const { bookings, total } = await this.bookingRepository.findByUserId(userId, page, limit);
        return {
            bookings: bookings.map(b => ({
                ...b,
                status: b.status,
                bookedAt: b.bookedAt.toISOString(),
            })),
            total,
        };
    }

    async createBooking(userId: string, eventId: string, ticketCount: number): Promise<BookingDto> {
        return await this.prisma.$transaction(async (tx) => {
            const event = await this.eventRepository.findById(eventId);
            if (!event) throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');

            if (event.startAt <= new Date()) {
                throw new ValidationError('Event has already started');
            }

            if (ticketCount < 1 || ticketCount > 10) {
                throw new ValidationError('Ticket count must be between 1 and 10');
            }

            if (event.seatsAvailable < ticketCount) {
                throw new ValidationError('Not enough seats available');
            }

            const totalPrice = event.ticketPrice * ticketCount;

            const booking = await this.bookingRepository.create(
                { userId, eventId, ticketCount, totalPrice },
                tx,
            );

            await this.eventRepository.update(eventId, {
                seatsAvailable: event.seatsAvailable - ticketCount,
            }, tx);

            return {
                ...booking,
                status: booking.status,
                bookedAt: booking.bookedAt.toISOString(),
            };
        });
    }

    async cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
        return await this.prisma.$transaction(async (tx) => {
            const booking = await this.bookingRepository.findById(bookingId);
            if (!booking) throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
            if (booking.userId !== userId) throw new ForbiddenError('Not your booking');
            if (booking.status === 'CANCELLED') throw new ValidationError('Booking already cancelled');

            const event = await this.eventRepository.findById(booking.eventId);
            if (!event || event.startAt <= new Date()) throw new ValidationError('Event already started');

            await this.bookingRepository.updateStatus(bookingId, 'CANCELLED', tx);
            await this.eventRepository.update(booking.eventId, {
                seatsAvailable: event.seatsAvailable + booking.ticketCount,
            }, tx);

            const updated = await this.bookingRepository.findById(bookingId);
            return {
                ...updated!,
                status: 'CANCELLED',
                bookedAt: updated!.bookedAt.toISOString(),
                seatsRestored: booking.ticketCount
            };
        });
    }
}
