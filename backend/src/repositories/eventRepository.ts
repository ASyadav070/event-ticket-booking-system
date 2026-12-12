import type { EventCategory, Prisma, PrismaClient } from '@prisma/client';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface CreateEventRecordInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventRecordInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startAt?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface SearchEventsFilter {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startAtGte?: Date;
  startAtLte?: Date;
  priceGte?: number;
  priceLte?: number;
  page: number;
  limit: number;
}

export interface PaginatedEventRecords {
  events: EventRecord[];
  total: number;
}

export interface IEventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCodeCaseInsensitive(eventCode: string): Promise<EventRecord | null>;
  create(data: CreateEventRecordInput): Promise<EventRecord>;
  update(id: string, data: UpdateEventRecordInput, tx?: Prisma.TransactionClient): Promise<EventRecord>;
  delete(id: string, tx?: Prisma.TransactionClient): Promise<void>;
  deleteCancelledBookings(eventId: string, tx: Prisma.TransactionClient): Promise<void>;
  countConfirmedBookings(eventId: string, tx?: Prisma.TransactionClient): Promise<number>;
  findUpcoming(now: Date, page: number, limit: number): Promise<PaginatedEventRecords>;
  search(filter: SearchEventsFilter): Promise<PaginatedEventRecords>;
  getTransactionClient(): Promise<Prisma.TransactionClient>;
}

const eventSelect = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  startAt: true,
  ticketPrice: true,
  seatsAvailable: true,
} as const;

type PrismaEventRow = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: Date;
  ticketPrice: Prisma.Decimal;
  seatsAvailable: number;
};

function toEventRecord(row: PrismaEventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.eventCode,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startAt: row.startAt,
    ticketPrice: Number(row.ticketPrice),
    seatsAvailable: row.seatsAvailable,
  };
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) { }

  async findById(id: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({
      where: { id },
      select: eventSelect,
    });
    return row ? toEventRecord(row) : null;
  }

  async findByEventCodeCaseInsensitive(
    eventCode: string,
  ): Promise<EventRecord | null> {
    const row = await this.prisma.event.findFirst({
      where: {
        eventCode: {
          equals: eventCode,
          mode: 'insensitive',
        },
      },
      select: eventSelect,
    });
    return row ? toEventRecord(row) : null;
  }

  async create(data: CreateEventRecordInput): Promise<EventRecord> {
    const row = await this.prisma.event.create({
      data,
      select: eventSelect,
    });
    return toEventRecord(row);
  }

  async update(id: string, data: UpdateEventRecordInput, tx?: Prisma.TransactionClient): Promise<EventRecord> {
    const client = tx ?? this.prisma;
    const row = await client.event.update({
      where: { id },
      data,
      select: eventSelect,
    });
    return toEventRecord(row);
  }

  async delete(id: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.event.delete({ where: { id } });
  }

  async deleteCancelledBookings(eventId: string, tx: Prisma.TransactionClient): Promise<void> {
    await tx.booking.deleteMany({
      where: {
        eventId,
        status: 'CANCELLED',
      },
    });
  }

  async countConfirmedBookings(eventId: string, tx?: Prisma.TransactionClient): Promise<number> {
    const client = tx ?? this.prisma;
    return client.booking.count({
      where: {
        eventId,
        status: 'CONFIRMED',
      },
    });
  }

  async getTransactionClient(): Promise<Prisma.TransactionClient> {
    return this.prisma;
  }

  async findUpcoming(
    now: Date,
    page: number,
    limit: number,
  ): Promise<PaginatedEventRecords> {
    const where: Prisma.EventWhereInput = {
      startAt: { gt: now },
    };

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        select: eventSelect,
        orderBy: { startAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      events: rows.map(toEventRecord),
      total,
    };
  }

  async search(filter: SearchEventsFilter): Promise<PaginatedEventRecords> {
    const where: Prisma.EventWhereInput = {};

    if (filter.name) {
      where.name = { contains: filter.name, mode: 'insensitive' };
    }
    if (filter.venue) {
      where.venue = { contains: filter.venue, mode: 'insensitive' };
    }
    if (filter.category) {
      where.category = filter.category;
    }
    if (filter.startAtGte || filter.startAtLte) {
      where.startAt = {
        ...(filter.startAtGte ? { gte: filter.startAtGte } : {}),
        ...(filter.startAtLte ? { lte: filter.startAtLte } : {}),
      };
    }
    if (filter.priceGte !== undefined || filter.priceLte !== undefined) {
      where.ticketPrice = {
        ...(filter.priceGte !== undefined ? { gte: filter.priceGte } : {}),
        ...(filter.priceLte !== undefined ? { lte: filter.priceLte } : {}),
      };
    }

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        select: eventSelect,
        orderBy: { startAt: 'asc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      events: rows.map(toEventRecord),
      total,
    };
  }
}
