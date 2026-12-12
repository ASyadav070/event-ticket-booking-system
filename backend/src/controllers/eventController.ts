import { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/eventService';
import { BookingService } from '../services/bookingService';

export class EventController {
  constructor(
    private readonly eventService: EventService,
    private readonly bookingService: BookingService,
  ) { }

  listUpcoming = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { page, limit } = req.query as unknown as {
        page: number;
        limit: number;
      };
      const result = await this.eventService.listUpcomingEvents(page, limit);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.eventService.searchEvents(
        req.query as unknown as Parameters<EventService['searchEvents']>[0],
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const created = await this.eventService.createEvent(req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  book = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const eventId = String(req.params.id);
      const { tickets } = req.body;
      const booking = await this.bookingService.createBooking(userId, eventId, tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const eventId = String(req.params.id);
      const { seats } = req.body;
      const updated = await this.eventService.addSeats(eventId, seats);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const updated = await this.eventService.updateEvent(
        String(req.params.id),
        req.body,
      );
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.eventService.deleteEvent(String(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
