import type { BookingStatus, Prisma, PrismaClient } from '@prisma/client';

export interface BookingRecord {
    id: string;
    userId: string;
    eventId: string;
    ticketCount: number;
    totalPrice: number;
    status: BookingStatus;
    bookedAt: Date;
}

export interface CreateBookingRecordInput {
    userId: string;
    eventId: string;
    ticketCount: number;
    totalPrice: number;
}

export interface IBookingRepository {
    findById(id: string): Promise<BookingRecord | null>;
    create(data: CreateBookingRecordInput, tx?: Prisma.TransactionClient): Promise<BookingRecord>;
    updateStatus(id: string, status: BookingStatus, tx?: Prisma.TransactionClient): Promise<BookingRecord>;
    findByUserId(userId: string, page: number, limit: number): Promise<{ bookings: BookingRecord[]; total: number }>;
    countByUserId(userId: string): Promise<number>;
}

export class PrismaBookingRepository implements IBookingRepository {
    constructor(private readonly prisma: PrismaClient) { }

    async findById(id: string): Promise<BookingRecord | null> {
        const row = await this.prisma.booking.findUnique({ where: { id } });
        return row ? { ...row, totalPrice: Number(row.totalPrice) } : null;
    }

    async create(data: CreateBookingRecordInput, tx?: Prisma.TransactionClient): Promise<BookingRecord> {
        const client = tx ?? this.prisma;
        const row = await client.booking.create({ data });
        return { ...row, totalPrice: Number(row.totalPrice) };
    }

    async updateStatus(id: string, status: BookingStatus, tx?: Prisma.TransactionClient): Promise<BookingRecord> {
        const client = tx ?? this.prisma;
        const row = await client.booking.update({ where: { id }, data: { status } });
        return { ...row, totalPrice: Number(row.totalPrice) };
    }

    async findByUserId(userId: string, page: number, limit: number): Promise<{ bookings: BookingRecord[]; total: number }> {
        const [rows, total] = await Promise.all([
            this.prisma.booking.findMany({
                where: { userId },
                orderBy: { bookedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.booking.count({ where: { userId } }),
        ]);
        return {
            bookings: rows.map(r => ({ ...r, totalPrice: Number(r.totalPrice) })),
            total,
        };
    }

    async countByUserId(userId: string): Promise<number> {
        return this.prisma.booking.count({ where: { userId } });
    }
}
