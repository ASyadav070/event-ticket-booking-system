import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventService } from '../../src/services/eventService';
import type { IEventRepository, EventRecord } from '../../src/repositories/eventRepository';

describe('EventService (BR-01, OD-06, OD-08, OD-09, OD-10, OD-11, OD-18, OD-19)', () => {
  let mockEventRepo: IEventRepository;
  let eventService: EventService;

  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const sampleEvent: EventRecord = {
    id: '11111111-1111-1111-1111-111111111111',
    eventCode: 'CONCERT-2026-001',
    name: 'Summer Concert',
    venue: 'Main Arena',
    category: 'CONCERT',
    startAt: futureDate,
    ticketPrice: 50,
    seatsAvailable: 100,
  };

  beforeEach(() => {
    mockEventRepo = {
      findById: vi.fn(),
      findByEventCodeCaseInsensitive: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteCancelledBookings: vi.fn(),
      countConfirmedBookings: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
      getTransactionClient: vi.fn(),
    };
    eventService = new EventService(mockEventRepo);
  });

  describe('createEvent', () => {
    it('creates an event when eventCode is unique and startAt is in the future', async () => {
      vi.mocked(mockEventRepo.findByEventCodeCaseInsensitive).mockResolvedValue(null);
      vi.mocked(mockEventRepo.create).mockResolvedValue(sampleEvent);

      const result = await eventService.createEvent({
        eventCode: 'CONCERT-2026-001',
        name: 'Summer Concert',
        venue: 'Main Arena',
        category: 'CONCERT',
        startAt: futureDate.toISOString(),
        ticketPrice: 50,
        seatsAvailable: 100,
      });

      expect(result.eventCode).toBe('CONCERT-2026-001');
      expect(result.ticketPrice).toBe(50);
      expect(mockEventRepo.create).toHaveBeenCalledOnce();
    });

    it('rejects duplicate eventCode case-insensitively with 409 DUPLICATE_EVENT_CODE (BR-01, EC-06)', async () => {
      vi.mocked(mockEventRepo.findByEventCodeCaseInsensitive).mockResolvedValue(sampleEvent);

      await expect(
        eventService.createEvent({
          eventCode: 'CONCERT-2026-001',
          name: 'Another Concert',
          venue: 'Arena',
          category: 'CONCERT',
          startAt: futureDate.toISOString(),
          ticketPrice: 40,
          seatsAvailable: 50,
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'DUPLICATE_EVENT_CODE',
      });
      expect(mockEventRepo.create).not.toHaveBeenCalled();
    });

    it('rejects past startAt with 400 VALIDATION_ERROR (OD-10)', async () => {
      await expect(
        eventService.createEvent({
          eventCode: 'CONCERT-2026-002',
          name: 'Past Concert',
          venue: 'Arena',
          category: 'CONCERT',
          startAt: pastDate.toISOString(),
          ticketPrice: 40,
          seatsAvailable: 50,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    });
  });

  describe('updateEvent', () => {
    it('rejects updating startAt to the past with 400 VALIDATION_ERROR (OD-10)', async () => {
      vi.mocked(mockEventRepo.findById).mockResolvedValue(sampleEvent);

      await expect(
        eventService.updateEvent(sampleEvent.id, {
          startAt: pastDate.toISOString(),
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    });

    it('rejects updating eventCode to an existing code (EC-07)', async () => {
      vi.mocked(mockEventRepo.findById).mockResolvedValue(sampleEvent);
      vi.mocked(mockEventRepo.findByEventCodeCaseInsensitive).mockResolvedValue({
        ...sampleEvent,
        id: '22222222-2222-2222-2222-222222222222',
        eventCode: 'OTHER-2026-001',
      });

      await expect(
        eventService.updateEvent(sampleEvent.id, {
          eventCode: 'OTHER-2026-001',
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'DUPLICATE_EVENT_CODE',
      });
    });
  });

  describe('deleteEvent', () => {
    it('rejects deleting an event with confirmed bookings (409 EVENT_HAS_BOOKINGS, OD-11, EC-18)', async () => {
      vi.mocked(mockEventRepo.findById).mockResolvedValue(sampleEvent);
      vi.mocked(mockEventRepo.getTransactionClient).mockResolvedValue({
        $transaction: vi.fn().mockImplementation(async (cb) => {
          throw {
            statusCode: 409,
            code: 'EVENT_HAS_BOOKINGS',
          };
        }),
      } as any);

      await expect(eventService.deleteEvent(sampleEvent.id)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_HAS_BOOKINGS',
      });
      expect(mockEventRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('searchEvents', () => {
    it('rejects invalid date range (startAtGte > startAtLte) with 400 VALIDATION_ERROR (EC-24)', async () => {
      await expect(
        eventService.searchEvents({
          startAtGte: '2026-12-30T00:00:00Z',
          startAtLte: '2026-12-01T00:00:00Z',
          page: 1,
          limit: 10,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    });

    it('rejects invalid price range (priceGte > priceLte) with 400 VALIDATION_ERROR (EC-24)', async () => {
      await expect(
        eventService.searchEvents({
          priceGte: 100,
          priceLte: 50,
          page: 1,
          limit: 10,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    });
  });
});
