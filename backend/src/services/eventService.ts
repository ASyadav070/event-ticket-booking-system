import type { EventCategory } from '@prisma/client';
import type {
  EventRecord,
  IEventRepository,
  UpdateEventRecordInput,
} from '../repositories/eventRepository';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../utils/errors';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startAt?: string;
  ticketPrice?: number;
}

export interface SearchEventsInput {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startAtGte?: string;
  startAtLte?: string;
  priceGte?: number;
  priceLte?: number;
  page: number;
  limit: number;
}

export interface PaginatedEventsDto {
  events: EventDto[];
  page: number;
  limit: number;
  total: number;
}

function toEventDto(record: EventRecord): EventDto {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    startAt: record.startAt.toISOString(),
    ticketPrice: record.ticketPrice,
    seatsAvailable: record.seatsAvailable,
  };
}

export class EventService {
  constructor(private readonly eventRepository: IEventRepository) { }

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    const startAt = new Date(input.startAt);
    if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
      throw new ValidationError('Event startAt must be a future UTC timestamp');
    }

    const existing = await this.eventRepository.findByEventCodeCaseInsensitive(
      input.eventCode,
    );
    if (existing) {
      throw new ConflictError(
        'DUPLICATE_EVENT_CODE',
        'An event with this eventCode already exists',
      );
    }

    const created = await this.eventRepository.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startAt,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });

    return toEventDto(created);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }

    const updateData: UpdateEventRecordInput = {};

    if (input.eventCode !== undefined) {
      const conflict =
        await this.eventRepository.findByEventCodeCaseInsensitive(
          input.eventCode,
        );
      if (conflict && conflict.id !== id) {
        throw new ConflictError(
          'DUPLICATE_EVENT_CODE',
          'An event with this eventCode already exists',
        );
      }
      updateData.eventCode = input.eventCode;
    }

    if (input.startAt !== undefined) {
      const startAt = new Date(input.startAt);
      if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
        throw new ValidationError(
          'Event startAt must be a future UTC timestamp',
        );
      }
      updateData.startAt = startAt;
    }

    if (input.name !== undefined) updateData.name = input.name;
    if (input.venue !== undefined) updateData.venue = input.venue;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.ticketPrice !== undefined)
      updateData.ticketPrice = input.ticketPrice;

    const updated = await this.eventRepository.update(id, updateData);
    return toEventDto(updated);
  }

  async addSeats(id: string, seats: number): Promise<EventDto> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    const updated = await this.eventRepository.update(id, {
      seatsAvailable: existing.seatsAvailable + seats,
    });
    return toEventDto(updated);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }

    const tx = await this.eventRepository.getTransactionClient();
    await (tx as any).$transaction(async (prismaTx: any) => {
      const confirmedCount = await this.eventRepository.countConfirmedBookings(
        id,
        prismaTx,
      );
      if (confirmedCount > 0) {
        throw new ConflictError(
          'EVENT_HAS_BOOKINGS',
          'Cannot delete an event with confirmed bookings',
        );
      }

      await this.eventRepository.deleteCancelledBookings(id, prismaTx);
      await this.eventRepository.delete(id, prismaTx);
    });
  }

  async listUpcomingEvents(
    page: number,
    limit: number,
  ): Promise<PaginatedEventsDto> {
    const { events, total } = await this.eventRepository.findUpcoming(
      new Date(),
      page,
      limit,
    );

    return {
      events: events.map(toEventDto),
      page,
      limit,
      total,
    };
  }

  async searchEvents(input: SearchEventsInput): Promise<PaginatedEventsDto> {
    const startAtGte = input.startAtGte
      ? new Date(input.startAtGte)
      : undefined;
    const startAtLte = input.startAtLte
      ? new Date(input.startAtLte)
      : undefined;

    if (
      startAtGte &&
      startAtLte &&
      startAtGte.getTime() > startAtLte.getTime()
    ) {
      throw new ValidationError(
        'startAtGte must be less than or equal to startAtLte',
      );
    }

    if (
      input.priceGte !== undefined &&
      input.priceLte !== undefined &&
      input.priceGte > input.priceLte
    ) {
      throw new ValidationError(
        'priceGte must be less than or equal to priceLte',
      );
    }

    const { events, total } = await this.eventRepository.search({
      name: input.name,
      venue: input.venue,
      category: input.category,
      startAtGte,
      startAtLte,
      priceGte: input.priceGte,
      priceLte: input.priceLte,
      page: input.page,
      limit: input.limit,
    });

    return {
      events: events.map(toEventDto),
      page: input.page,
      limit: input.limit,
      total,
    };
  }
}
